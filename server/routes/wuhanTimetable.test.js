import test from 'node:test'
import assert from 'node:assert/strict'
import { applySupplements } from '../db/timetables/supplements.js'
import { findLltTrainCandidates, listLltTrains } from './lltTrains.js'
import { listLltStation } from './stationLlt.js'

const date = '2026-12-28'

function databaseWithOldServices() {
  const trains = new Map()
  for (const [train, from, to] of [
    ['S8501/S8504', '咸宁南', '武汉东'],
    ['S8602', '大冶北', '武汉东'],
    ['S8631', '武汉东', '黄冈西'],
    ['S8666', '大冶北', '武汉东'],
    ['S8667', '其他站', '大冶北'],
  ]) {
    trains.set(train, {
      train,
      schedule: { startDate: '2026-09-01', endDate: '2099-12-31' },
      stops: [{ station: from, departure: '06:00' }, { station: to, arrival: '07:00' }],
    })
  }
  applySupplements(trains)
  return { trains }
}

test('新城快线调图前后车次列表和武汉东大屏均按有效期切换', () => {
  const db = databaseWithOldServices()
  for (const [day, oldCount, newCount] of [
    ['2026-12-27', 4, 0],
    [date, 0, 63],
    ['2027-06-14', 0, 63],
    ['2027-06-15', 0, 0],
  ]) {
    for (const rows of [listLltTrains(db, day).trains, listLltStation(db, '武汉东', day)]) {
      assert.equal(rows.filter(row => row.train.startsWith('S8') && row.train !== 'S8667').length, oldCount)
      assert.equal(rows.filter(row => row.train.startsWith('C14')).length, newCount)
    }
  }
  assert.equal(db.trains.get('S8667').schedule.endDate, '2099-12-31')
  assert.equal(findLltTrainCandidates(db, 'S8504', date).length, 0)
})

test('武咸线完整记录小号在前，到发车次按运行方向换号', () => {
  const db = databaseWithOldServices()
  const pairs = [...db.trains.values()].filter(item => item.train.startsWith('C14') && item.train.includes('/'))
  assert.equal(pairs.length, 21)
  for (const item of pairs) {
    const [small, large] = item.train.split('/')
    assert.ok(small < large)
    for (const code of [small, large]) {
      assert.deepEqual(findLltTrainCandidates(db, code, date), [item])
    }
  }
  const stop = listLltStation(db, '贺胜桥东', date).find(row => row.queryTrain === 'C1401/C1404')
  assert.deepEqual([stop.arrivalTrain, stop.departureTrain], ['C1404', 'C1401'])
  assert.equal(db.trains.get('C1441/C1444').stops[1].departureTrain, 'C1441')
  for (const train of ['C1418/C1419', 'C1426/C1427']) {
    const last = db.trains.get(train).stops.at(-1)
    assert.deepEqual([last.arrivalTrain, last.departureTrain], train.split('/'))
  }
})

test('武石线按新图增减停站，黄石北始发里程归零', () => {
  const { trains } = databaseWithOldServices()
  assert.deepEqual(trains.get('C1452').stops.map(s => [s.station, s.mileage, s.stay]), [
    ['大冶北', 0, null], ['黄石北', 10, 2], ['鄂州', 39, 3], ['葛店南', 66, 1], ['武汉东', 91, null],
  ])
  assert.equal(trains.get('C1481').stops[1].departure, '11:41')
  assert.equal(trains.get('C1482').stops.some(s => s.station === '鄂州'), false)
  for (const train of ['C1468', 'C1478']) {
    assert.deepEqual(trains.get(train).stops.map(s => s.mileage), [0, 29, 81])
  }
})
