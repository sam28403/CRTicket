import test from 'node:test'
import assert from 'node:assert/strict'
import { getTrainNumberError, ticketRules } from './ticketShared.js'

test('车次校验接受各号段的首尾车次和小写字头', () => {
  for (const value of [
    'X1', 'X9998', 'G1', 'G9998', 'T1', 'T9998', 'K1', 'K9998', 'D1', 'D9998',
    'C1', 'C2998', 'C7001', 'C7798', 'C7799', 'C7800', 'C7998',
    'S1', 'S2998',
    'Z1', 'Z1998', 'N1', 'N1998',
    'V1', 'V5998', 'V6001', 'V6501', 'V6998', 'V7001', 'V7998',
    'Y1', 'Y998', 'Y1001', 'Y9998',
  ]) {
    assert.equal(getTrainNumberError(value), '', value)
    assert.equal(getTrainNumberError(value.toLowerCase()), '', value)
  }
})

test('车次校验拒绝纯数字、前导零及号段外的车次', () => {
  for (const value of [
    '0000', '1461', '50000', '59999', 'G0', 'G01', 'D0001',
    'G9999', 'T9999', 'K9999', 'D9999',
    'C2999', 'C7000', 'C7999', 'S2999', 'Z1999',
    'Y999', 'Y1000', 'Y9999',
  ]) {
    assert.equal(getTrainNumberError(value), '请输入正确的车次', value)
  }
})

test('车次规则拒绝空值、超出长度、其他字头、空白、双车次和方案后缀', () => {
  assert.equal(getTrainNumberError(''), '请输入车次')
  for (const value of [
    '1', '123', '12345', '60000', '500000', 'G', 'G12345',
    'A1', 'L1', 'l1234', ' G1', 'G1 ', 'G1\n', 'G1/G2', 'G1B', 1461,
    'N0', 'N01', 'N1999', 'N2000', 'N10000',
    'V0', 'V01', 'V5999', 'V6000', 'V6999', 'V7000', 'V7999', 'V8000',
    'V6501/V6504', 'V6501B',
    'X0', 'X01', 'X9999', 'X10000',
  ]) {
    assert.equal(getTrainNumberError(value), '请输入正确的车次', String(value))
  }
})

test('表单校验和操作入口使用相同的车次错误提示', () => {
  for (const value of ['', 'X1', 'L1', 'G12345', 'G1', 'g1', '50001', 'N1', 'V6501', 'V6000']) {
    ticketRules.trainNo[0].validator({}, value, (error) => {
      assert.equal(error?.message || '', getTrainNumberError(value))
    })
  }
})
