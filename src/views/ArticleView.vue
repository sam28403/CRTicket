<script setup>
import { backtopBottom } from '@/utils/announcement.js'
import { computed, ref, shallowRef, watch } from 'vue'
import { useRoute } from 'vue-router'
import { ArrowRight, Refresh } from '@element-plus/icons-vue'
import AppBrand from '@/components/AppBrand.vue'
import ThemeSelect from '@/components/ThemeSelect.vue'
import TravelCard from '@/components/TravelCard.vue'
import ArticleText from '@/components/ArticleText.js'
import { isGithubPagesBuild } from '@/config/deploy.js'
import { articleIndex, articleText, validArticle } from '@/utils/travelArticles.js'
import { articleBlocks } from '@/utils/articleBlocks.js'
import api, { timetableTimeout } from '@/api.js'

const route = useRoute()
const file = computed(() => route.query.file)
const revision = ref(0)
const loading = ref(false)
const error = ref('')
const articles = shallowRef([])
const blocks = shallowRef([])
const summaries = shallowRef(new Map())
const dateFormat = new Intl.DateTimeFormat('zh-CN', { dateStyle: 'long', timeZone: 'Asia/Shanghai' })

async function loadCards(content, signal) {
  if (isGithubPagesBuild) return
  const markers = [...new Set(content.filter(item => item.card && !item.card.minutes)
    .map(item => item.marker))]
  if (!markers.length) return
  try {
    const { data } = await api.post('/travel-cards', { markers }, { signal, timeout: timetableTimeout })
    if (!signal.aborted) summaries.value = new Map(markers.map((key, index) => [key, data[index]]))
  } catch {
    // 时刻表不可用时保留原文提供的卡片信息。
  }
}

watch([file, revision], async ([name, version], previous, onCleanup) => {
  const controller = new AbortController()
  const signal = controller.signal
  onCleanup(() => controller.abort())
  const refresh = version > 0 && version !== previous[1]
  loading.value = true
  error.value = ''
  summaries.value = new Map()
  blocks.value = []
  window.scrollTo(0, 0)
  try {
    if (name === undefined) {
      if (refresh || !articles.value.length) {
        const list = await articleIndex(signal, refresh)
        if (!signal.aborted) articles.value = list
      }
    } else if (validArticle(name)) {
      const text = await articleText(name, signal, refresh)
      if (signal.aborted) return
      blocks.value = articleBlocks(text)
      loadCards(blocks.value, signal)
    } else {
      error.value = '文章地址无效'
    }
  } catch {
    if (!signal.aborted) error.value = '加载失败，请稍后重试'
  } finally {
    if (!signal.aborted) loading.value = false
  }
}, { immediate: true })

</script>

<template>
  <el-header class="top-header">
    <AppBrand />
    <div class="page-header-actions"><ThemeSelect /></div>
  </el-header>
  <main>
    <header class="heading">
      <h1 v-if="file === undefined">铁路旅游</h1>
      <RouterLink v-else to="/article">← 返回文章列表</RouterLink>
      <el-button :icon="Refresh" :loading="loading" @click="revision++">刷新</el-button>
    </header>
    <el-skeleton v-if="loading" animated :rows="5" />
    <el-empty v-else-if="error" :description="error" />
    <template v-else-if="file === undefined">
      <el-empty v-if="!articles.length" description="暂无文章" />
      <RouterLink
        v-for="item in articles" :key="item.file" class="entry"
        :to="{ path: '/article', query: { file: item.file } }"
      >
        <div>
          <el-tag v-if="item.pinned" size="small">置顶</el-tag>
          <strong>{{ item.title }}</strong>
          <time v-if="item.modified">{{ dateFormat.format(item.modified) }} 更新</time>
        </div>
        <el-icon><ArrowRight /></el-icon>
      </RouterLink>
    </template>
    <article v-else>
      <template v-for="(block, index) in blocks" :key="index">
        <TravelCard v-if="block.card" :card="block.card" :summary="summaries.get(block.marker)" />
        <ArticleText v-else :fragment="block.fragment" />
      </template>
    </article>
    <el-backtop :right="20" :bottom="backtopBottom" />
  </main>
</template>

<style scoped src="@/assets/styles/article.css"></style>
