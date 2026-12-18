import { execFileSync } from 'node:child_process'
import { chmod, copyFile, mkdir, mkdtemp, rename, rm, symlink, writeFile } from 'node:fs/promises'
import path from 'node:path'

export async function createDistribution({ directory, name, version, arch, ci }) {
  const prefix = ci ? 'CRTicket-CI' : 'CRTicket'
  const output = path.resolve('desktop-out', prefix)
  const stage = await mkdtemp('desktop-out/package-')
  try {
    if (process.platform === 'win32') {
      // 在独立目录编译，避免覆盖旧安装程序时因文件占用导致产物丢失。
      execFileSync('desktop/node_modules/innosetup/bin/ISCC.exe', [
        '/Q', '/O' + path.resolve(stage), '/DArch=' + arch, '/DAppVersion=' + version,
        ...(ci ? ['/DCI'] : []), 'desktop/windows.iss',
      ], { stdio: 'inherit' })
      const installer = prefix + '-Windows-' + arch + '-Setup.exe'
      await rename(path.join(stage, installer), path.resolve('desktop-out', installer))
    } else if (process.platform === 'darwin') {
      const bundle = path.join(stage, name + '.app')
      await rename(path.join(directory, name + '.app'), bundle)
      execFileSync('codesign', ['--force', '--deep', '--sign', '-', bundle])
      await symlink('/Applications', path.join(stage, 'Applications'))
      execFileSync('hdiutil', [
        'create', '-ov', '-format', 'UDZO', '-volname', name, '-srcfolder', stage,
        output + '-macOS-' + arch + '.dmg',
      ])
    } else {
      const id = prefix.toLowerCase()
      const applications = stage + '/usr/share/applications'
      const icons = stage + '/usr/share/icons/hicolor/1024x1024/apps'
      await mkdir(stage + '/DEBIAN')
      await mkdir(stage + '/opt')
      await mkdir(applications, { recursive: true })
      await mkdir(icons, { recursive: true })
      const appDir = path.join(stage, 'opt', id)
      await rename(directory, appDir)
      // mkdtemp 创建的目录默认为 0700，打包为 root 所有后仍需允许普通用户进入。
      await chmod(stage, 0o755)
      await chmod(appDir, 0o755)
      await copyFile('desktop/dist/app-icon.png', icons + '/' + id + '.png')
      await writeFile(applications + '/' + id + '.desktop', [
        '[Desktop Entry]', 'Type=Application', 'Name=' + name, 'Icon=' + id,
        'Exec=/opt/' + id + '/' + id, 'Categories=Utility;', 'Terminal=false', '',
      ].join('\n'))
      await writeFile(stage + '/DEBIAN/control', [
        'Package: ' + id, 'Version: ' + version, 'Maintainer: Sam-Lab',
        'Architecture: ' + (arch === 'x64' ? 'amd64' : 'arm64'),
        'Depends: libgtk-3-0, libnss3, libasound2, libgbm1, libxss1, libxtst6',
        'Description: ' + name + ' desktop ticket maker', '',
      ].join('\n'))
      execFileSync('dpkg-deb', [
        '--root-owner-group', '--build', stage, output + '-Linux-' + arch + '.deb',
      ], { stdio: 'inherit' })
    }
  } finally {
    await rm(stage, { recursive: true, force: true })
  }
}
