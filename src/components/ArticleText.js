import { h } from 'vue'
import ArticleImage from './ArticleImage.vue'

// 只渲染 articleBlocks 已清洗的节点，保留图片在段落、链接和表格中的位置。
function renderNode(node) {
  if (node.nodeType === Node.TEXT_NODE) return node.textContent
  if (node.nodeType !== Node.ELEMENT_NODE) return null
  if (node.localName === 'img') {
    return h(ArticleImage, {
      src: node.getAttribute('src'),
      alt: node.alt,
      title: node.title,
      linked: Boolean(node.closest('a[href]')),
    })
  }
  const attrs = Object.fromEntries(Array.from(node.attributes, attr => [attr.name, attr.value]))
  return h(node.localName, attrs, Array.from(node.childNodes, renderNode))
}

export default function ArticleText({ fragment }) {
  return h('div', Array.from(fragment.childNodes, renderNode))
}
