import { marked } from 'marked'
import DOMPurify from 'dompurify'

export function renderMarkdown(content, { breaks = false } = {}) {
  return DOMPurify.sanitize(marked.parse(content, { async: false, breaks }), {
    USE_PROFILES: { html: true },
  })
}
