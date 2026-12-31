import test from 'node:test'
import assert from 'node:assert/strict'
import express from 'express'
import lcrRules from '../db/timetables/lcr-offline-rules.json' with { type: 'json' }
import { loadLcrOfflineDatabase } from '../db/timetables/lcrOffline.js'
import {
  createLltTrainsRouter,
  findLltTrainCandidates,
  listLltTrains,
  runsOnDate,
  validListDate,
} from './lltTrains.js'

test('老中铁路离线快照的开行日期与生成规则一致', async () => {
  const { trains } = await loadLcrOfflineDatabase()
  const records = [...trains.values()]
  assert.deepEqual(
    [...new Set(records.map(row => row.train))].sort(),
    Object.keys(lcrRules.trains).sort(),
  )
  for (const { train, schedule } of records) {
    const { startDate = lcrRules.startDate, endDate = lcrRules.endDate } = lcrRules.trains[train]
    assert.equal(schedule.startDate, startDate, train)
    assert.equal(schedule.endDate, endDate, train)
  }
})

const daily = { startDate: '2026-09-24', endDate: '2026-10-10', rule: null }
const stops = [
  { station: '始发站', departure: '20:00', arrivalDay: 0, mileage: 0 },
  { station: '终到站', arrival: '01:05', arrivalDay: 2, mileage: 1318 },
]

test('日期不限查询窗口，校验闰日并按生效区间与循环掩码筛选', () => {
  assert.ok(validListDate('2000-02-29'))
  assert.ok(validListDate('2099-12-31'))
  for (const date of ['2026-02-29', '2026-13-01', '2026-1-01', ['2026-10-08']]) assert.equal(validListDate(date), false)
  assert.equal(runsOnDate(daily, '2026-09-23'), false)
  assert.equal(runsOnDate(daily, '2026-09-24'), true)
  assert.equal(runsOnDate(daily, '2026-10-10'), true)
  assert.equal(runsOnDate(daily, '2026-10-11'), false)
  assert.equal(runsOnDate(null, '2026-10-08'), false)
  const alternate = { ...daily, rule: { period: 2, mask: 1 } }
  assert.equal(runsOnDate(alternate, '2026-09-24'), true)
  assert.equal(runsOnDate(alternate, '2026-09-25'), false)
  assert.equal(runsOnDate(alternate, '2026-09-26'), true)
  // 第 31 位不能受到有符号位运算的影响。
  assert.equal(runsOnDate({
    startDate: '2026-09-01',
    endDate: '2026-10-31',
    rule: { period: 31, mask: 2 ** 30 },
  }, '2026-10-01'), true)
})

test('优先按 X、G、T、K、D、C、S、Z、N、V、Y 分组，其余车次按数字排序，保留多车次和后缀', () => {
  const codes = [
    '1461', 'K10', 'T1', 'Z1', 'S1', 'C1', 'D1', 'G10', 'G2', 'L1',
    'G2B', 'G3/G4', 'Y10', 'Y2', 'N10', 'N2B', 'N2', 'N3/N4',
    'V10', 'V2', 'V3B', 'V4/V5', '1462B', '50001', 'X1',
  ]
  const trains = new Map(codes.map(train => [train, { train, schedule: daily, stops }]))
  trains.set('G99', { train: 'G99', schedule: { ...daily, endDate: '2026-10-07' }, stops })
  trains.set('G100', {
    train: 'G100',
    schedule: daily,
    stops: [
      { ...stops[0], departure: '00:03', departureDay: 1 },
      { ...stops[1], arrivalDay: 1, mileage: null },
    ],
  })
  const result = listLltTrains({ version: '20261010', trains }, '2026-10-08')
  assert.deepEqual(result.trains.map(row => row.train), [
    'X1', 'G2', 'G2B', 'G3/G4', 'G10', 'G100',
    'T1', 'K10', 'D1', 'C1',
    'S1', 'Z1', 'N2', 'N2B', 'N3/N4', 'N10',
    'V2', 'V3B', 'V4/V5', 'V10', 'Y2', 'Y10',
    'L1', '1461', '1462B', '50001',
  ])
  assert.equal(result.total, 26)
  assert.deepEqual(result.trains.find(row => row.train === 'G2'), { train: 'G2', from: '始发站', to: '终到站', duration: '29:05', stationCount: 2, mileage: 1318 })
  const g100 = result.trains.find(row => row.train === 'G100')
  assert.equal(g100.duration, '01:02')
  assert.equal(g100.mileage, null)
})

test('变更上下行车次可按任一完整车次号查询，并遵守日期及精确记录优先', () => {
  const item = { train: 'G100/G97', schedule: daily, stops }
  const database = { trains: new Map([[item.train, item]]) }
  for (const train of ['G100', 'G97', 'G100/G97']) {
    assert.deepEqual(findLltTrainCandidates(database, train, '2026-10-08'), [item])
  }
  for (const train of ['G9', 'G970', 'G97B', 'G97/G100']) {
    assert.deepEqual(findLltTrainCandidates(database, train, '2026-10-08'), [])
  }
  assert.deepEqual(findLltTrainCandidates(database, 'G97', '2026-10-11'), [])
  const exact = { train: 'G97', schedule: daily, stops }
  database.trains.set(exact.train, exact)
  assert.deepEqual(findLltTrainCandidates(database, 'G97', '2026-10-08'), [exact])
  exact.schedule = { ...daily, endDate: '2026-10-07' }
  assert.deepEqual(findLltTrainCandidates(database, 'G97', '2026-10-08'), [item])
})

