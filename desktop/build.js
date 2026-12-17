import { build } from 'vite'
import { imagesToIco } from 'png-to-ico'
import { resize } from 'png-to-ico/lib/png.js'
import { PNG } from 'pngjs'
import { promisify } from 'node:util'
import { copyFile, readFile, writeFile } from 'node:fs/promises'
import { packager } from '@electron/packager'

const outDir = 'desktop/dist'
await build({
  configFile: false,
  publicDir: false,
  build: {
    ssr: 'server/railway.js',
    outDir,
    emptyOutDir: true,
  },
})
await build({ mode: 'desktop', build: { outDir: outDir + '/web' } })
await copyFile('server/db/lcr-offline.json', outDir + '/lcr-offline.json')

const icon = process.platform === 'win32' ? outDir + '/Picture1.ico' : undefined
if (icon) {
  // Node 27 下 pngjs 的同步解码器与 zlib 不兼容。
  const decoder = new PNG()
  const image = await promisify(decoder.parse.bind(decoder))(await readFile('public/Picture1.png'))
  const sizes = [16, 32, 48, 256].map(size => resize(image, size, size))
  await writeFile(icon, imagesToIco(sizes))
}

const paths = await packager({
  dir: 'desktop',
  out: 'desktop-out',
  name: 'CRTicket',
  icon,
  overwrite: true,
  ignore: [/^\/(build|storage|localApi)\.js$/],
  electronZipDir: process.env.ELECTRON_ZIP_DIR,
})
console.log(paths)
