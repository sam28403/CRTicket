<script>
import { ElMessage } from 'element-plus'
import { createUpdateSession } from './updateSession.js'

const updater = window.desktopUpdater
const { busy, percent, check } = createUpdateSession(updater, ElMessage)
</script>

<script setup>
import { onMounted } from 'vue'

defineOptions({ inheritAttrs: false })
const props = defineProps({ startup: Boolean })
onMounted(() => {
  if (props.startup && updater) check(true)
})
</script>

<template>
  <el-button v-if="updater && !startup" v-bind="$attrs" :loading="busy" @click="check()">
    检查更新
  </el-button>
  <el-dialog
    v-if="startup"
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
