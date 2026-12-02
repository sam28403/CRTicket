import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import express from 'express'
import { trainQueryRange } from '../../src/utils/trainQueryDate.js'
import { trainPdfRows } from '../../src/utils/trainInfoPdf.js'
import { internationalTrainTimeZones, trainStopsInTimeZone } from '../../src/utils/trainTimeZoneDisplay.js'
import { createLltTrainsRouter } from './lltTrains.js'
import { createTrainInfoRouter } from './trainInfo.js'
import { internationalTrainDetail } from './internationalTrain.js'
import { createStationRouter } from './station.js'

test('国际联运保留沿途换号、跨日和双向里程', () => {
  const date = '2000-01-01'
  const v3 = internationalTrainDetail('V3', date)
  const border = v3.stops.find(stop => stop.station === '二连')
  assert.deepEqual([border.train, border.arrivalDay, border.departureDay, border.stay], ['003', 0, 1, 281])
  assert.equal(border.stationBoardAvailable, true)
  assert.equal(v3.stops.at(-1).stationBoardAvailable, false)
  assert.equal(v3.stops.at(-1).arrivalDay, 2)
  assert.equal(v3.stops.at(-1).mileage, 2668)
  assert.ok(v3.stops.every(stop => stop.station !== '吉达'))
  assert.equal(v3.stops.find(stop => stop.station === '斯柳江卡').mileage, 2542)
  assert.equal(trainPdfRows(v3).find(row => row[1] === '二连')[3], '00:59')
  assert.equal(trainPdfRows(v3).find(row => row[1] === '斯柳江卡')[5], '2542 km')

  const v4 = internationalTrainDetail('V4', date)
  assert.equal(v4.stops.find(stop => stop.station === '斯柳江卡').mileage, 126)
  assert.equal(trainPdfRows(v4).find(row => row[1] === '斯柳江卡')[5], '126 km')
  assert.equal(v4.stops.find(stop => stop.station === '二连').train, 'V4')
  assert.equal(v4.stops.find(stop => stop.station === '苏赫巴托').train, '004')
  assert.equal(v4.stops.find(stop => stop.station === '吉达').mileage, 669)
  assert.equal(v4.stops.find(stop => stop.station === '张家口').arrival, '11:01')
  assert.equal(v4.stops.at(-1).arrivalDay, 2)
  assert.equal(internationalTrainDetail('V23', date).stops.at(-1).arrival, '14:35')
  assert.equal(internationalTrainDetail('V24', date).stops.at(-1).mileage, 1554)
  for (const train of ['V3', 'V4', 'V23', 'V24']) {
    const detail = internationalTrainDetail(train, date)
    assert.ok(detail.stops.every(stop => !stop.train.includes('/')))
    assert.equal(detail.schedule, undefined)
    assert.equal(detail.timeZone, undefined)
    assert.equal(detail.defaultTimeZone, undefined)
    for (const [, , arrival, departure] of trainPdfRows(detail)) {
      assert.match(arrival, /^(?:\d{2}:\d{2}|----)$/)
      assert.match(departure, /^(?:\d{2}:\d{2}|----)$/)
    }
  }
})

