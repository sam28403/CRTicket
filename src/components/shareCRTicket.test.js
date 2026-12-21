import assert from 'node:assert/strict'
import test from 'node:test'
import { shareCRTicket } from './shareCRTicket.js'

test('取消系统分享后仍保留与分享内容相同的文案', async () => {
  let copied
  let shared
  const result = await shareCRTicket({
    clipboard: { writeText: async text => { copied = text } },
    async share(data) {
      shared = data.text
      throw new DOMException('取消', 'AbortError')
    },
  })
  assert.equal(result, true)
  assert.match(copied, /^用 CRTicket 制作专属车票，规划你的铁路之旅！\n\n演示版：/)
  assert.equal(shared, copied)
})

test('设备不支持文本分享时只复制', async () => {
  let shared = false
  const result = await shareCRTicket({
    clipboard: { writeText: async () => {} },
    canShare: () => false,
    share: () => { shared = true },
  })
  assert.equal(result, true)
  assert.equal(shared, false)
})

test('剪贴板被拒绝后尝试兼容复制，复制失败仍可分享', async t => {
  let shared = false
  let removed = false
  globalThis.document = {
    body: { append() {} },
    createElement: () => ({
      style: {},
      select() {},
      remove() { removed = true },
    }),
    execCommand: () => false,
  }
  t.after(() => { delete globalThis.document })
  const result = await shareCRTicket({
    clipboard: { writeText: async () => { throw new Error('拒绝') } },
    share: () => { shared = true },
  })
  assert.equal(result, false)
  assert.equal(shared, true)
  assert.equal(removed, true)
})
