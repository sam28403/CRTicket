import assert from 'node:assert/strict'
import test from 'node:test'
import svgCaptcha from 'svg-captcha'
import { bundleCaptcha } from './captchaPlugin.js'

test('浏览器验证码与 svg-captcha 原库在相同随机序列下生成相同的文字和 SVG', async t => {
  const source = await bundleCaptcha()
  const url = 'data:text/javascript;base64,' + Buffer.from(source).toString('base64')
  const { default: browserCaptcha } = await import(url)
  const options = {
    size: 5,
    noise: 3,
    color: true,
    background: '#eef2f6',
    ignoreChars: '0oO1ilI',
  }
  let seed = 1
  t.mock.method(Math, 'random', () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  })
  for (let i = 1; i <= 10; i++) {
    seed = i
    const expected = svgCaptcha.create(options)
    seed = i
    const actual = browserCaptcha.create(options)
    assert.deepEqual(actual, expected)
  }
})
