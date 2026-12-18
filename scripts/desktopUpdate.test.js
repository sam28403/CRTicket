import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { machineArch, selectUpdate } from '../desktop/update/release.js'
import { downloadUpdate } from '../desktop/update/download.js'

const data = Buffer.from('sample package')
const digest = 'sha256:' + createHash('sha256').update(data).digest('hex')
const targets = [
  ['win32', 'x64', 'Windows-x64-Setup.exe'],
  ['win32', 'arm64', 'Windows-arm64-Setup.exe'],
  ['darwin', 'arm64', 'macOS-arm64.dmg'],
  ['linux', 'arm64', 'Linux-arm64.deb'],
  ['linux', 'x64', 'Linux-x64.deb'],
]
const release = {
  tag_name: 'v261227-10',
  assets: targets.map(([, , suffix]) => ({
    name: 'CRTicket-' + suffix, size: data.length, digest,
  })),
}
const select = (current, value = release) => selectUpdate(value, current, 'win32', 'arm64')

test('原生系统架构优先，Windows 和 macOS 转译环境选择 ARM64', () => {
  for (const platform of ['win32', 'darwin']) {
    assert.equal(machineArch(platform, 'x86_64', true), 'arm64')
    assert.equal(machineArch(platform, 'x86_64', false), 'x64')
    assert.equal(machineArch(platform, 'arm64', false), 'arm64')
  }
  assert.equal(machineArch('linux', 'aarch64'), 'arm64')
  assert.equal(machineArch('linux', 'x86_64'), 'x64')
  assert.throws(() => machineArch('linux', 'armv7l'))
})

test('按系统架构选择正式版安装包，使用固定仓库', () => {
  for (const [platform, arch, suffix] of targets) {
    const update = selectUpdate(release, '261227.9', platform, arch)
    assert.equal(update.url,
      'https://github.com/sam28403/CRTicket/releases/download/v261227-10/CRTicket-' + suffix)
  }
  assert.throws(() => selectUpdate(release, '1', 'darwin', 'x64'))
})

test('不降级、不重复安装，拒绝异常标签、非正式版和缺少校验信息的包', () => {
  for (const current of ['261227-10', '261227.10.0', '270101']) {
    assert.equal(select(current), null)
  }
  for (const changes of [
    { tag_name: 'v1/../x' }, { draft: true }, { prerelease: true }, { assets: [] },
    { assets: release.assets.map(asset => ({ ...asset, digest: null })) },
  ]) {
    assert.throws(() => select('1', { ...release, ...changes }))
  }
})

async function temp(t) {
  const folder = await mkdtemp(path.join(tmpdir(), 'crticket-test-'))
  t.after(() => rm(folder, { recursive: true, force: true }))
  return folder
}

test('流式下载后校验并保存安装包', async t => {
  const folder = await temp(t)
  const progress = []
  const file = await downloadUpdate(select('1'), folder, () => new Response(data),
    new AbortController().signal, value => progress.push(value))
  assert.deepEqual(await readFile(file), data)
  assert.equal(progress.at(-1), 100)
})

test('取消、网络错误、截断、超长和同长度篡改都不保留安装包', async t => {
  const folder = await temp(t)
  const last = new Response(data)
  for (const response of [
    new Response(null, { status: 404 }), new Response('short'), new Response(data + '!'),
    new Response(Buffer.alloc(data.length)), last,
  ]) {
    const controller = new AbortController()
    await assert.rejects(downloadUpdate(select('1'), folder, () => response,
      controller.signal, () => {
        if (response === last) controller.abort()
      }))
    assert.deepEqual(await readdir(folder), [])
  }
})
