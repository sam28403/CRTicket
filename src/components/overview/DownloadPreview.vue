<script setup>
import { computed } from 'vue'
import { useTheme } from '@/composables/useTheme.js'

const { isDark } = useTheme()
const screenshot = computed(() =>
  `${import.meta.env.BASE_URL}Phone_${isDark.value ? 'Dark' : 'Light'}.PNG`)
const projectUrl = 'https://github.com/sam28403/CRTicket-Android'
const desktopReleaseUrl = 'https://github.com/sam28403/CRTicket/releases/latest'
</script>

<template>
  <section class="download-preview" aria-labelledby="download-title">
    <figure>
      <img :src="screenshot" alt="CRTicket Android 版本主界面" loading="lazy">
    </figure>
    <div class="download-copy">
      <h2 id="download-title">客户端已准备好</h2>
      <div class="download-actions">
        <el-button
          tag="a"
          size="large"
          :href="projectUrl"
          target="_blank"
          rel="noopener noreferrer"
        >查看Android项目</el-button>
        <el-button
          tag="a"
          type="primary"
          size="large"
          target="_blank"
          rel="noopener noreferrer"
          :href="`${projectUrl}/releases/latest`"
        >
          下载Android版本
        </el-button>
        <el-button
          tag="a"
          type="primary"
          size="large"
          target="_blank"
          rel="noopener noreferrer"
          :href="desktopReleaseUrl"
        >下载PC版本</el-button>
      </div>
      <ul class="platforms" aria-label="PC版支持的平台和架构">
        <li><strong>Windows</strong> x64、ARM64（EXE）</li>
        <li><strong>macOS</strong> ARM64（Apple Silicon，DMG）</li>
        <li><strong>Linux</strong> x64、ARM64（DEB）</li>
      </ul>
    </div>
  </section>
</template>

<style scoped>
.download-preview {
  display: grid;
  grid-template-columns: minmax(0, 360px) minmax(0, 1fr);
  align-items: center;
  gap: clamp(24px, 6vw, 80px);
  max-width: 1140px;
  margin: auto;
  padding: clamp(48px, 7vw, 96px) clamp(20px, 5vw, 64px);
  padding-top: 24px;
}
figure { margin: 0; text-align: center; }
img { display: block; width: min(100%, 320px); height: auto; margin: auto; }
.download-copy { min-width: 0; }
.download-actions { display: flex; flex-wrap: wrap; gap: 16px; margin-top: 28px; }
.download-actions .el-button + .el-button { margin-left: 0; }
.platforms {
  list-style: none;
  margin: 24px 0 0;
  padding: 0;
  color: var(--el-text-color-regular);
  line-height: 1.8;
}
.platforms strong {
  color: var(--el-text-color-primary);
  margin-right: 6px;
}
a.el-button,
a.el-button:hover,
a.el-button:focus-visible,
a.el-button:active { text-decoration: none; }
@media (max-width: 700px) {
  .download-preview { grid-template-columns: minmax(0, 1fr); }
  .download-copy { order: -1; }
  img { width: min(100%, 280px); }
}
</style>
