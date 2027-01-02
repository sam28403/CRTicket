import test from 'node:test'
import assert from 'node:assert/strict'
import { setTimeout as delay } from 'node:timers/promises'
import { buffer } from 'node:stream/consumers'
import yazl from 'yazl'
import { createLltLoader, parseLltArchive, parseLltFiles, readLltNumber, readLltDate } from './lltskb.js'
import { findLltTrainCandidates, listLltTrains } from './lltTrains.js'
import { listLltStation } from './stationLlt.js'
import { stationBoardRows } from '../../src/utils/stationBoard.js'
import { stationTrainLocation } from '../../src/utils/stationNavigation.js'

function dictionary(names) {
  const count = Buffer.alloc(2)
  count.writeUInt16BE(names.length)
  return Buffer.concat([count, ...names.map(name => {
    const content = Buffer.from(name)
    const length = Buffer.alloc(2)
    length.writeUInt16BE(content.length)
    return Buffer.concat([length, content])
  })])
}

function fixture() {
  const files = Object.fromEntries(Array.from({ length: 20 }, (_, index) => [`T${index}.dat`, Buffer.alloc(0)]))
  files['t.i'] = dictionary(['G1'])
  files['s.i'] = dictionary(Array.from({ length: 257 }, (_, index) => `车站${index}`))
  files['ver.txt'] = Buffer.from('20261004')
  const record = Buffer.alloc(17 + 3 * 7)
  record.writeUInt16BE(3, 15)
  // 23:58 到达、停 5 分钟，下一站为次日；索引 256 与里程 1318 均跨字节。
  record.set([0, 0, 20, 0, 0, 0, 0], 17)
  record.set([0, 1, 23, 58, 5, 4, 3], 24)
  record.set([1, 1, 1, 0, 0, 5, 43], 31)
  files['T0.dat'] = record
  return files
}

async function zipFiles(files) {
  const archive = new yazl.ZipFile()
  for (const [name, content] of Object.entries(files)) archive.addBuffer(content, name)
  archive.end()
  return buffer(archive.outputStream)
}

const archivedFixture = await zipFiles(fixture())

test('按 255 进制解析车次索引、站点索引和累计里程', async () => {
  assert.equal(readLltNumber(Buffer.from([0x21, 0xa1]), 0), 8576)
  const data = await parseLltArchive(archivedFixture)
  assert.equal(data.version, '20261004')
  const stops = data.trains.get('G1').stops
  assert.equal(stops[2].station, '车站256')
  assert.deepEqual(stops.map(stop => stop.mileage), [0, 1023, 1318])
  assert.equal(stops[1].departure, '00:03')
  assert.deepEqual(stops.map(stop => stop.arrivalDay), [0, 0, 1])
})

test('归档中的分段车次用于逐站时刻、跨日大屏和完整记录跳转', async () => {
  const files = fixture()
  files['t.i'] = dictionary(['G100/97B'])
  files['xw.dat'] = Buffer.from([
    0, 1, 0, 0, 0, 48, 2,
    0, 0, 0, 4, 3, 1,
  ])
  const database = await parseLltArchive(await zipFiles(files))
  const item = database.trains.get('G100/97B')
  assert.deepEqual(item.stops.map(stop => stop.train), ['G100', 'G97B', 'G97B'])
  assert.equal(item.stops[1].arrivalTrain, 'G100')
  assert.equal(item.stops[1].departureTrain, 'G97B')
  item.schedule = { startDate: '2026-10-04', endDate: '2026-10-04' }

  const arrivals = listLltStation(database, '车站1', '2026-10-04')
  assert.equal(stationBoardRows(arrivals, 'arrival')[0].train, 'G100')
  assert.equal(stationBoardRows(arrivals, 'all')[0].train, 'G100')
  const departures = listLltStation(database, '车站1', '2026-10-05')
  const [departure] = stationBoardRows(departures, 'departure')
  assert.equal(departure.train, 'G97B')
  assert.deepEqual(stationTrainLocation(departure, '路路通', '2026-10-05').query, {
    train: 'G97', record: 'G100/97B', date: '2026-10-04', source: 'llt',
  })
})

