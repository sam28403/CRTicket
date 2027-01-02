import { ref } from 'vue'

export function createUpdateSession(updater, notify) {
  const busy = ref(false)
  const percent = ref(null)
  let checking = false

  async function check(startup = false) {
    if (!startup) busy.value = true
    if (checking) return
    checking = true
    try {
      const result = await updater.check(value => {
        // 确认下载后，即使进度弹窗已关闭，也要提示后续安装错误。
        busy.value = true
        percent.value = value
      }, startup)
      if (!busy.value) return
      if (result?.error) notify.error(result.error)
      if (result?.message) notify.info(result.message)
    } catch {
      if (busy.value) notify.error('检查更新失败，请重试')
    } finally {
      checking = false
      busy.value = false
      percent.value = null
    }
  }

  return { busy, percent, check }
}
