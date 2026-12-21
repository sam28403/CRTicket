<template>
  <router-view v-slot="{ Component }">
    <KeepAlive include="TrainList,TrainQuery">
      <component :is="Component" />
    </KeepAlive>
  </router-view>
  <ShareButton />
</template>

<script setup>
import ShareButton from '@/components/ShareButton.vue'
</script>
