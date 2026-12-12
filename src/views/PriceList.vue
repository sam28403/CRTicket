<script setup>
import { computed, h, ref } from 'vue'
import { useElementSize } from '@vueuse/core'
import AppBrand from '@/components/AppBrand.vue'
import ThemeSelect from '@/components/ThemeSelect.vue'
import { airTypes, calculateFareByGrade, fareGrades } from '@/utils/ordinaryFare.js'

const grade = ref('快速')
const air = ref('new')
const maxDistance = 5000
const scrollbarSize = 10
const tableContainer = ref(null)
const { width, height } = useElementSize(tableContainer)
const compactTable = computed(() => width.value < 600)
const rows = Array.from({ length: maxDistance }, (_, index) => ({ distance: index + 1 }))
const seats = calculateFareByGrade({ grade: grade.value, air: air.value, distance: 1 })
  .fares.map(({ seat }) => seat)

// 可视行首次渲染时计算票价，同一筛选条件下复用已计算的行。
const getPrices = computed(() => {
  const options = { grade: grade.value, air: air.value }
  const pricesByDistance = new Map()
  return distance => {
    if (!pricesByDistance.has(distance)) {
      const { fares } = calculateFareByGrade({ ...options, distance })
      pricesByDistance.set(distance, fares.map(({ price }) => price.toFixed(1)))
    }
    return pricesByDistance.get(distance)
  }
})

const columns = computed(() => {
  const compact = compactTable.value
  const pricesFor = getPrices.value
  const columnWidth = Math.floor((width.value - scrollbarSize) / (seats.length + 1))
  const heading = text => () => h('span', { class: 'column-heading' }, text)
  return [
    {
      key: 'distance',
      dataKey: 'distance',
      title: '里程（公里）',
      headerCellRenderer: heading(compact ? '里程\n公里' : '里程（公里）'),
    },
    ...seats.map((seat, index) => ({
      key: seat,
      title: seat,
      headerCellRenderer: heading(compact ? seat.replace('包厢', '包厢\n').replace('卧', '卧\n') : seat),
      dataGetter: ({ rowData }) => pricesFor(rowData.distance)[index],
    })),
  ].map(column => ({ ...column, width: columnWidth, align: 'center' }))
})

function fareRowClass({ rowIndex }) {
  return rowIndex % 2 === 1 ? 'striped-row' : ''
}
</script>

<template>
  <div class="price-page">
    <el-header class="top-header">
      <AppBrand />
      <div class="page-header-actions"><ThemeSelect /></div>
    </el-header>
    <main class="price-content">
      <div class="page-heading">
        <h1>价格列表</h1>
        <div class="page-header-actions">
          <el-button @click="$router.push('/price')">票价计算</el-button>
        </div>
      </div>
      <el-card shadow="never" class="list-filters">
        <el-form label-position="top" class="list-controls">
          <el-form-item label="计价等级">
            <el-radio-group v-model="grade" aria-label="计价等级">
              <el-radio-button v-for="item in fareGrades" :key="item" :value="item">
                {{ item }}
              </el-radio-button>
            </el-radio-group>
          </el-form-item>
          <el-form-item label="空调类型" class="air-field">
            <el-radio-group v-model="air" aria-label="空调类型">
              <el-radio-button v-for="type in airTypes" :key="type.value" :value="type.value">
                {{ type.value === 'none' ? '无空调' : type.label }}
              </el-radio-button>
            </el-radio-group>
          </el-form-item>
        </el-form>
      </el-card>
      <el-card shadow="never" class="price-results">
        <div ref="tableContainer" class="table-container">
          <el-table-v2
            v-if="width > scrollbarSize && height"
            class="price-list-table"
            :class="{ 'compact-table': compactTable }"
            :columns="columns"
            :data="rows"
            :width="width"
            :height="height"
            :header-height="compactTable ? 52 : 40"
            :row-height="36"
            :row-class="fareRowClass"
            :v-scrollbar-size="scrollbarSize"
            row-key="distance"
            scrollbar-always-on
            fixed
          />
        </div>
      </el-card>
    </main>
  </div>
</template>

<style scoped src="@/assets/styles/price.css"></style>

<style scoped>
.price-page {
  display: flex;
  flex-direction: column;
  height: 100dvh;
  min-height: 0;
  overflow: hidden;
}

.top-header,
.page-heading,
.list-filters {
  flex-shrink: 0;
}

.price-content {
  display: flex;
  flex: 1;
  flex-direction: column;
  box-sizing: border-box;
  width: 100%;
  min-height: 0;
}

.list-controls {
  display: flex;
  flex-wrap: wrap;
  gap: 20px 32px;
}

.list-controls .el-form-item {
  margin-bottom: 0;
}

.list-controls .air-field {
  width: 300px;
  max-width: 100%;
}

.price-results,
.price-results :deep(.el-card__body) {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
}

.table-container {
  flex: 1;
  min-height: 0;
  overflow: hidden;
}

.price-list-table {
  font-variant-numeric: tabular-nums;
}

.price-list-table :deep(.el-vl__horizontal) {
  display: none;
}

.price-list-table :deep(.striped-row) {
  background: var(--el-fill-color-lighter);
}

.price-list-table :deep(.column-heading) {
  white-space: pre-line;
}

.compact-table :deep(.el-table-v2__header-cell),
.compact-table :deep(.el-table-v2__row-cell) {
  padding: 0 1px;
  font-size: 11px;
  line-height: 16px;
}

@media (max-width: 600px), (max-height: 520px) {
  .price-content {
    padding: 12px;
  }

  .page-heading {
    margin-bottom: 12px;
  }

  .list-controls {
    gap: 12px 24px;
  }

  .list-filters :deep(.el-card__body) {
    padding: 10px 12px;
  }

  .price-results {
    margin-top: 12px;
  }

  .price-results :deep(.el-card__body) {
    padding: 4px 2px;
  }
}

@media (min-width: 500px) and (max-height: 520px) {
  .top-header .page-header-actions {
    flex: 0 0 auto;
  }

  .list-filters :deep(.el-card__body) {
    padding-block: 6px;
  }

  .list-controls :deep(.el-form-item__label) {
    margin-bottom: 4px;
  }
}
</style>
