import { defineAsyncComponent } from 'vue'

export const DesktopUpdate = import.meta.env.MODE === 'desktop' &&
  import.meta.env.VITE_DESKTOP_UPDATER === true
  ? defineAsyncComponent(() => import('./DesktopUpdate.vue'))
  : null
