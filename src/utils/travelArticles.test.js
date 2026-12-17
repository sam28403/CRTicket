import test from 'node:test'
import assert from 'node:assert/strict'
import { travelCard } from './travelCard.js'
import { validArticle, articleIndex, articleText } from './travelArticles.js'

test('文章只允许 travel 目录内的 Markdown 文件', () => {
  assert.ok(validArticle('# 置顶.MD'))
  for (const file of [null, ['a.md'], '.md', '../a.md', 'a\\b.md', 'a.md\n', 'a.txt']) {
    assert.equal(validArticle(file), false)
  }
})

test('置顶优先，日期缺失保留文章，文件名中的井号正确编码', async t => {
  const signal = new AbortController().signal
  t.mock.method(globalThis, 'fetch', async url => {
    const path = new URL(url)
    if (path.pathname.includes('/commits')) {
      const file = path.searchParams.get('path')
      if (file === 'travel/#说明.md') return new Response(null, { status: 403 })
      const date = file === 'travel/A.md' ? '2026-01-01' : '2026-02-01'
      return Response.json([{ commit: { committer: { date } } }])
    }
    if (path.pathname.endsWith('/travel')) {
      return Response.json(['A.md', '#说明.md', 'B.md', 'other'].map(name => ({ type: 'file', name })))
    }
    assert.ok(path.pathname.endsWith('/' + encodeURIComponent('#说明.md')))
    return Response.json({ encoding: 'base64', content: Buffer.from('正文').toString('base64') })
  })
  const list = await articleIndex(signal)
  assert.deepEqual(list.map(item => item.title), ['说明', 'B', 'A'])
  assert.equal(await articleText(list[0].file, signal), '正文')
})

test('卡片支持车站、双车次、区间与手填指标，非法格式保留为原文', () => {
  assert.deepEqual(travelCard('{漠河}'), { station: '漠河' })
  assert.equal(travelCard('{g100/97}').train, 'G100/97')
  assert.equal(travelCard('{G1，北京南，上海虹桥}').to, '上海虹桥')
  assert.deepEqual(travelCard('{K4652,贵阳,宁波,10,1794,1985}'), {
    train: 'K4652', from: '贵阳', to: '宁波', stationCount: 10, minutes: 1794, mileage: '1985',
  })
  for (const text of ['{G1,,乙}', '{G1,甲,乙,2,0,1}', '{G1,甲,乙,2,1,-1}', '{甲,乙}', '{{甲}}']) {
    assert.equal(travelCard(text), undefined)
  }
})
