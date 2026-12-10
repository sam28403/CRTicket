import test from 'node:test'
import assert from 'node:assert/strict'
import { isOrdinaryTrain, trainTypeLabels } from './trainTypeRules.js'

test('D、C、S、Z、N、V、Y 字头后接数字的车次归入 200 km/h以下', () => {
  for (const train of [
    'D1', 'D300', 'D301', 'D700', 'D701', 'D800', 'D801',
    'C1', 'C999', 'C1000', 'C4001', 'C4699', 'C4700', ' c4699 ',
    'S100', 'S101', 'S999', 'S1000', 'S1001', 'S2999', 'S3000',
    'Z1', 'N1', 'V6501', 'Y1', ' v7998 ',
  ]) {
    assert.equal(isOrdinaryTrain(train), true, train)
  }
})

test('其余车次和不符合字头加数字格式的输入归入 200 km/h以上', () => {
  for (const train of [
    'G1', 'X1', 'T1', 'K1', 'L1', '1461',
    '', 'D', 'D 301', 'C4699A', 'S101/S102',
  ]) {
    assert.equal(isOrdinaryTrain(train), false, train)
  }
})

test('余票监控使用 200 km/h以上和以下作为筛选标签', () => {
  assert.deepEqual(trainTypeLabels, {
    highSpeed: '200 km/h以上',
    ordinary: '200 km/h以下',
  })
})