test('缺失、截断、越界或里程异常的分段保留完整车次', () => {
  const files = fixture()
  files['t.i'] = dictionary(['G100/G97'])
  const valid = Buffer.from([0, 1, 0, 0, 0, 48, 2, 0, 0, 0, 4, 3, 1])
  const invalidIndex = Buffer.from(valid)
  invalidIndex[12] = 2
  const invalidMileage = Buffer.from(valid)
  invalidMileage.set([0, 0], 10)

  for (const segments of [undefined, valid.subarray(0, -1), invalidIndex, invalidMileage]) {
    const { trains } = parseLltFiles({ ...files, 'xw.dat': segments })
    assert.ok(trains.get('G100/G97').stops.every(stop => stop.train === 'G100/G97'))
  }
  files['T0.dat'].set([0, 0], 36)
  const { trains } = parseLltFiles({ ...files, 'xw.dat': valid })
  assert.ok(trains.get('G100/G97').stops.every(stop => stop.train === 'G100/G97' && stop.mileage === null))
})

test('路路通解压拒绝超过单文件上限的条目', async () => {
  const files = fixture()
  files['T0.dat'] = Buffer.alloc(4 * 1024 * 1024 + 1)
  await assert.rejects(parseLltArchive(await zipFiles(files)), /数据文件过大/)
})

test('拒绝损坏数据，里程倒退的记录不参与补全', () => {
  const files = fixture()
  files['T0.dat'][36] = 0
  files['T0.dat'][37] = 0
  assert.ok(parseLltFiles(files).trains.get('G1').stops.every(stop => stop.mileage === null))
  assert.throws(() => parseLltFiles({ ...fixture(), 'T0.dat': Buffer.alloc(16) }))
  assert.throws(() => parseLltFiles({ ...fixture(), 't.i': Buffer.from([0, 1, 0, 5, 65]) }))
  const badIndex = fixture()
  badIndex['T0.dat'].set([255, 255], 17)
  assert.throws(() => parseLltFiles(badIndex))
})

test('直接下载更新包、合并并发请求并缓存解析结果', async () => {
  let calls = 0
  const load = createLltLoader(async url => {
    calls++
    assert.equal(url, 'http://down.lltskb.com/an.db')
    return new Response(archivedFixture)
  })
  const [first, second] = await Promise.all([load(), load()])
  assert.equal(first, second)
  assert.equal(await load(), first)
  assert.equal(calls, 1)
})

test('路路通补录车次按各自开行日进入车次列表和离线车站查询', async () => {
  const load = createLltLoader(async () => new Response(archivedFixture))
  const database = await load()

  const calendar = [
    ['2026-11-23', []],
    ['2026-11-25', []],
    ['2026-11-27', ['V24']],
    ['2026-11-30', ['V4']],
    ['2027-06-11', ['V24']],
    ['2027-06-14', ['V4']],
    ['2027-06-15', []],
    ['2027-06-18', []],
    ['2027-06-21', []],
  ]
  for (const [date, expected] of calendar) {
    const codes = listLltTrains(database, date).trains.map(row => row.train)
    assert.deepEqual(codes.filter(code => code.startsWith('V')), expected, date)
  }

  for (const [train, date] of [['V4', '2026-11-30'], ['V24', '2026-11-27']]) {
    const [item] = findLltTrainCandidates(database, train, date)
    assert.deepEqual(item.stops.map(({ station, arrival, departure, mileage }) =>
      [station, arrival, departure, mileage]), [
      ['二连', null, '02:00', 0],
      ['朱日和', '04:07', '04:09', 159],
      ['集宁南', '06:37', '06:55', 333],
      ['张家口', '11:01', '11:07', 638],
      ['北京', '14:35', null, 835],
    ])
  }
  const [arrival] = listLltStation(database, '北京', '2026-11-27')
  assert.equal(arrival.train, 'V24')
  assert.equal(arrival.arrival, '14:35')
})

