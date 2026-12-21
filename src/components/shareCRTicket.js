const text = `用 CRTicket 制作专属车票，规划你的铁路之旅！

演示版：https://sam28403.github.io/
PC版：https://github.com/sam28403/CRTicket/releases/latest
Android版：https://github.com/sam28403/CRTicket-Android/releases/latest`

async function copyText(device) {
  if (device.clipboard?.writeText) {
    try {
      await device.clipboard.writeText(text)
      return true
    } catch {
      // 部分浏览器仅允许通过选中文本复制。
    }
  }

  const previous = document.activeElement
  const field = document.createElement('textarea')
  field.value = text
  field.readOnly = true
  field.style.position = 'fixed'
  field.style.opacity = '0'
  document.body.append(field)
  try {
    field.select()
    return document.execCommand('copy')
  } catch {
    return false
  } finally {
    field.remove()
    previous?.focus({ preventScroll: true })
  }
}

export async function shareCRTicket(device = navigator) {
  // 在点击事件内启动分享，避免等待剪贴板权限时失去用户激活状态。
  const copied = copyText(device)
  try {
    if (device.share && (!device.canShare || device.canShare({ text }))) {
      await device.share({ text })
    }
  } catch {
    // 取消分享或系统分享不可用时，仍反馈复制结果。
  }
  return copied
}
