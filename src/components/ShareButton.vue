<template>
  <button
    type="button"
    class="el-backtop share-button"
    aria-label="分享 CRTicket"
    title="分享 CRTicket"
    @click="share"
  >
    <el-icon><Share /></el-icon>
  </button>
</template>

<script setup>
import { Share } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import { shareCRTicket } from './shareCRTicket.js'

async function share() {
  const copied = await shareCRTicket()
  if (copied) {
    ElMessage.success('分享文案已复制')
  } else {
    ElMessage.warning('分享文案复制失败')
  }
}
</script>

<style scoped>
.share-button {
  right: 20px;
  bottom: 20px;
  border: 0;
  padding: 0;
}

@media print {
  .share-button {
    display: none;
  }
}
</style>