test('N、V 字头车次支持双车次查询，省略前缀时沿用首段类别', () => {
  for (const prefix of ['N', 'V']) {
    const item = { train: `${prefix}100/97`, schedule: daily, stops }
    const database = { trains: new Map([[item.train, item]]) }
    for (const train of [`${prefix}100`, `${prefix}97`, item.train]) {
      assert.deepEqual(findLltTrainCandidates(database, train, '2026-10-08'), [item])
    }
    assert.deepEqual(findLltTrainCandidates(database, `${prefix}97`, '2026-10-11'), [])
  }
})

test('普通车次号可匹配带后缀的沿途车次，完整方案号仍精确匹配', () => {
  const abbreviated = { train: 'G100/97', schedule: daily, stops }
  const variant = { train: 'G100B/97B', schedule: daily, stops }
  const database = { trains: new Map([
    [abbreviated.train, abbreviated], [variant.train, variant],
  ]) }
  assert.deepEqual(findLltTrainCandidates(database, 'G97', '2026-10-08'), [abbreviated, variant])
  assert.deepEqual(findLltTrainCandidates(database, variant.train, '2026-10-08'), [variant])
  for (const train of ['G9', 'G97B', 'G100/97B']) {
    assert.deepEqual(findLltTrainCandidates(database, train, '2026-10-08'), [])
  }
})

test('列表 HTTP 接口验证输入、返回摘要并报告数据源故障', async () => {
  const database = { version: '20261010', trains: new Map([['G1', { train: 'G1', schedule: daily, stops }]]) }
  const app = express()
  const refreshes = []
  app.use('/api/llt-trains', createLltTrainsRouter(async options => {
    refreshes.push(options?.refresh)
    return database
  }))
  app.use('/variants', createLltTrainsRouter(async () => ({ version: '20261010', trains: new Map([
    ['G1/G2B', { train: 'G1/G2B', schedule: { startDate: '2000-01-01', endDate: '2099-12-31', rule: null }, stops }],
    ['G1/G2', { train: 'G1/G2', schedule: daily, stops: [{ ...stops[0], station: '其他方案' }, stops[1]] }],
  ]) })))
  app.use('/failure', createLltTrainsRouter(async () => { throw new Error('offline') }))
  app.use('/aliases', createLltTrainsRouter(async () => ({
    version: '20261010',
    trains: new Map([
      ['G100/G97', { train: 'G100/G97', schedule: daily, stops }],
      ['G102/G97', {
        train: 'G102/G97',
        schedule: { ...daily, startDate: '2026-10-09' },
        stops,
      }],
    ]),
  })))
  const server = app.listen(0, '127.0.0.1')
  await new Promise(resolve => server.once('listening', resolve))
  try {
    const base = `http://127.0.0.1:${server.address().port}`
    assert.equal((await fetch(`${base}/api/llt-trains?date=2026-02-29`)).status, 400)
    for (let i = 0; i < 2; i++) {
      const response = await fetch(`${base}/api/llt-trains?date=2026-10-08`)
      assert.equal(response.status, 200)
      const body = await response.json()
      assert.equal(body.total, 1)
      assert.equal(body.trains[0].train, 'G1')
      assert.equal(body.trains[0].stationCount, stops.length)
      assert.equal(body.trains[0].stops, undefined)
    }
    assert.equal((await fetch(`${base}/api/llt-trains?date=1900-01-01&refresh=1`)).status, 200)
    assert.deepEqual(refreshes, [false, false, true])
    assert.equal((await fetch(`${base}/failure?date=2026-10-08`)).status, 502)
    const detail = await fetch(`${base}/variants/detail?train=G1%2FG2B&date=2000-02-29`)
    assert.equal(detail.status, 200)
    const body = await detail.json()
    assert.equal(body.train, 'G1/G2B')
    assert.equal(body.date, '2000-02-29')
    assert.equal(body.from, '始发站')
    assert.equal(body.to, '终到站')
    assert.equal(body.mileageVersion, '20261010')
    assert.deepEqual(body.stops, stops)
    const stopped = await fetch(`${base}/api/llt-trains/detail?train=G1&date=2026-10-11`)
    assert.deepEqual((await stopped.json()).stops, [])
    const missing = await fetch(`${base}/variants/detail?train=G1B&date=2026-10-08`)
    assert.deepEqual((await missing.json()).stops, [])
    assert.equal((await fetch(`${base}/variants/detail?train=G1%2FG2B&date=2000-02-30`)).status, 400)
    assert.equal((await fetch(`${base}/variants/detail?train=G1&train=G2&date=2026-10-08`)).status, 400)
    assert.equal((await fetch(`${base}/failure/detail?train=G1&date=2026-10-08`)).status, 502)
    for (const train of ['G100', 'G97']) {
      const response = await fetch(`${base}/aliases/detail?train=${train}&date=2026-10-08`)
      assert.equal(response.status, 200)
      const body = await response.json()
      assert.equal(body.train, 'G100/G97')
      assert.deepEqual(body.stops, stops)
    }
    const multiple = await fetch(`${base}/aliases/detail?train=G97&date=2026-10-09`)
    assert.equal(multiple.status, 200)
    const matches = await multiple.json()
    assert.deepEqual([matches.train, ...matches.alternatives.map(item => item.train)], ['G100/G97', 'G102/G97'])
    const exactRecord = await fetch(`${base}/aliases/detail?train=G100%2FG97&date=2026-10-09`)
    assert.equal(exactRecord.status, 200)
    assert.deepEqual((await exactRecord.json()).stops, stops)
  } finally {
    await new Promise(resolve => server.close(resolve))
  }
})

