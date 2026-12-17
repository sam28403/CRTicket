<script setup>
import { ref } from 'vue'
import { Loading, Picture as PictureIcon } from '@element-plus/icons-vue'

defineProps({ src: String, alt: String, title: String, linked: Boolean })
const attempt = ref(0)
</script>

<template>
  <el-image
    :key="attempt"
    class="article-image"
    :src="src"
    :alt="alt"
    :title="title"
    referrerpolicy="no-referrer"
    loading="lazy"
    :preview-src-list="linked ? [] : [src]"
    preview-teleported
    hide-on-click-modal
  >
    <template #placeholder>
      <span class="image-state" role="status" aria-label="图片加载中">
        <el-icon class="is-loading" :size="26"><Loading /></el-icon>
      </span>
    </template>
    <template #error>
      <button type="button" class="image-state" @click.stop.prevent="attempt++">
        <el-icon :size="26"><PictureIcon /></el-icon>
        图片加载失败，点击重试
      </button>
    </template>
  </el-image>
</template>

<style scoped>
.article-image {
  display: block;
  margin: 16px auto;
  border-radius: 8px;
}
.article-image :deep(.el-image__inner) {
  display: block;
  margin: auto;
  width: auto;
  height: auto;
  max-width: 100%;
  max-height: 75vh;
}
.article-image :deep(.el-image__inner.is-loading) { height: 160px; }
.article-image :deep(.el-image__preview) { cursor: zoom-in; }
.image-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  width: 100%;
  height: 160px;
  background: var(--el-fill-color-light);
  color: var(--el-text-color-regular);
  border: 0;
  font-size: 14px;
}
button.image-state { cursor: pointer; }
button.image-state:hover { color: var(--el-color-primary); }
button.image-state:focus-visible { outline-offset: -3px; }
</style>
