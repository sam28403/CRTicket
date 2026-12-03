<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import {
  hasAvailableSeat as hasTicket,
  hasPlentyOfSeats as hasPlenty,
  isKnownSeat,
  otherSeatLabels,
} from '@/utils/seatAvailability.js'

const props = defineProps({
  train: {
    type: Object,
    required: true,
  },
  columns: {
    type: Array,
    required: true,
  },
  showSeatSource: { type: Boolean, default: true },
})

const seatGrid = ref(null)
const expandedSeats = ref(new Set())
const fullRowSeats = ref(new Set())
const layoutAnimations = []

const trainParts = computed(() => {
  const match = props.train.train.match(/^([A-Za-z]+)(.*)$/)
  return match
    ? { prefix: match[1], number: match[2] }
    : { prefix: '', number: props.train.train }
})

const seats = computed(() => {
  const namedOtherSeats = Object.entries(otherSeatLabels)
    .filter(([key]) => isKnownSeat(props.train.seats[key]))
  const columns = props.columns.flatMap(([key, label]) => {
    if (key === 'other' && namedOtherSeats.length) return namedOtherSeats
    return isKnownSeat(props.train.seats[key]) ? [[key, props.train.seatLabels?.[key] ?? label]] : []
  })
  return columns.map(([key, label]) => ({
    key,
    label,
    count: props.train.seats[key],
    prices: props.showSeatSource ? seatPrices(key) : [],
  }))
})

const borderClass = computed(() => {
  const knownSeats = props.columns
    .map(([key]) => [key, props.train.seats[key]])
    .filter(([, value]) =>
      isKnownSeat(value)
    )
  const availableSeats = knownSeats.filter(([, value]) => hasTicket(value))

  if (knownSeats.length && !availableSeats.length) return 'border-sold-out'

  const availableStanding = availableSeats.some(([key]) => key === 'standing')
  const availableSeated = availableSeats.filter(([key]) => key !== 'standing')
  if (availableStanding && !availableSeated.length) return 'border-standing-only'
  if (availableSeated.some(([, value]) => hasPlenty(value))) return 'border-plenty'

  return ''
})

const duration = computed(() => {
  const match = props.train.duration.match(/^(\d+):(\d+)$/)
  return match ? `${Number(match[1])}h ${Number(match[2])}min` : props.train.duration
})

function countText(value) {
  if (value === '有' || value === '>20') return '>20张'
  if (value === '无') return '0张'
  return /^\d+$/.test(value) ? `${Number(value)}张` : value
}

function countClass(value) {
  if (hasPlenty(value)) return 'plenty'
  if (/^\d+$/.test(value) && Number(value) > 0) return 'limited'
  return value === '无' || value === '0' ? 'sold-out' : 'unknown'
}

const berthLabels = { 3: '上', 2: '中', 1: '下' }

function seatPrices(key) {
  const berths = props.train.berthFares?.[key]
  if (berths?.length) {
    return berths.map(({ level, price }) => ({ price, berth: berthLabels[level] }))
  }
  const fares = props.train.fares?.[key]
  if (Array.isArray(fares)) return fares.map(price => ({ price }))
  return typeof fares === 'number' ? [{ price: fares }] : []
}

function priceText(prices) {
  return prices.map(({ price, berth }) => `￥${price}${berth ?? ''}`).join('/')
}

function countTitle(count) {
  if (!props.showSeatSource) return undefined
  return count === '>20' || count === '有' ? '官网未提供可解析的数量' : '官网返回数量'
}

function updateFullRows() {
  const grid = seatGrid.value
  const fullRows = new Set()
  const columns = grid && expandedSeats.value.size
    ? getComputedStyle(grid).gridTemplateColumns.split(' ')
    : []
  if (columns.length > 1) {
    const columnWidth = Number.parseFloat(columns[0])
    for (const price of grid.querySelectorAll('.seat-price')) {
      const item = price.parentElement
      const labelWidth = item.querySelector('.seat-label').getBoundingClientRect().width
      const gap = Number.parseFloat(getComputedStyle(item).columnGap)
      const priceWidth = [...price.children].reduce((width, part) => width + part.getBoundingClientRect().width, 0)
      if (labelWidth + gap + priceWidth > columnWidth) fullRows.add(item.dataset.seatKey)
    }
  }
  fullRowSeats.value = fullRows
}

