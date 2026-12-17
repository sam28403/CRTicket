import express from 'express'
import { rateLimit } from '../security.js'
import { loadLltDatabase } from './lltskb.js'
import { runsOnDate } from './lltTrains.js'
import { listLltStation } from './stationLlt.js'
import { clockMinutes } from './trainClock.js'
import { stationClock } from '../../src/utils/stationTimeZone.js'
import { normalizeStationName, stationQueryName } from '../../src/utils/stationName.js'
import { displayTrainCode } from '../../src/utils/trainDisplay.js'
import { splitTrainRecord } from '../../src/utils/trainQueryRecord.js'
import { travelCard } from '../../src/utils/travelCard.js'

function section(stops, card) {
  const from = normalizeStationName(card.from)
  const to = normalizeStationName(card.to)
  const start = from ? stops.findIndex(stop => normalizeStationName(stop.station) === from) : 0
  const end = to ? stops.findIndex((stop, index) =>
    index > start && normalizeStationName(stop.station) === to) : stops.length - 1
  if (start < 0 || end <= start) return
  const first = stops[start]
  const last = stops[end]
  const minutes = first.departure && last.arrival
    ? ((last.arrivalDay || 0) - (first.departureDay || 0)) * 1440
      + clockMinutes(last.arrival) - clockMinutes(first.departure)
    : null
  return {
    from: card.from || first.station,
    to: card.to || last.station,
    stationCount: end - start + 1,
    minutes: minutes > 0 ? minutes : null,
    mileage: !from ? last.mileage
      : Number.isFinite(first.mileage) && Number.isFinite(last.mileage)
        ? last.mileage - first.mileage : null,
  }
}

export function travelSummaries(database, cards, now = Date.now()) {
  const { date } = stationClock(now)
  const candidates = new Map(cards.filter(card => card.train).map(card => [card.train, []]))
  if (candidates.size) {
    for (const item of database.trains.values()) {
      const codes = new Set([item.train, ...splitTrainRecord(item.train).map(displayTrainCode)])
      for (const code of codes) candidates.get(code)?.push(item)
    }
    for (const [code, matches] of candidates) {
      const rank = item => (runsOnDate(item.schedule, date) ? 0 : 2) + Number(item.train !== code)
      matches.sort((a, b) => rank(a) - rank(b))
    }
  }
  return cards.map(card => {
    if (card.station) {
      const station = stationQueryName(card.station)
      if (!station) return null
      const rows = listLltStation(database, station, stationClock(now, station).date)
      return rows.length ? { total: rows.length } : null
    }
    for (const item of candidates.get(card.train)) {
      const result = section(item.stops, card)
      if (result) return result
    }
    return null
  })
}

const router = express.Router()
router.post('/', rateLimit(30, 60000), async (req, res) => {
  const markers = req.body?.markers
  if (!Array.isArray(markers) || !markers.length || markers.length > 128) return res.sendStatus(400)
  const cards = markers.map(travelCard)
  if (cards.some(card => !card || card.minutes)) return res.sendStatus(400)
  try {
    res.json(travelSummaries(await loadLltDatabase(), cards))
  } catch {
    res.sendStatus(503)
  }
})
export default router
