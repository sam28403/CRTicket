import timetable from '../db/timetables/international-trains.json' with { type: 'json' }
import { timeZoneOffsets } from '../../src/utils/stationTimeZone.js'
import { clockMinutes } from './trainClock.js'

const v3Source = 'https://zh.wikipedia.org/wiki/V3/4次列车#现行时刻表（2026年起）'
const v23Source = 'https://zh.wikipedia.org/wiki/V23/24次列车#现行时刻'
const v27Source = 'https://zh.wikipedia.org/wiki/V27/28次列车#时刻表'
const v3701Source = 'https://zh.wikipedia.org/wiki/V3701/3702次列车#时刻表'
const v3888Source = 'https://zh.wikipedia.org/wiki/V3888/3889、V3890/3887次列车#现时时刻'
const timetableSources = {
  V3: v3Source,
  V4: v3Source,
  V23: v23Source,
  V24: v23Source,
  V27: v27Source,
  V28: v27Source,
  V3701: v3701Source,
  V3702: v3701Source,
  V3888: v3888Source,
  V3890: v3888Source,
}
const routeAliases = new Map(Object.entries(timetable.routes).flatMap(([code, route]) =>
  [...(route.queryAliases ?? []), ...(route.domesticRecords ?? [])].map(alias => [alias, code]),
))
const domesticStations = new Set(timetable.domesticStations)
const foreignStations = new Set(
  Object.values(timetable.routes)
    .flatMap(route => route.stops.map(([station]) => station))
    .filter(station => !domesticStations.has(station)),
)

export function isInternationalForeignStation(station) {
  return foreignStations.has(station)
}

export function internationalQueryCode(train) {
  if (routeAliases.has(train)) return routeAliases.get(train)
  if (
    typeof train !== 'string'
    || !/^V(?:3\/V?4|23\/(?:V?24|4)|27\/(?:V?28|8)|3701\/(?:V?3702|2))$/.test(train)
  ) return train
  return train.split('/')[0]
}

export function internationalDomesticRecords(train) {
  return timetable.routes[train]?.domesticRecords ?? []
}

export function internationalTrainDetail(code, date) {
  if (!Object.hasOwn(timetable.routes, code)) return null

  const route = timetable.routes[code]
  const from = route.stops[0][0]
  const to = route.stops.at(-1)[0]
  const originMileage = timetable.mileageFromBeijing[from]
  const { foreignTimeZone } = route
  let day = 0
  let previousTime = null
  const stops = route.stops.map(([station, train, arrival, departure, routeMileage], index) => {
    const stationBoardAvailable = domesticStations.has(station)
    const utcOffsetMinutes = stationBoardAvailable || !foreignTimeZone
      ? timeZoneOffsets.beijing
      : timeZoneOffsets[foreignTimeZone]
    const firstTime = clockMinutes(arrival ?? departure) - utcOffsetMinutes
    if (previousTime !== null && firstTime < previousTime) day++
    const arrivalDay = day
    if (arrival && departure && departure < arrival) day++
    previousTime = clockMinutes(departure ?? arrival) - utcOffsetMinutes
    const mileage = timetable.mileageFromBeijing[station]
    return {
      no: String(index + 1).padStart(2, '0'),
      train: train.split('/').at(-1),
      station,
      stationBoardAvailable,
      ...(foreignTimeZone ? { utcOffsetMinutes } : {}),
      arrival,
      departure,
      arrivalDay,
      departureDay: day,
      stay: arrival && departure
        ? clockMinutes(departure) - clockMinutes(arrival) + (day - arrivalDay) * 1440
        : null,
      mileage: routeMileage ?? (mileage == null ? null : Math.abs(mileage - originMileage)),
    }
  })
  return {
    train: route.train,
    date,
    dataset: 'international',
    ...(foreignTimeZone ? { timeZone: 'local', foreignTimeZone } : {}),
    source: '国际联运时刻表',
    sourceUrl: timetableSources[code],
    from,
    to,
    stops,
    warnings: [],
  }
}
