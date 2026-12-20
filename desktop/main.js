import { app, BrowserWindow, dialog, protocol, shell } from 'electron'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import path from 'node:path'
import express from 'express'
import { initializeRailwayData, installRailwayRoutes } from './dist/railway.js'
import metadata from './package.json' with { type: 'json' }

const origin = 'crticket://app'
protocol.registerSchemesAsPrivileged([{
  scheme: 'crticket',
  privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true },
}])

async function start() {
  const service = express()
  const token = randomUUID()
  service.use((req, res, next) => {
    if (req.get('Authorization') !== token) return res.sendStatus(403)
    next()
  })
  service.use(express.json({ limit: '1mb' }))
  installRailwayRoutes(service)
  service.use(express.static(path.join(import.meta.dirname, 'dist', 'web')))
  const server = service.listen(0, '127.0.0.1')
  await once(server, 'listening')
  initializeRailwayData()
  app.on('will-quit', () => server.close())
  const base = 'http://127.0.0.1:' + server.address().port
  protocol.handle('crticket', request => {
    const url = new URL(request.url)
    if (url.host !== 'app') return new Response(null, { status: 403 })
    return fetch(base + url.pathname + url.search, {
      method: request.method,
      headers: { Authorization: token, 'Content-Type': 'application/json' },
      body: request.body,
      duplex: 'half',
      redirect: 'error',
    })
  })

  const window = new BrowserWindow({
    title: app.name,
    width: 1360, height: 900,
    icon: path.join(import.meta.dirname, 'dist', 'app-icon.png'),
    autoHideMenuBar: true,
    webPreferences: {
      sandbox: true, contextIsolation: true, nodeIntegration: false,
      ...(metadata.releaseVersion && { preload: path.join(import.meta.dirname, 'preload.cjs') }),
    },
  })
  window.removeMenu()
  window.on('page-title-updated', event => event.preventDefault())
  window.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://')) shell.openExternal(url)
    return { action: 'deny' }
  })
  window.webContents.on('will-navigate', (event, url) => {
    if (!url.startsWith(origin + '/')) event.preventDefault()
  })
  if (metadata.releaseVersion) {
    const { registerUpdater } = await import('./update/index.js')
    registerUpdater(window, metadata.releaseVersion)
  }
  await window.loadURL(origin + '/')
}

app.on('window-all-closed', () => app.quit())
app.whenReady().then(start).catch(error => {
  dialog.showErrorBox('CRTicket 启动失败', error.message)
  app.quit()
})