test('在线与离线详情默认取国内段，联运不参与列表和日期过滤', async () => {
  const date = trainQueryRange().today
  const services = [
    ['V3', 'V3/4', '北京', '二连', '伊尔库茨克'],
    ['V4', 'V4', '二连', '北京', '北京'],
    ['V23', 'V23/4', '北京', '二连', '乌兰巴托'],
    ['V24', 'V24', '二连', '北京', '北京'],
    ['V27', 'V27/8', '北京', '丹东', '平壤'],
    ['V28', 'V28', '丹东', '北京', '北京'],
    ['V3701', 'V3701/2', '南宁', '凭祥', '嘉林'],
    ['V3702', 'V3702', '凭祥', '南宁', '南宁'],
  ]
  const database = {
    version: '20261205',
    trains: new Map(services.map(([train, , from, to]) => [train, {
      train,
      schedule: { startDate: date, endDate: date },
      stops: [
        { station: from, departure: '07:27', mileage: 0, departureDay: 0 },
        { station: to, arrival: '20:18', mileage: 835, arrivalDay: 0 },
      ],
    }])),
  }
  const nextDate = new Date(Date.parse(date) + 86400000).toISOString().slice(0, 10)
  const domesticVariants = [
    ['V3888/V3889', date, '呼和浩特', '二连'],
    ['V3887/V3890', date, '二连', '呼和浩特'],
    ['V3888/V3889B', nextDate, '呼和浩特', '二连'],
    ['V3887/V3890B', nextDate, '二连', '呼和浩特'],
  ]
  for (const [train, runningDate, from, to] of domesticVariants) {
    database.trains.set(train, {
      train,
      schedule: { startDate: runningDate, endDate: runningDate },
      stops: [
        { station: from, departure: '12:00', mileage: 0 },
        { station: to, arrival: '20:00', mileage: 472, arrivalDay: 0 },
      ],
    })
  }
  const loadDatabase = async () => database
  const upstream = async () => Response.json({ data: [] })
  const app = express()
  app.use('/offline', createLltTrainsRouter(loadDatabase, async () => ({ trains: new Map() })))
  app.use('/online', createTrainInfoRouter(upstream, loadDatabase))
  let boardQueries = 0
  app.use('/station', createStationRouter({
    loadDatabase,
    queryOnline: async () => {
      boardQueries++
      return [{ train: 'G1' }]
    },
  }))
  const server = app.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const base = `http://127.0.0.1:${server.address().port}`
  const get = async (path, params) => {
    const response = await fetch(`${base}${path}?${new URLSearchParams(params)}`)
    assert.equal(response.status, 200)
    return response.json()
  }
  try {
    for (const [train, query, from, to, internationalTo] of services) {
      for (const path of ['/offline/detail', '/online']) {
        const result = await get(path, { train: query, date })
        assert.deepEqual([result.train, result.from, result.to], [train, from, to])
        assert.equal(result.alternatives.length, 1)
        assert.equal(result.alternatives[0].to, internationalTo)
        assert.equal(result.alternatives[0].dataset, 'international')
      }
    }
    const list = await get('/offline', { date })
    assert.deepEqual(list.trains.map(row => row.train), [
      ...services.map(([train]) => train), 'V3887/V3890', 'V3888/V3889',
    ])
    const offDay = await get('/offline/detail', { train: 'V24', date: '2000-01-01' })
    assert.equal(offDay.dataset, 'international')
    assert.equal(offDay.from, '乌兰巴托')

    for (const [path, train, selectedDate, domestic, ends] of [
      ['/offline/detail', 'V3888/9/90/87', date, 'V3888/V3889', ['呼和浩特', '乌兰巴托']],
      ['/offline/detail', 'V3889', nextDate, 'V3888/V3889B', ['呼和浩特', '乌兰巴托']],
      ['/offline/detail', 'V3887/V3890B', nextDate, 'V3887/V3890B', ['乌兰巴托', '呼和浩特']],
      ['/online', 'V3890/87', date, 'V3887/V3890', ['乌兰巴托', '呼和浩特']],
      ['/online', 'V3887', nextDate, 'V3887/V3890B', ['乌兰巴托', '呼和浩特']],
    ]) {
      const result = await get(path, { train, date: selectedDate })
      assert.equal(result.train, domestic)
      assert.deepEqual([result.alternatives[0].from, result.alternatives[0].to], ends)
    }
    const overview = await get('/offline/detail', { train: 'V3890', date: '2000-01-01' })
    assert.equal(overview.from, '乌兰巴托')
    assert.equal(overview.dataset, 'international')

    const internationalCodes = [...services.map(([train]) => train), 'V3888', 'V3890']
    const foreignStops = new Set(internationalCodes.flatMap(train =>
      internationalTrainDetail(train, date).stops
        .filter(stop => !stop.stationBoardAvailable)
        .map(stop => stop.station)))
    for (const station of foreignStops) {
      const response = await fetch(`${base}/station?${new URLSearchParams({ station })}`)
      assert.equal(response.status, 404, station)
    }
    assert.equal(boardQueries, 0)
    assert.equal((await get('/station', { station: '二连' })).station, '二连')
    assert.equal(boardQueries, 1)
  } finally {
    await new Promise(resolve => server.close(resolve))
  }
})

