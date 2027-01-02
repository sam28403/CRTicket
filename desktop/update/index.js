import { app, dialog, ipcMain, net, shell } from 'electron'
import { execFile, spawn } from 'node:child_process'
import { once } from 'node:events'
import { machine } from 'node:os'
import { promisify } from 'node:util'
import { latestRelease, machineArch, selectUpdate } from './release.js'
import { downloadUpdate } from './download.js'

const request = (url, options) => net.fetch(url, { ...options, cache: 'no-store' })

async function install(file) {
  if (process.platform === 'win32') {
    const setup = spawn(file, ['/NORESTART'], { detached: true, stdio: 'ignore' })
    await once(setup, 'spawn')
    setup.unref()
  } else if (process.platform === 'darwin') {
    const error = await shell.openPath(file)
    if (error) throw new Error(error)
  } else {
    try {
      await promisify(execFile)('/usr/bin/pkexec', ['/usr/bin/dpkg', '-i', file])
    } catch (error) {
      if (error.code !== 'ENOENT') throw error
      const message = await shell.openPath(file)
      if (message) throw new Error(message)
    }
  }
  app.quit()
}

async function check(window, version, signal) {
  const response = await request(latestRelease, {
    signal: AbortSignal.any([signal, AbortSignal.timeout(20000)]),
  })
  if (!response.ok) throw new Error('检查更新失败，HTTP ' + response.status)
  const arch = machineArch(process.platform, machine(), app.runningUnderARM64Translation)
  const update = selectUpdate(await response.json(), version, process.platform, arch)
  if (!update) return '当前没有可用更新'
  if (process.platform === 'linux') {
    const { stdout } = await promisify(execFile)('/usr/bin/dpkg', ['--print-architecture'])
      .catch(() => { throw new Error('本机未安装 dpkg，无法安装 Debian 包') })
    const expected = arch === 'x64' ? 'amd64' : 'arm64'
    if (stdout.trim() !== expected) throw new Error('系统软件包架构与处理器不匹配')
  }

  const size = (update.size / 1024 ** 2).toFixed(1)
  const result = await dialog.showMessageBox(window, {
    type: 'info', message: '发现新版本 CRTicket ' + update.version,
    detail: '当前版本 ' + version + '\n' + update.name,
    buttons: [`下载正式版（${size} MB）`, '稍后再说'], cancelId: 1,
  })
  if (result.response !== 0) return
  const send = percent => {
    window.setProgressBar(percent / 100)
    window.webContents.send('update:progress', percent)
  }
  send(0)
  const file = await downloadUpdate(update, app.getPath('downloads'), request, signal, send)
  window.setProgressBar(-1)
  window.webContents.send('update:progress', null)
  const mac = process.platform === 'darwin'
  const prompt = await dialog.showMessageBox(window, {
    type: 'info', message: '安装包已通过校验',
    detail: file + '\n\n' + (mac
      ? '退出后，请将 CRTicket 拖入 Applications 文件夹并确认替换。'
      : '安装时将退出应用，请先保存工作。'),
    buttons: [mac ? '退出并打开磁盘映像' : '安装并退出', '打开所在文件夹', '稍后安装'],
    cancelId: 2, defaultId: 2,
  })
  if (prompt.response === 1) shell.showItemInFolder(file)
  if (prompt.response !== 0) return
  try {
    await install(file)
  } catch {
    shell.showItemInFolder(file)
    throw new Error('安装取消或失败，可从下载目录手动安装')
  }
}

export function registerUpdater(window, version) {
  let active
  let checked = false
  const trusted = event => event.sender === window.webContents &&
    event.senderFrame === window.webContents.mainFrame &&
    event.senderFrame.url.startsWith('crticket://app/')
  ipcMain.on('update:cancel', event => {
    if (trusted(event)) active?.abort()
  })
  ipcMain.handle('update:check', async (event, startup) => {
    if (!trusted(event) || active || (startup && checked)) return
    checked = true
    active = new AbortController()
    try {
      return { message: await check(window, version, active.signal) }
    } catch (error) {
      if (active.signal.aborted) return
      return { error: /[\u4e00-\u9fff]/.test(error.message)
        ? error.message : '更新失败，请检查网络和磁盘空间后重试' }
    } finally {
      active = null
      if (!window.isDestroyed()) window.setProgressBar(-1)
    }
  })
}
