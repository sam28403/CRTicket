import test from 'node:test'
import assert from 'node:assert/strict'
import supplements from '../station_supplements.js'
import { parseStations } from './stations.js'
import coordinates from './maps/stationCoordinates.js'

test('补录站序号从 9999 递减，空字段保留原位', () => {
  const rows = supplements.split('@').filter(Boolean)
  assert.equal(rows.length, 354)
  const names = new Set()
  for (const [index, row] of rows.entries()) {
    const fields = row.split('|')
    const [code, name, telecode, en, abbr, sequence, cityCode, city] = fields
    assert.equal(fields.length, 11, name)
    assert.equal(sequence, String(9999 - index), name)
    assert.ok(name && !names.has(name), name)
    names.add(name)
    assert.match(code, /^[a-z]{3}$/, name)
    assert.match(telecode, /^(?:[A-Z]{3})?$/, name)
    assert.match(en, /^[a-z]+$/, name)
    assert.equal(abbr.length, name.length, name)
    assert.match(cityCode, /^(?:\d{4})?$/, name)
    assert.ok(city, name)
  }
})

test('制票站表包含补录站并优先使用官方同名记录', () => {
  const stations = parseStations()
  const official = parseStations({ officialOnly: true })
  const byName = new Map(stations.map(row => [row.name, row]))
  assert.equal(byName.size, stations.length)
  for (const row of official) assert.deepEqual(byName.get(row.name), row)
  for (const [name, en] of [
    ['金山卫', 'jinshanwei'], ['莘庄', 'xinzhuang'],
    ['钱清', 'qianqing'], ['牟山', 'moushan']
  ]) {
    assert.equal(byName.get(name).en, en)
  }
  assert.equal(byName.get('金山卫').cityCode, '0712')
  assert.equal(byName.get('钱清').telecode, 'QQH')
  assert.equal(byName.get('不冻泉').city, '玉树藏族自治州')
  assert.equal(byName.get('牟山').code, 'msh')
  assert.equal(byName.get('迪荡').code, 'dda')
  assert.equal(byName.get('福安南').telecode, 'FAS')
  assert.deepEqual(coordinates['福安南'], coordinates['福安'])
  assert.deepEqual(coordinates['福安南站'], coordinates['福安'])
})
