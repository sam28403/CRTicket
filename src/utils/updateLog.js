import { computed } from 'vue'
import { renderMarkdown } from './renderMarkdown.js'

const sources = import.meta.glob('/changelog/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
})

export const entries = computed(() => Object.entries(sources)
  .sort(([left], [right]) => right.localeCompare(left))
  .map(([path, content]) => ({
    path,
    html: renderMarkdown(content),
  })))