test('呼和浩特中蒙联运保留逐段车号、跨日和里程，不切换时区', () => {
  const outbound = internationalTrainDetail('V3888', '2000-01-01')
  const inbound = internationalTrainDetail('V3890', '2000-01-01')
  for (const detail of [outbound, inbound]) {
    assert.equal(detail.stops.at(-1).mileage, 1191)
    assert.equal(detail.timeZone, undefined)
    assert.equal(detail.foreignTimeZone, undefined)
    assert.equal(detail.schedule, undefined)
  }
  const outboundChange = outbound.stops.find(stop => stop.station === '扎门乌德')
  assert.deepEqual([outboundChange.train, outboundChange.arrivalDay, outboundChange.departure], ['033', 1, '21:35'])
  assert.equal(outbound.stops.find(stop => stop.station === '阿木嘎朗').mileage, 1181)
  assert.equal(outbound.stops.at(-1).arrivalDay, 2)
  assert.equal(trainPdfRows(outbound).at(-1)[2], '10:05')
  assert.equal(inbound.stops.find(stop => stop.station === '扎门乌德').train, '684')
  assert.equal(inbound.stops.find(stop => stop.station === '集宁南').train, 'V3887')
  assert.equal(inbound.stops.at(-1).arrivalDay, 1)
  assert.ok(!inbound.stops.some(stop => stop.station === '阿木嘎朗'))
})

test('中朝联运按停站时区转换，跨境不误判为跨日，PDF 只显示时刻', () => {
  const date = '2026-12-02'
  const outbound = internationalTrainDetail('V27', date)
  const inbound = internationalTrainDetail('V28', date)
  const outboundBeijing = trainStopsInTimeZone(outbound.stops, 'beijing', outbound.timeZone)
  const inboundPyongyang = trainStopsInTimeZone(inbound.stops, 'pyongyang', inbound.timeZone)
  const checkStation = (stops, station, expected) => {
    const { arrival, departure, arrivalDay, train } = stops.find(stop => stop.station === station)
    assert.deepEqual([arrival, departure, arrivalDay, train], expected)
  }
  checkStation(outbound.stops, '丹东', ['07:35', '10:00', 1, '95'])
  checkStation(outboundBeijing, '新义州青年', ['10:10', '12:06', 1, '52'])
  checkStation(inbound.stops, '新义州青年', ['15:44', '17:13', 0, '85'])
  checkStation(inbound.stops, '丹东', ['16:23', '18:18', 0, 'V28'])
  checkStation(inboundPyongyang, '丹东', ['17:23', '19:18', 0, 'V28'])
  checkStation(inboundPyongyang, '广阳', ['08:39', '08:42', 1, 'V28'])
  assert.equal(outbound.stops.at(-1).mileage, 1331)
  assert.equal(inbound.stops.at(-1).mileage, 1361)
  const pdf = trainPdfRows({ ...outbound, stops: outboundBeijing, timeZoneLabel: '北京时间' })
  assert.deepEqual(pdf.at(-1).slice(2), ['17:07', '17:07', '----', '1331 km'])

  const lateStop = [{ departure: '23:30', departureDay: 0, utcOffsetMinutes: 480 }]
  assert.equal(trainStopsInTimeZone(lateStop, 'pyongyang', 'local')[0].departure, '00:30')
  assert.equal(trainStopsInTimeZone(lateStop, 'pyongyang', 'local')[0].departureDay, 1)
})

test('中越联运在同登换号并正确换算跨午夜的到发时刻', () => {
  const outbound = internationalTrainDetail('V3701', '2026-12-02')
  const inbound = internationalTrainDetail('V3702', '2026-12-02')
  assert.deepEqual(internationalTrainTimeZones(outbound.foreignTimeZone).map(option => option.value), [
    'local', 'beijing', 'hanoi',
  ])
  const border = outbound.stops.find(stop => stop.station === '同登')
  assert.deepEqual([border.train, border.arrival, border.arrivalDay, border.departureDay, border.stay], [
    'MR2', '23:22', 0, 1, 153,
  ])
  const beijing = trainStopsInTimeZone(outbound.stops, 'beijing', outbound.timeZone)
  const beijingBorder = beijing.find(stop => stop.station === '同登')
  assert.deepEqual([beijingBorder.arrival, beijingBorder.arrivalDay, beijingBorder.departure], ['00:22', 1, '02:55'])
  const hanoi = trainStopsInTimeZone(inbound.stops, 'hanoi', inbound.timeZone)
  assert.equal(hanoi.find(stop => stop.station === '同登').train, 'V3702')
  assert.equal(hanoi.find(stop => stop.station === '凭祥').arrival, '03:31')
  assert.equal(hanoi.at(-1).arrival, '09:06')
  assert.equal(inbound.stops.at(-1).mileage, 396)
  const pdf = trainPdfRows({ ...outbound, stops: beijing, timeZoneLabel: '北京时间' })
  assert.deepEqual(pdf.at(-1).slice(2), ['06:30', '06:30', '----', '396 km'])
})
