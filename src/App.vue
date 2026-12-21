<template>
  <router-view v-slot="{ Component }">
    <KeepAlive include="TrainList,TrainQuery">
      <component :is="Component" />
    </KeepAlive>
  </router-view>
  <AnnouncementButton />
  <ShareButton />
</template>

<script setup>
import AnnouncementButton from '@/components/AnnouncementButton.vue'
import ShareButton from '@/components/ShareButton.vue'
</script>