test('杭甬城际补录按始发日开行，双向和短途车次从本站起算里程', async () => {
  const database = await createLltLoader(async () => new Response(archivedFixture))()
  const expected = {
    C387: 129, C389: 108, C390: 108, C391: 64, C392: 36, C393: 64,
    C394: 144, C395: 144, C396: 144, C397: 144, C398: 64, C399: 64, C400: 96,
  }
  for (const date of ['2026-12-27', '2026-12-28', '2027-06-14', '2027-06-15']) {
    const rows = listLltTrains(database, date).trains.filter(row => /^C\d{3}$/.test(row.train))
    const active = date === '2026-12-28' || date === '2027-06-14'
    assert.deepEqual(rows.map(row => row.train), active ? Object.keys(expected) : [])
    for (const row of rows) assert.equal(row.mileage, expected[row.train])
  }
  const date = '2027-01-05'
  const stops = train => findLltTrainCandidates(database, train, date)[0].stops
  assert.deepEqual(stops('C394').map(stop => stop.mileage), [0, 48, 80, 104, 108, 118, 129, 144])
  assert.deepEqual(stops('C395').map(stop => stop.mileage), [0, 15, 26, 36, 40, 64, 96, 144])
  assert.equal(stops('C395')[4].stay, 1)
  assert.equal(listLltStation(database, '钱清', date).some(row => row.train === 'C396'), false)
  const keqiao = listLltStation(database, '柯桥', date).find(row => row.train === 'C396')
  assert.deepEqual([keqiao.arrival, keqiao.departure], ['14:49', '14:50'])
})

const dayMs = 24 * 60 * 60 * 1000

test('304 不重复下载，成功检查后重新计算七天，过期查询在后台检查', async context => {
  let now = Date.now()
  context.mock.method(Date, 'now', () => now)
  const requests = []
  let version = '20261004'
  let etag = '"archive1"'
  const load = createLltLoader(async (url, options) => {
    requests.push([url, options.headers?.['If-None-Match']])
    if (options.headers?.['If-None-Match'] === etag) return new Response(null, { status: 304 })
    return new Response(await zipFiles({ ...fixture(), 'ver.txt': Buffer.from(version) }), { headers: { etag } })
  })
  const first = await load()
  requests.length = 0
  now += dayMs
  await load()
  assert.deepEqual(requests, [])
  assert.equal(await load({ refresh: true }), first)
  assert.deepEqual(requests, [['http://down.lltskb.com/an.db', '"archive1"']])
  requests.length = 0
  now += 7 * dayMs - 1
  await load()
  assert.deepEqual(requests, [])
  now++
  etag = '"archive2"'
  const background = load()
  const refreshing = load({ refresh: true })
  assert.equal(await background, first)
  const updated = await refreshing
  assert.equal(updated.version, first.version)
  assert.notEqual(updated, first)
  assert.equal(await load(), updated)
  assert.deepEqual(requests, [['http://down.lltskb.com/an.db', '"archive1"']])
  version = '20261005'
  etag = '"archive3"'
  assert.equal((await load({ refresh: true })).version, version)
})

test('手动检查采用新包，后台检查失败和降级不重置计时', async context => {
  let now = Date.now()
  context.mock.method(Date, 'now', () => now)
  const old = await zipFiles({ ...fixture(), 'ver.txt': Buffer.from('20261218') })
  const latest = await zipFiles({ ...fixture(), 'ver.txt': Buffer.from('20261225') })
  let archive = old
  const fetchData = async () => {
    if (!archive) throw new Error('offline')
    return new Response(archive)
  }
  const load = createLltLoader(fetchData)
  assert.equal((await load()).version, '20261218')
  archive = latest
  assert.equal((await createLltLoader(fetchData)()).version, '20261225')
  const refreshed = await load({ refresh: true })
  assert.equal(refreshed.version, '20261225')
  assert.equal(refreshed.trains.get('G1').stops.length, 3)
  archive = null
  now += 7 * dayMs
  assert.equal(await load(), refreshed)
  assert.equal(await load({ refresh: true }), refreshed)
  archive = old
  assert.equal(await load(), refreshed)
  assert.equal(await load({ refresh: true }), refreshed)
  archive = latest
  assert.equal(await load(), refreshed)
  assert.notEqual(await load({ refresh: true }), refreshed)
})