watch(seats, updateFullRows, { flush: 'post' })
watch([seatGrid, () => expandedSeats.value.size > 0], ([grid, hasExpandedSeats], _, onCleanup) => {
  if (!grid || !hasExpandedSeats || typeof ResizeObserver === 'undefined') return
  let width = grid.getBoundingClientRect().width
  let frame
  const observer = new ResizeObserver(([entry]) => {
    if (entry.contentRect.width === width) return
    width = entry.contentRect.width
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(updateFullRows)
  })
  observer.observe(grid)
  onCleanup(() => {
    observer.disconnect()
    cancelAnimationFrame(frame)
  })
}, { flush: 'post' })

async function togglePrice(key) {
  const grid = seatGrid.value
  const animate = grid?.animate && !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const startHeight = animate ? grid.getBoundingClientRect().height : 0
  const positions = animate ? [...grid.children].map(item => [item, item.getBoundingClientRect()]) : []
  for (const animation of layoutAnimations.splice(0)) animation.cancel()

  if (expandedSeats.value.has(key)) expandedSeats.value.delete(key)
  else expandedSeats.value.add(key)

  await nextTick()
  updateFullRows()
  if (!animate) return
  await nextTick()
  if (seatGrid.value !== grid) return

  const timing = { duration: 220, easing: 'ease-out' }
  const endHeight = grid.getBoundingClientRect().height
  if (startHeight !== endHeight) {
    layoutAnimations.push(grid.animate([
      { height: `${startHeight}px`, overflow: 'clip' },
      { height: `${endHeight}px`, overflow: 'clip' },
    ], timing))
  }
  for (const [item, start] of positions) {
    const end = item.getBoundingClientRect()
    const x = start.left - end.left
    const y = start.top - end.top
    if (x || y) {
      layoutAnimations.push(item.animate([
        { transform: `translate(${x}px, ${y}px)` },
        { transform: 'none' },
      ], timing))
    }
  }
}
</script>

<template>
  <article
    class="ticket-card"
    :class="borderClass"
    :aria-label="`${train.train} ${train.from}至${train.to}`"
  >
    <div class="card-head" :class="{ 'numeric-train': !trainParts.prefix }">
      <span
        v-if="trainParts.prefix"
        class="train-prefix"
        aria-hidden="true"
      >
        {{ trainParts.prefix }}
      </span>
      <span class="train-number" aria-hidden="true">{{ trainParts.number }}</span>
      <div class="journey-time">
        <div>{{ train.departure || '--:--' }}~{{ train.arrival || '--:--' }}</div>
        <div>{{ duration || '历时待定' }}</div>
      </div>
      <div class="journey-route">
        {{ train.from }}
        <span class="route-arrow">→</span>
        {{ train.to }}
      </div>
    </div>

    <div v-if="seats.length" ref="seatGrid" class="seat-grid">
      <div
        v-for="{ key, label, count, prices } in seats"
        :key="key"
        class="seat-item"
        :class="{ 'seat-full-row': fullRowSeats.has(key) }"
        :data-seat-key="key"
      >
        <span class="seat-label">{{ label }}</span>
        <button
          v-if="prices.length"
          type="button"
          class="seat-value seat-toggle"
          :class="[countClass(count), { 'seat-price': expandedSeats.has(key) }]"
          :aria-label="`显示${label}票价`"
          :aria-pressed="expandedSeats.has(key)"
          :aria-description="expandedSeats.has(key) ? priceText(prices) : countText(count)"
          :title="expandedSeats.has(key) ? countText(count) : priceText(prices)"
          @click="togglePrice(key)"
        >
          <template v-if="expandedSeats.has(key)">
            <span v-for="({ price, berth }, index) in prices" :key="index" class="price-part">
              ￥{{ price }}<sup v-if="berth">{{ berth }}</sup>{{ index < prices.length - 1 ? '/' : '' }}
            </span>
          </template>
          <template v-else>{{ countText(count) }}</template>
        </button>
        <span v-else class="seat-value" :class="countClass(count)" :title="countTitle(count)">
          {{ countText(count) }}
        </span>
      </div>
    </div>
    <p v-else class="card-status">暂无在售席别数据</p>
    <p
      v-if="!train.canBuy && train.status && train.status !== '预订'"
      class="card-status"
    >
      {{ train.status.replaceAll('预订', '').trim() }}
    </p>
  </article>
