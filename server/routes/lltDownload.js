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

async function download(fetchImpl, url, signal, timeout, etag) {
  signal.throwIfAborted()
  const response = await fetchImpl(url, {
    signal: AbortSignal.any([signal, AbortSignal.timeout(timeout)]),
    redirect: 'error',
    ...(etag && { headers: { 'If-None-Match': etag } }),
  })
  if (etag && response.status === 304) return { unchanged: true }
  return { bytes: await readResponse(response), etag: response.headers.get('etag') }
}

async function githubDatabase(fetchImpl, parse, current) {
  // 独立计时，官方源耗尽 90 秒后仍能在前端请求时限内尝试备用源。
  const signal = AbortSignal.timeout(40000)
  const { bytes } = await download(fetchImpl, directory, signal, 10000)
  const entries = JSON.parse(bytes.toString('utf8'))
  const latest = entries
    .filter(entry => entry.type === 'file' && /^\d{8}\.db$/.test(entry.name))
    .map(entry => entry.name.slice(0, 8))
    .sort().at(-1)
  if (!latest || (current && latest < current)) throw new Error('备用源没有可用的时刻表')
  const url = `https://raw.githubusercontent.com/${repository}/master/data/${latest}.db`
  const { bytes: archive } = await download(fetchImpl, url, signal, 40000)
  const database = await parse(archive, signal)
  if (database.version !== latest) throw new Error('备用时刻表与文件名版本不一致')
  return { database }
}

export async function downloadLltDatabase(fetchImpl, parse, current, validator) {
  const signal = AbortSignal.timeout(90000)
  // ETag 只能用于提供当前缓存的原下载地址。
  const sources = validator?.url === secondary ? [secondary, primary] : [primary, secondary]
  let officialError
  for (const url of sources) {
    try {
      const timeout = url === sources[0] ? 30000 : 60000
      const tag = validator?.url === url ? validator.etag : undefined
      const result = await download(fetchImpl, url, signal, timeout, tag)
      if (result.unchanged) return result
      const { bytes, etag } = result
      const database = await parse(bytes, signal)
      signal.throwIfAborted()
      if (current && database.version < current) {
        throw new Error('路路通正在更新数据，请稍后重试')
      }
      return { database, validator: etag ? { url, etag } : undefined }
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
