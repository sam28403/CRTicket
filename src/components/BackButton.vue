<script setup>
import { ArrowLeft } from '@element-plus/icons-vue'
import { useRouter } from 'vue-router'
import { isDesktop } from '@/config/deploy.js'

const router = useRouter()

function goBack() {
  if (window.history.state?.back || window.history.length > 1) {
    router.back()
  } else {
    router.replace('/')
  }
}
</script>

<template>
  <el-button
    v-if="isDesktop && $route.path !== '/'"
    :icon="ArrowLeft"
    title="返回上一页"
    @click="goBack"
  >返回</el-button>
</template>