test('下载超时后立即重新下载，失败与重试期间仍合并并发请求', async () => {
  const urls = []
  let timedOut = true
  const load = createLltLoader(async url => {
    urls.push(url)
    if (timedOut) throw new DOMException('下载超时', 'TimeoutError')
    return new Response(archivedFixture)
  })

  const failures = await Promise.allSettled([load(), load()])
  for (const result of failures) {
    assert.equal(result.status, 'rejected')
    assert.equal(result.reason.name, 'TimeoutError')
  }
  assert.equal(urls.length, 3)

  timedOut = false
  const [first, second] = await Promise.all([load(), load()])
  assert.equal(first.version, '20261004')
  assert.equal(second, first)
  assert.equal(await load(), first)
  assert.deepEqual(urls, [
    'http://down.lltskb.com/an.db',
    'http://223.107.87.50:8011/an.db',
    'https://api.github.com/repos/sam28403/CRTicket-Android/contents/data?ref=master',
    'http://down.lltskb.com/an.db',
  ])
})

function delayedArchive(signal) {
  return new Response(new ReadableStream({
    async start(controller) {
      try {
        await delay(60, undefined, { signal })
        controller.enqueue(archivedFixture)
        controller.close()
      } catch {
        controller.error(signal.reason)
      }
    },
  }))
}

test('慢速响应体完整下载', async () => {
  const urls = []
  const load = createLltLoader(async (url, options) => {
    urls.push(url)
    return delayedArchive(options.signal)
  })

  assert.equal((await load()).version, '20261004')
  assert.deepEqual(urls, [
    'http://down.lltskb.com/an.db',
  ])
})

test('官方源超时会中断响应体，GitHub 仍可独立请求，失败后可立即重试', async context => {
  const timeout = AbortSignal.timeout
  let slow = true
  context.mock.method(AbortSignal, 'timeout', milliseconds =>
    timeout(slow && milliseconds === 90000 ? 20 : 2000))
  let fallbackCalls = 0
  let githubCalls = 0
  const load = createLltLoader(async (url, options) => {
    options.signal.throwIfAborted()
    if (url.startsWith('https://api.github.com/')) {
      githubCalls++
      return Response.json([])
    }
    if (!slow) return new Response(archivedFixture)
    if (url.startsWith('http://down.lltskb.com')) throw new TypeError('fetch failed')
    fallbackCalls++
    return delayedArchive(options.signal)
  })

  await assert.rejects(load(), { name: 'TimeoutError' })
  assert.equal(fallbackCalls, 1)
  assert.equal(githubCalls, 1)
  slow = false
  assert.equal((await load()).version, '20261004')
})

test('开行日期使用小端 128 进制，循环规则按零基索引关联', async () => {
  const files = fixture()
  files['T0.dat'].set([60, 80, 84, 9], 5) // 20260924
  files['T0.dat'].set([15, 81, 84, 9], 9) // 20261007
  files['T0.dat'].set([0, 1], 13)
  files['t.rule'] = Buffer.from('1 1\r\n2 1\r\n')
  assert.equal(readLltDate(files['T0.dat'], 5), '2026-09-24')
  assert.deepEqual((await parseLltArchive(await zipFiles(files))).trains.get('G1').schedule, {
    startDate: '2026-09-24', endDate: '2026-10-07', rule: { period: 2, mask: 1 },
  })
  assert.throws(() => parseLltFiles({ ...files, 't.rule': Buffer.from('1 1\n2 4') }), /规则无效/)
  assert.throws(() => parseLltFiles({ ...files, 't.rule': undefined }), /规则索引/)
})

