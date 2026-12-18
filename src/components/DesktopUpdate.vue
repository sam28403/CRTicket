<script setup>
import { ref } from 'vue'
import { ElMessage } from 'element-plus'

const busy = ref(false)
const percent = ref(null)
const updater = window.desktopUpdater

async function check() {
  busy.value = true
  try {
    const result = await updater.check(value => { percent.value = value })
    if (result?.error) ElMessage.error(result.error)
    if (result?.message) ElMessage.info(result.message)
  } catch {
    ElMessage.error('检查更新失败，请重试')
  } finally {
    busy.value = false
    percent.value = null
  }
}
</script>

<template>
  <el-button v-if="updater" v-bind="$attrs" :loading="busy" @click="check">检查更新</el-button>
  <el-dialog
    :model-value="percent !== null"
    title="正在下载更新"
    width="min(400px, 90vw)"
    append-to-body
    :show-close="false"
    :close-on-click-modal="false"
    :close-on-press-escape="false"
  >
    <el-progress :percentage="percent ?? 0" />
    <template #footer>
      <el-button @click="updater.cancel()">取消下载</el-button>
    </template>
  </el-dialog>
</template>
