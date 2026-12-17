import test from 'node:test'
import assert from 'node:assert/strict'
import { travelSummaries } from './travelCards.js'
import { travelCard } from '../../src/utils/travelCard.js'

test('文章卡片优先当日方案，跨日区间按首末站里程差计算', () => {
  const stops = [
    { station: '甲', departure: '22:00', mileage: 0 },
    { station: '乙', arrival: '23:00', departure: '23:05', mileage: 80 },
    { station: '丙', arrival: '01:10', arrivalDay: 1, mileage: 230 },
  ]
  const schedule = { startDate: '2026-01-01', endDate: '2026-12-31' }
  const trains = new Map([
    ['G1', { train: 'G1', stops: stops.slice(0, 2) }],
    ['G1A', { train: 'G1A', schedule, stops }],
  ])
  const cards = ['{G1}', '{G1,乙,丙}', '{G1,丙,乙}', '{乙}', '{G2}'].map(travelCard)
  const rows = travelSummaries({ trains }, cards, Date.parse('2026-06-01'))
  assert.equal(rows[0].to, '丙')
  assert.deepEqual(rows[1], { from: '乙', to: '丙', stationCount: 2, minutes: 125, mileage: 150 })
  assert.deepEqual(rows.slice(2), [null, { total: 1 }, null])
})
