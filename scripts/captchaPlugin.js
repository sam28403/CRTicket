import { createRequire } from 'node:module'
import { readFile } from 'node:fs/promises'
import { rolldown } from 'rolldown'
import svgCaptcha from 'svg-captcha'

const require = createRequire(import.meta.url)
const moduleId = 'virtual:svg-captcha'

// 只适配 svg-captcha 的 Node 字体加载和断言，保留原库的随机选字及路径绘制。
export async function bundleCaptcha() {
  const fontPath = require.resolve('svg-captcha/fonts/Comismsh.ttf')
  const bytes = await readFile(fontPath, 'base64')
  const { font, ...defaults } = svgCaptcha.options
  const bundle = await rolldown({
    input: require.resolve('svg-captcha'),
    platform: 'browser',
    plugins: [{
      name: 'captcha-browser-font',
      resolveId(id) {
        if (id === 'assert') return '\0captcha-assert'
      },
      load(id) {
        if (id === '\0captcha-assert') {
          return 'module.exports = (value, message) => { if (!value) throw Error(message) }'
        }
        if (id === require.resolve('svg-captcha/lib/option-manager.js')) {
          return `
            const opentype = require('opentype.js')
            const bytes = Uint8Array.from(atob('${bytes}'), c => c.charCodeAt(0))
            exports.options = ${JSON.stringify(defaults)}
            exports.options.font = opentype.parse(bytes.buffer)
          `
        }
      },
    }],
  })
  try {
    const { output } = await bundle.generate({ format: 'es' })
    return output[0].code
  } finally {
    await bundle.close()
  }
}

export function captchaPlugin() {
  return {
    name: 'svg-captcha',
    resolveId(id) {
      if (id === moduleId) return '\0' + id
    },
    load(id) {
      if (id === '\0' + moduleId) return bundleCaptcha()
    },
  }
}
