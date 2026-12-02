<script setup>
import { RouterLink } from 'vue-router'
import { stationLocation } from '@/utils/stationNavigation.js'

defineProps({
  name: { type: String, required: true },
  enabled: { type: Boolean, default: true },
})
</script>

<template>
  <RouterLink
    v-if="enabled"
    :to="stationLocation(name)"
    class="station-link"
    :title="`查看${name.trim()}的当天车站大屏`"
  >
    {{ name }}
  </RouterLink>
  <span v-else>{{ name }}</span>
</template>

<style scoped>
.station-link {
  color: var(--el-color-primary);
  text-decoration: none;
}
.station-link:hover {
  text-decoration: underline;
}
</style>