</template>

<style scoped>
.ticket-card {
  container-type: inline-size;
  padding: 14px 16px 16px;
  border: 2px solid var(--app-border, #080808);
  border-radius: 24px;
  background: var(--app-surface, #fff);
  color: var(--app-text, #080808);
  font-family: 'FZCDXK', serif;
}

.ticket-card.border-sold-out {
  border-color: #f56c6c;
}

.ticket-card.border-standing-only {
  border-color: #e6a23c;
}

.ticket-card.border-plenty {
  border-color: #67c23a;
}

.card-head {
  display: grid;
  grid-template-columns: 19% 39% 42%;
  grid-template-rows: auto auto;
  align-items: center;
}

.train-prefix,
.train-number {
  font-family: 'MonitorConsolas', monospace;
  font-weight: 700;
  line-height: 1;
}

.train-prefix {
  grid-column: 1;
  grid-row: 1 / 3;
  font-size: 29cqw;
}

.train-number {
  grid-column: 2;
  grid-row: 1;
  font-size: 17cqw;
  letter-spacing: -0.055em;
}

.journey-time {
  grid-column: 3;
  grid-row: 1;
  font-size: 5.1cqw;
  line-height: 1.65;
  white-space: nowrap;
}

.journey-route {
  grid-column: 2 / 4;
  grid-row: 2;
  overflow-wrap: anywhere;
  font-size: 4.6cqw;
  line-height: 1.45;
}

.route-arrow {
  padding: 0 0.12em;
}

.numeric-train {
  grid-template-columns: 58% 42%;
}

.numeric-train .train-number {
  grid-column: 1;
  font-size: 20cqw;
  letter-spacing: 0;
}

.numeric-train .journey-time {
  grid-column: 2;
}

.numeric-train .journey-route {
  grid-column: 1 / 3;
}

.seat-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  align-content: start;
  gap: 2px 7%;
  margin-top: 12px;
}

.seat-item {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 0 8px;
  font-size: 4.9cqw;
  line-height: 1.35;
}

.seat-full-row {
  grid-column: 1 / -1;
}

.seat-label {
  flex: none;
  max-inline-size: 100%;
}

.seat-value {
  margin-inline-start: auto;
  white-space: nowrap;
}

.seat-toggle {
  appearance: none;
  border: 0;
  padding: 0;
  background: transparent;
  font: inherit;
  line-height: inherit;
  cursor: pointer;
}

.seat-toggle:focus-visible {
  outline: 1px solid currentColor;
  outline-offset: 1px;
  border-radius: 2px;
}

.seat-price {
  display: flex;
  flex: none;
  flex-wrap: wrap;
  justify-content: flex-end;
  max-inline-size: 100%;
  text-align: end;
  white-space: normal;
}

.price-part {
  display: inline-block;
  white-space: nowrap;
  animation: fare-in 180ms ease-out;
}

.price-part sup {
  font-size: 0.68em;
  line-height: 0;
}

@keyframes fare-in {
  from { opacity: 0; }
  to { opacity: 1; }
}

@media (prefers-reduced-motion: reduce) {
  .price-part {
    animation: none;
  }
}

.plenty {
  color: var(--app-success, #00b657);
}

.limited {
  color: var(--app-warning, #ca590c);
}

.sold-out {
  color: var(--app-danger, #ec0808);
}

.unknown {
  color: var(--app-muted, #666);
}

.card-status {
  margin: 15px 0 0;
  color: var(--app-muted, #666);
  font-size: 16px;
}

@media (max-width: 600px) {
  .ticket-card {
    padding: 10px 8px;
    border-radius: 16px;
  }
}
</style>

<style scoped>
@container (max-width: 230px) {
  .seat-grid {
    grid-template-columns: minmax(0, 1fr);
    gap: 2px;
    margin-top: 8px;
  }

  .seat-item {
    column-gap: 4px;
    font-size: 12px;
  }

  .journey-time {
    font-size: 6cqw;
  }

  .journey-route {
    grid-column: 1 / -1;
    grid-row: 3;
    margin-top: 4px;
    font-size: 12px;
  }

  .card-status {
    margin-top: 8px;
    font-size: 12px;
  }
}
</style>
