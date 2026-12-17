<script setup>
import { computed } from 'vue'
import { isGithubPagesBuild } from '@/config/deploy.js'
import { stationLocation } from '@/utils/stationNavigation.js'

const props = defineProps({ card: Object, summary: Object })
const data = computed(() => props.summary || props.card)
const location = computed(() => props.card.station
  ? stationLocation(props.card.station)
  : { path: '/train', query: { train: props.card.train, source: 'online' } })
const duration = computed(() => {
  const { minutes } = data.value
  return [Math.floor(minutes / 60), minutes % 60].map(n => String(n).padStart(2, '0')).join(':')
})
</script>

<template>
  <el-tooltip
    :disabled="!isGithubPagesBuild"
    :trigger="['hover', 'focus', 'click']"
    content="演示版暂不支持跳转。请在 PC 版或 Android 版点击卡片查看车站或车次详情。"
  >
    <component
      :is="isGithubPagesBuild ? 'div' : 'RouterLink'"
      :to="isGithubPagesBuild ? undefined : location"
      class="travel-card"
      :tabindex="isGithubPagesBuild ? 0 : undefined"
      :target="isGithubPagesBuild ? undefined : '_blank'"
      rel="noopener"
    >
      <strong>{{ card.station || card.train }}</strong>
      <span v-if="data.from">{{ data.from }} → {{ data.to }}</span>
      <small v-if="data.total">今日 {{ data.total }} 趟列车</small>
      <small v-if="data.stationCount">{{ data.stationCount }} 站</small>
      <small v-if="data.minutes">{{ duration }}</small>
      <small v-if="data.mileage != null">{{ data.mileage }} km</small>
      <small v-if="data.minutes && data.mileage != null">
        均速 {{ (data.mileage * 60 / data.minutes).toFixed(1) }} km/h
      </small>
    </component>
  </el-tooltip>
</template>

<style scoped>
.travel-card {
  display: flex;
  flex-wrap: wrap;
  gap: 6px 16px;
  align-items: baseline;
  border: 1px solid var(--el-border-color);
  border-radius: 10px;
  padding: 14px 18px;
  margin: 16px 0;
  color: inherit;
  text-decoration: none;
}
strong { color: var(--el-color-primary); font-size: 18px; }
small { color: var(--el-text-color-regular); }
div.travel-card { cursor: help; }
a:hover { border-color: var(--el-color-primary); }
</style>
