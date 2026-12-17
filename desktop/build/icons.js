import { execFileSync } from 'node:child_process'
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises'
import { promisify } from 'node:util'
import { imagesToIco } from 'png-to-ico'
import { resize } from 'png-to-ico/lib/png.js'
import { PNG } from 'pngjs'

export async function prepareIcon(outDir, ci) {
  const source = ci ? 'desktop/icons/ci.png' : 'desktop/icons/main.png'
  await copyFile(source, outDir + '/app-icon.png')
  if (process.platform === 'linux') return

  // Node 27 下 pngjs 的同步解码器与 zlib 不兼容。
  const decoder = new PNG()
  const image = await promisify(decoder.parse.bind(decoder))(await readFile(source))
  if (process.platform === 'win32') {
    const icon = outDir + '/CRTicket.ico'
    const sizes = [16, 32, 48, 256].map(size => resize(image, size, size))
    await writeFile(icon, imagesToIco(sizes))
    return icon
  }

  const iconset = outDir + '/CRTicket.iconset'
  await mkdir(iconset)
  for (const size of [16, 32, 128, 256, 512]) {
    for (const scale of [1, 2]) {
      const pixels = size * scale
      const name = 'icon_' + size + 'x' + size + (scale === 2 ? '@2x' : '')
      await writeFile(iconset + '/' + name + '.png', PNG.sync.write(resize(image, pixels, pixels)))
    }
  }
  execFileSync('iconutil', ['-c', 'icns', iconset])
  return outDir + '/CRTicket.icns'
}
