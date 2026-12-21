<template>
  <template v-if="announcementHtml">
    <button
      type="button"
      class="el-backtop announcement-button"
      aria-label="全局通知"
      title="全局通知"
      @click="announcementOpen = true"
    >
      <el-icon><Bell /></el-icon>
      <span v-if="!hideAnnouncement" class="notification-dot" />
    </button>
    <el-dialog
      v-model="announcementOpen"
      title="全局通知"
      :z-index="3100"
      width="min(720px, calc(100vw - 32px))"
      align-center
      :close-on-click-modal="false"
      destroy-on-close
    >
      <article class="update-log update-log-entry" v-html="announcementHtml"></article>
      <template #footer>
        <div class="announcement-actions">
          <el-checkbox v-model="hideAnnouncement">不默认显示</el-checkbox>
          <el-button type="primary" @click="announcementOpen = false">关闭</el-button>
        </div>
      </template>
    </el-dialog>
  </template>
</template>

<script setup>
import { Bell } from '@element-plus/icons-vue'
import { announcementHtml, announcementOpen, hideAnnouncement } from '@/utils/announcement.js'
import '@/assets/styles/update-log.css'
</script>

<style scoped>
.announcement-button {
  right: 20px;
  bottom: 72px;
  border: 0;
  padding: 0;
}

.notification-dot {
  position: absolute;
  top: 2px;
  right: 2px;
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: var(--el-color-danger);
}

.update-log-entry :deep(img) {
  display: block;
  max-width: min(100%, 420px);
  max-height: 240px;
  margin-inline: auto;
}

.announcement-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

@media print {
  .announcement-button {
    display: none;
  }
}
</style>
