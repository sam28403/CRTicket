const repository = 'sam28403/CRTicket'
export const latestRelease = `https://api.github.com/repos/${repository}/releases/latest`

function parts(version) {
  if (!/^\d+(?:[.-]\d+)*$/.test(version)) throw new Error('无法识别版本号')
  return version.split(/[.-]/).map(BigInt)
}

function newer(version, current) {
  const next = parts(version)
  const local = parts(current)
  for (let i = 0; i < Math.max(next.length, local.length); i++) {
    const difference = (next[i] ?? 0n) - (local[i] ?? 0n)
    if (difference !== 0n) return difference > 0n
  }
  return false
}

export function machineArch(platform, machine, translated) {
  if (platform === 'win32' || platform === 'darwin') {
    if (translated) return 'arm64'
  }
  switch (machine.toLowerCase()) {
    case 'x86_64':
    case 'amd64':
    case 'x64':
      return 'x64'
    case 'aarch64':
    case 'arm64':
      return 'arm64'
    default:
      throw new Error('暂不支持本机的处理器架构')
  }
}

export function selectUpdate(release, current, platform, arch) {
  const tag = release.tag_name
  if (release.draft || release.prerelease || !/^v\d/.test(tag)) {
    throw new Error('未找到有效的正式版本')
  }
  const version = tag.slice(1)
  if (!newer(version, current)) return null

  const suffix = {
    win32: `Windows-${arch}-Setup.exe`,
    darwin: arch === 'arm64' ? 'macOS-arm64.dmg' : null,
    linux: `Linux-${arch}.deb`,
  }[platform]
  const name = `CRTicket-${suffix}`
  const asset = release.assets?.find(item => item.name === name)
  if (!asset || !suffix || !['arm64', 'x64'].includes(arch)) {
    throw new Error(`${tag} 暂无适用于本机的安装包`)
  }
  if (!/^sha256:[a-f0-9]{64}$/.test(asset.digest) ||
      !Number.isSafeInteger(asset.size) || asset.size <= 0) {
    throw new Error('安装包缺少有效的校验信息，请稍后重试')
  }
  return {
    version, name, size: asset.size, digest: asset.digest,
    url: `https://github.com/${repository}/releases/download/${tag}/${name}`,
  }
}
