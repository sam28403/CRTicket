const base = 'http://down.lltskb.com'
const primary = `${base}/an.db`
const secondary = 'http://223.107.87.50:8011/an.db'
const repository = 'sam28403/CRTicket-Android'
const directory = `https://api.github.com/repos/${repository}/contents/data?ref=master`
export const maxArchiveBytes = 16 * 1024 * 1024

async function readResponse(response) {
  if (!response.ok) throw new Error('路路通数据下载失败')
  if (Number(response.headers.get('content-length')) > maxArchiveBytes) throw new Error('路路通数据包过大')
  const chunks = []
  let size = 0
  for await (const chunk of response.body) {
    size += chunk.length
    if (size > maxArchiveBytes) throw new Error('路路通数据包过大')
    chunks.push(chunk)
  }
  return Buffer.concat(chunks)
}

async function download(fetchImpl, url, signal, timeout) {
  signal.throwIfAborted()
  const response = await fetchImpl(url, {
    signal: AbortSignal.any([signal, AbortSignal.timeout(timeout)]),
    redirect: 'error',
  })
  return readResponse(response)
}

async function manifestVersion(fetchImpl, signal) {
  const bytes = await download(fetchImpl, `${base}/android.ver`, signal, 15000)
  const manifest = bytes.toString('utf8')
    .replace(/^\uFEFF/, '').replace('"name": 应用宝"', '"name": "应用宝"')
  const version = JSON.parse(manifest).version?.data
  if (typeof version !== 'string' || !/^\d{8}$/.test(version)) throw new Error('路路通版本响应异常')
  return version
}

async function githubDatabase(fetchImpl, parse, current) {
  // 独立计时，官方源耗尽 90 秒后仍能在前端请求时限内尝试备用源。
  const signal = AbortSignal.timeout(40000)
  const bytes = await download(fetchImpl, directory, signal, 10000)
  const entries = JSON.parse(bytes.toString('utf8'))
  const latest = entries
    .filter(entry => entry.type === 'file' && /^\d{8}\.db$/.test(entry.name))
    .map(entry => entry.name.slice(0, 8))
    .sort().at(-1)
  if (!latest || (current && latest < current)) throw new Error('备用源没有可用的时刻表')
  const url = `https://raw.githubusercontent.com/${repository}/master/data/${latest}.db`
  const database = await parse(await download(fetchImpl, url, signal, 40000), signal)
  if (database.version !== latest) throw new Error('备用时刻表与文件名版本不一致')
  return database
}

export async function downloadLltDatabase(fetchImpl, parse, current, forceDownload) {
  const signal = AbortSignal.timeout(90000)
  let version
  if (!forceDownload) {
    version = await manifestVersion(fetchImpl, signal).catch(() => null)
    if (current && version && version <= current) return null
  }

  // 清单不可用时优先访问不同主机上的官方备用包。
  const sources = version === null ? [secondary, primary] : [primary, secondary]
  let officialError
  for (const url of sources) {
    try {
      const bytes = await download(fetchImpl, url, signal, 60000)
      const database = await parse(bytes, signal)
      if ((version && database.version < version) || (current && database.version < current)) {
        throw new Error('路路通正在更新数据，请稍后重试')
      }
      return database
    } catch (error) {
      officialError = error
    }
  }
  try {
    return await githubDatabase(fetchImpl, parse, current)
  } catch {
    throw officialError
  }
}