test('按始发日找到接替旧记录的 G3B，车次列表与手动查询返回相同时刻', async () => {
  const direct = [
    { station: '北京南', departure: '09:20', departureDay: 0, mileage: 0 },
    { station: '上海虹桥', arrival: '13:28', arrivalDay: 0, mileage: 1318 },
  ]
  const database = { version: '20261212', trains: new Map([
    ['G3', {
      train: 'G3', stops,
      schedule: { startDate: '2026-01-26', endDate: '2026-12-27', rule: null },
    }],
    ['G3B', {
      train: 'G3B', stops: direct,
      schedule: { startDate: '2026-12-28', endDate: '2080-12-31', rule: null },
    }],
  ]) }
  assert.equal(findLltTrainCandidates(database, 'G3', '2026-12-27')[0].train, 'G3')
  assert.deepEqual(findLltTrainCandidates(database, 'G3B', '2026-12-27'), [])

  const app = express()
  app.use(createLltTrainsRouter(async () => database, async () => ({ trains: new Map() })))
  const server = app.listen(0, '127.0.0.1')
  await new Promise(resolve => server.once('listening', resolve))
  try {
    const base = `http://127.0.0.1:${server.address().port}`
    const date = '2026-12-31'
    const list = await (await fetch(`${base}/?date=${date}`)).json()
    assert.deepEqual(list.trains.map(row => row.train), ['G3B'])
    const readDetail = async train => {
      const response = await fetch(`${base}/detail?date=${date}&train=${train}`)
      assert.equal(response.status, 200)
      return response.json()
    }
    const manual = await readDetail('G3')
    assert.equal(manual.train, 'G3B')
    assert.deepEqual(manual.stops, direct)
    assert.deepEqual(manual, await readDetail(list.trains[0].train))
  } finally {
    await new Promise(resolve => server.close(resolve))
  }
})

test('离线列表保留同号记录，LCR 详情可独立查询且保留 GMT+8 与里程', async () => {
  const train = 'C85'
  const lcrStops = [
    { station: '琅勃拉邦', departure: '19:35', departureDay: 0, mileage: 0 },
    { station: '万象', arrival: '21:28', arrivalDay: 0, mileage: 239 },
  ]
  const database = { version: '20261010', trains: new Map([[train, { train, schedule: daily, stops }]]) }
  const lcr = { version: '20261010', trains: new Map([[train, { train, schedule: daily, stops: lcrStops }]]) }
  let unavailable = false
  let reads = 0
  const app = express()
  app.use(createLltTrainsRouter(async () => {
    reads++
    if (unavailable) throw new Error('路路通暂不可用')
    return database
  }, async () => lcr))
  const server = app.listen(0, '127.0.0.1')
  await new Promise(resolve => server.once('listening', resolve))
  try {
    const base = `http://127.0.0.1:${server.address().port}`
    const date = '2026-10-08'
    const detail = `${base}/detail?date=${date}&train=${train}`
    const list = await (await fetch(`${base}/?date=${date}`)).json()
    assert.deepEqual(list.trains.map(row => [row.train, row.dataset]), [[train, undefined], [train, 'lcr']])
    const combined = await (await fetch(detail)).json()
    assert.equal(combined.source, '路路通')
    assert.equal(combined.alternatives[0].defaultTimeZone, 'vientiane')
    assert.equal(combined.alternatives[0].timeZone, 'beijing')
    assert.deepEqual(combined.alternatives[0].stops, lcrStops)

    unavailable = true
    const readsBefore = reads
    assert.deepEqual((await (await fetch(`${detail}&dataset=lcr`)).json()).stops, lcrStops)
    assert.equal(reads, readsBefore)
    assert.deepEqual((await (await fetch(detail)).json()).stops, lcrStops)
    const degraded = await (await fetch(`${base}/?date=${date}`)).json()
    assert.equal(degraded.total, 1)
    assert.match(degraded.warnings[0], /路路通/)
  } finally {
    await new Promise(resolve => server.close(resolve))
  }
})
