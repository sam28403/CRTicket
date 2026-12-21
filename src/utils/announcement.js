import { computed, ref } from 'vue'
import { useStorage } from '@vueuse/core'
import { renderMarkdown } from './renderMarkdown.js'

const sources = import.meta.glob('/Announcement.md', {
  query: '?raw',
  import: 'default',
  eager: true,
})

const content = sources['/Announcement.md']?.replace(/\r\n?/g, '\n') ?? ''
export const announcementHtml = content.trim() ? renderMarkdown(content, { breaks: true }) : ''
export const backtopBottom = announcementHtml ? 124 : 72

// 只保留最近一次勾选时的内容，旧版布尔值无法标识对应通知。
const current = announcementHtml ? 'md:' + content : ''
const dismissed = useStorage('crticket.hideAnnouncement', '', undefined, {
  writeDefaults: false,
  flush: 'sync',
})
if (dismissed.value !== current) dismissed.value = ''

export const hideAnnouncement = computed({
  get: () => Boolean(current) && dismissed.value === current,
  set: hidden => {
    dismissed.value = hidden ? current : ''
  },
})
export const announcementOpen = ref(Boolean(announcementHtml) && !hideAnnouncement.value)
