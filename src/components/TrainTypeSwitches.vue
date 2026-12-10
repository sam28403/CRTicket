<script setup>
import { trainTypeLabels } from '@/utils/trainTypeRules.js'

const highSpeed = defineModel('highSpeed', { type: Boolean, default: false })
const ordinary = defineModel('ordinary', { type: Boolean, default: false })
</script>

<template>
  <div class="train-type-switches" role="group" aria-label="车种筛选">
    <div class="train-type-option">
      <span>{{ trainTypeLabels.highSpeed }}</span>
      <el-switch
        v-model="highSpeed"
        :aria-label="`仅显示${trainTypeLabels.highSpeed}`"
        @change="enabled => { if (enabled) ordinary = false }"
      />
    </div>
    <div class="train-type-option">
      <span>{{ trainTypeLabels.ordinary }}</span>
      <el-switch
        v-model="ordinary"
        :aria-label="`仅显示${trainTypeLabels.ordinary}`"
        @change="enabled => { if (enabled) highSpeed = false }"
      />
    </div>
  </div>
</template>

<style scoped>
.train-type-switches,
.train-type-option {
  display: flex;
  align-items: center;
  gap: 8px;
}

.train-type-switches {
  flex-wrap: wrap;
  color: var(--app-muted, #4d5f72);
  font-size: 14px;
}
</style>
