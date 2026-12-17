import { createApp } from 'vue'
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
import 'element-plus/theme-chalk/dark/css-vars.css'
import './assets/styles/theme.css'
import { initializeTheme } from './composables/useTheme'

initializeTheme()
import './assets/styles/fonts.css'
import App from './App.vue'
import router from './router'
import {createPinia} from "pinia";

if (import.meta.env.MODE === 'desktop') {
  const { initializeProfile } = await import('../desktop/localApi.js')
  try {
    await initializeProfile()
  } catch (error) {
    document.querySelector('#app').textContent = '无法打开本地档案，请检查磁盘空间和目录权限后重试。'
    throw error
  }
}

createApp(App).use(createPinia()).use(router).use(ElementPlus).mount('#app')
