<script setup>
import ArticleImage from '@/components/ArticleImage.vue'
</script>

<template>
  <article class="article-preview">
    <ArticleImage
      class="photo"
      src="https://img.remit.ee/i/qtKMZ5eJSkGH"
      alt="冬日的漠河站"
    />
    <div class="excerpt">
      <span>如何访问中国最东南西北的客运火车站</span>
      <h3>最北：漠河</h3>
      <time datetime="2026-01-17">到访时间：2026.01.17</time>
      <p>一般来说，从哈尔滨出发，可以快速前往漠河。冬季并不是漠河的旅游旺季，因此抢票不算太过于困难。</p>
    </div>
  </article>
</template>

<style scoped>
.article-preview {
  display: grid;
  grid-template-columns: 1fr 1fr;
  align-items: center;
  text-align: left;
  background: var(--el-bg-color);
  border: 1px solid var(--el-border-color-light);
  border-radius: 10px;
  overflow: hidden;
}
.photo {
  margin: 0;
  height: 100%;
  border-radius: 0;
  min-height: 240px;
}
.photo :deep(.el-image__inner),
.photo :deep(.image-state) {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  max-height: none;
  object-fit: cover;
}
.excerpt { padding: clamp(20px, 3vw, 40px); }
span, time {
  font-size: 14px;
  color: var(--el-text-color-regular);
}
span { text-wrap: balance; }
h3 {
  margin: 16px 0;
  font-size: clamp(24px, 2.5vw, 32px);
}
time {
  display: block;
  border-left: 4px solid var(--el-color-primary);
  padding: 8px 12px;
  background: var(--el-fill-color-light);
}
.excerpt p { margin: 16px 0 0; }
@media (max-width: 760px) {
  .article-preview { grid-template-columns: 1fr; }
  .photo { min-height: 0; aspect-ratio: 3 / 2; }
}
</style>
