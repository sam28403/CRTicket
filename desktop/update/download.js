import { createHash } from 'node:crypto'
import { createWriteStream } from 'node:fs'
import { mkdir, mkdtemp, rename, rm } from 'node:fs/promises'
import path from 'node:path'
import { pipeline } from 'node:stream/promises'

export async function downloadUpdate(update, directory, request, signal, progress) {
  await mkdir(directory, { recursive: true })
  const folder = await mkdtemp(path.join(directory, 'CRTicket-' + update.version + '-'))
  const file = path.join(folder, update.name)
  const partial = file + '.part'
  const timeout = new AbortController()
  const combined = AbortSignal.any([signal, timeout.signal])
  const timer = setTimeout(() => timeout.abort(), 60000)
  try {
    const response = await request(update.url, { signal: combined })
    if (!response.ok || !response.body) throw new Error('下载失败，HTTP ' + response.status)
    const hash = createHash('sha256')
    let received = 0
    let previous = -1
    await pipeline(response.body, async function* (chunks) {
      for await (const chunk of chunks) {
        timer.refresh()
        received += chunk.length
        if (received > update.size) throw new Error('安装包大小异常')
        hash.update(chunk)
        const percent = Math.floor(received * 100 / update.size)
        if (percent !== previous) progress(percent)
        previous = percent
        yield chunk
      }
    }, createWriteStream(partial, { flags: 'wx', mode: 0o600 }), { signal: combined })
    if (received !== update.size || 'sha256:' + hash.digest('hex') !== update.digest) {
      throw new Error('安装包校验失败，请重新下载')
    }
    combined.throwIfAborted()
    await rename(partial, file)
    return file
  } catch (error) {
    await rm(folder, { recursive: true, force: true })
    if (timeout.signal.aborted) throw new Error('下载超时，请重试')
    throw error
  } finally {
    clearTimeout(timer)
  }
}
