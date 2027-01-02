<template>
  <router-view v-slot="{ Component }">
    <KeepAlive include="TrainList,TrainQuery">
      <component :is="Component" />
    </KeepAlive>
  </router-view>
  <AnnouncementButton />
  <ShareButton />
  <DesktopUpdate v-if="DesktopUpdate" startup />
</template>

<script setup>
import AnnouncementButton from '@/components/AnnouncementButton.vue'
import ShareButton from '@/components/ShareButton.vue'
import { DesktopUpdate } from '@/components/desktopUpdate.js'
</script>
