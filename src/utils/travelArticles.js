const base = 'https://api.github.com/repos/sam28403/CRTicket-Android'
const directory = base + '/contents/travel'

export function validArticle(file) {
  return typeof file === 'string' && file.length <= 255
    && /^[^/\\\x00-\x1f\x7f-\x9f]+\.md$/i.test(file)
}

async function read(url, signal, refresh) {
  const options = { signal: AbortSignal.any([signal, AbortSignal.timeout(15000)]) }
  try {
    const response = await fetch(url, { ...options, cache: refresh ? 'reload' : 'default' })
    if (!response.ok) throw new Error('HTTP ' + response.status)
    const data = await response.clone().json()
    if (typeof caches !== 'undefined') {
      caches.open('crticket-travel').then(cache => cache.put(url, response)).catch(() => {})
    }
    return data
  } catch (error) {
    if (refresh || signal.aborted || typeof caches === 'undefined') throw error
    const cache = await caches.open('crticket-travel')
    const saved = await cache.match(url)
    if (!saved) throw error
    return saved.json()
  }
}

export async function articleIndex(signal, refresh) {
  const entries = await read(directory + '?ref=master', signal, refresh)
  const articles = entries.filter(entry => entry.type === 'file' && validArticle(entry.name))
    .map(({ name }) => ({
      file: name,
      title: name.slice(0, -3).replace(/^#\s*/, ''),
      pinned: name.startsWith('#'),
      modified: 0,
    }))
  const queue = articles.values()
  async function loadDates() {
    for (const article of queue) {
      signal.throwIfAborted()
      const params = new URLSearchParams({ sha: 'master', path: 'travel/' + article.file, per_page: 1 })
      try {
        const [latest] = await read(base + '/commits?' + params, signal, refresh)
        article.modified = Date.parse(latest?.commit?.committer?.date) || 0
      } catch {
        // 提交记录受限时仍可浏览目录。
      }
    }
  }
  await Promise.all(Array.from({ length: 4 }, loadDates))
  return articles.sort((a, b) => b.pinned - a.pinned || b.modified - a.modified
    || (a.file < b.file ? -1 : a.file > b.file ? 1 : 0))
}

export async function articleText(file, signal, refresh) {
  if (!validArticle(file)) throw new Error('Invalid article')
  const url = directory + '/' + encodeURIComponent(file) + '?ref=master'
  const data = await read(url, signal, refresh)
  if (data.encoding !== 'base64' || !data.content) throw new Error('Invalid content')
  const bytes = Uint8Array.from(atob(data.content), char => char.charCodeAt(0))
  return new TextDecoder().decode(bytes)
}