test('单条车次开行日期倒置时保留时刻和里程，其余车次仍可按日期查询', async () => {
  const files = fixture()
  files['ver.txt'] = Buffer.from('20261212')
  files['t.i'] = dictionary(['G1012', 'G1'])
  const first = files['T0.dat']
  const second = Buffer.from(first)
  first.set([0x6c, 0x52, 0x54, 0x09, 0x6b, 0x52, 0x54, 0x09], 5)
  second[1] = 1
  second.set([0x6b, 0x52, 0x54, 0x09, 0x6c, 0x52, 0x54, 0x09], 5)
  files['T0.dat'] = Buffer.concat([first, second])

  const load = createLltLoader(async () => new Response(await zipFiles(files)))
  const database = await load()
  assert.equal(database.version, '20261212')
  const record = database.trains.get('G1012')
  assert.equal(record.schedule.startDate, '2026-12-28')
  assert.equal(record.schedule.endDate, '2026-12-27')
  assert.equal(record.stops[0].departure, '20:00')
  assert.equal(record.stops.at(-1).mileage, 1318)

  for (const date of ['2026-12-27', '2026-12-28']) {
    assert.deepEqual(findLltTrainCandidates(database, 'G1012', date), [])
    const trains = listLltTrains(database, date).trains.map(row => row.train)
    assert.ok(trains.includes('G1'))
    assert.ok(!trains.includes('G1012'))
    assert.deepEqual(listLltStation(database, '车站0', date).map(row => row.train), ['G1'])
  }
})

test('主下载源不可达时读取官方备用包，ETag 不跨来源使用', async () => {
  const urls = []
  let fallbackFails = false
  let primaryFails = true
  const load = createLltLoader(async (url, options) => {
    urls.push([url, options.headers?.['If-None-Match']])
    if (url.includes('down.lltskb.com') && primaryFails || url.includes('223.107.87.50') && fallbackFails) {
      throw new TypeError('fetch failed')
    }
    return new Response(archivedFixture, { headers: { etag: '"source"' } })
  })
  const database = await load()
  assert.equal(database.version, '20261004')
  assert.ok(database.trains.has('V4'))
  assert.ok(database.trains.has('V24'))
  await load()
  fallbackFails = true
  primaryFails = false
  await load({ refresh: true })
  assert.deepEqual(urls, [
    ['http://down.lltskb.com/an.db', undefined],
    ['http://223.107.87.50:8011/an.db', undefined],
    ['http://223.107.87.50:8011/an.db', '"source"'],
    ['http://down.lltskb.com/an.db', undefined],
  ])
})

test('官方主包损坏、备用包下载失败时自动选用 GitHub 最新数据库并校验版本', async () => {
  const latest = await zipFiles({ ...fixture(), 'ver.txt': Buffer.from('20261225') })
  let archive = archivedFixture
  const urls = []
  const load = createLltLoader(async url => {
    urls.push(url)
    if (url.endsWith('/an.db')) {
      return url.includes('down.lltskb.com') ? new Response('bad zip') : new Response(null, { status: 503 })
    }
    if (url.startsWith('https://api.github.com/')) {
      return Response.json([
        { type: 'file', name: '20261225.db' },
        { type: 'dir', name: '20270101.db' },
        { type: 'file', name: '20270102.db.tmp' },
        { type: 'file', name: '20261218.db' },
      ])
    }
    return new Response(archive)
  })
  await assert.rejects(load())
  urls.length = 0
  archive = latest
  const [database, concurrent] = await Promise.all([load(), load()])
  assert.equal(database.version, '20261225')
  assert.equal(concurrent, database)
  assert.ok(database.trains.has('V4'))
  assert.deepEqual(urls, [
    'http://down.lltskb.com/an.db',
    'http://223.107.87.50:8011/an.db',
    'https://api.github.com/repos/sam28403/CRTicket-Android/contents/data?ref=master',
    'https://raw.githubusercontent.com/sam28403/CRTicket-Android/master/data/20261225.db',
  ])
})

test('GitHub 最新文件落后于已有缓存时不下载旧包', async () => {
  let offline = false
  const urls = []
  const load = createLltLoader(async url => {
    urls.push(url)
    if (!offline) return new Response(archivedFixture)
    if (url.startsWith('http:')) throw new Error('offline')
    return Response.json([{ type: 'file', name: '20261003.db' }])
  })
  const first = await load()
  offline = true
  assert.equal(await load({ refresh: true }), first)
  assert.ok(urls.at(-1).startsWith('https://api.github.com/'))
})
