import { build } from 'vite'
import { copyFile, readFile, writeFile } from 'node:fs/promises'
import { packager } from '@electron/packager'
import { prepareIcon } from './build/icons.js'
import { createDistribution } from './build/packages.js'

const ci = process.argv.includes('--ci')
const name = ci ? 'CRTicket CI' : 'CRTicket'
const id = ci ? 'crticket-ci' : 'crticket'
const { version } = JSON.parse(await readFile('package.json', 'utf8'))
const arch = process.argv.slice(2).find(arg => arg !== '--ci') || process.arch
if (!['x64', 'arm64'].includes(arch)) throw new Error('仅支持 x64 和 arm64')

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
await build({
  mode: 'desktop',
  define: { 'import.meta.env.VITE_DESKTOP_UPDATER': JSON.stringify(!ci) },
  build: { outDir: outDir + '/web' },
})
await copyFile('server/db/timetables/lcr-offline.json', outDir + '/lcr-offline.json')

const icon = await prepareIcon(outDir, ci)
const [directory] = await packager({
  dir: 'desktop',
  arch,
  out: 'desktop-out',
  name,
  executableName: process.platform === 'linux' ? id : name,
  appBundleId: ci ? 'cc.samlab.ticket.ci' : 'cc.samlab.ticket',
  appCategoryType: 'public.app-category.utilities',
  icon,
  overwrite: true,
  ignore: [
    ...(ci ? [/^\/update(\/|$)/, /^\/preload\.cjs$/] : []),
    /^\/(build|icons)(\/|$)/,
    /^\/(build|storage|localApi)\.js$/,
    /^\/windows\.iss$/,
    /^\/dist\/CRTicket\.(ico|icns|iconset)/,
  ],
  afterCopy: [async ({ buildPath }) => {
    const file = buildPath + '/package.json'
    const metadata = JSON.parse(await readFile(file, 'utf8'))
    metadata.productName = name
    if (!ci) metadata.releaseVersion = version
    await writeFile(file, JSON.stringify(metadata, null, 2))
  }],
  electronZipDir: process.env.ELECTRON_ZIP_DIR,
})
await createDistribution({ directory, name, version, arch, ci })
