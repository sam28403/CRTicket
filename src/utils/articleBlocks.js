import { marked } from 'marked'
import DOMPurify from 'dompurify'
import { travelCard } from './travelCard.js'

export function articleBlocks(markdown) {
  const blocks = []
  let pending = []
  function flush() {
    if (!pending.length) return
    const fragment = DOMPurify.sanitize(marked.parser(pending), {
      RETURN_DOM_FRAGMENT: true,
      ALLOWED_TAGS: [
        'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'br', 'hr', 'a', 'img',
        'strong', 'em', 'del', 'blockquote', 'ul', 'ol', 'li', 'pre', 'code',
        'table', 'thead', 'tbody', 'tr', 'th', 'td',
      ],
      ALLOWED_ATTR: ['href', 'src', 'alt', 'title', 'start'],
      ALLOW_DATA_ATTR: false,
    })
    for (const image of fragment.querySelectorAll('img')) {
      if (!/^https:\/\//i.test(image.getAttribute('src'))) {
        image.remove()
        continue
      }
    }
    for (const link of fragment.querySelectorAll('a')) {
      if (!/^https?:\/\//i.test(link.getAttribute('href'))) link.removeAttribute('href')
      link.target = '_blank'
      link.rel = 'noopener noreferrer'
    }
    blocks.push({ fragment })
    pending = []
  }
  for (const token of marked.lexer(markdown)) {
    const card = token.type === 'paragraph' && token.tokens.length === 1
      && token.tokens[0].type === 'text' && travelCard(token.text)
    if (card) {
      flush()
      blocks.push({ card, marker: token.text })
    } else if (token.type !== 'space') pending.push(token)
  }
  flush()
  return blocks
}
