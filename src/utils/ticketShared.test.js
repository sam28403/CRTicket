import test from 'node:test'
import assert from 'node:assert/strict'
import { getTrainNumberError, ticketRules } from './ticketShared.js'

test('车次规则接受四位数字、5开头的五位数字及指定字头的1至4位数字', () => {
  for (const value of ['0000', '1461', '50000', '59999']) {
    assert.equal(getTrainNumberError(value), '', value)
  }
  for (const prefix of 'GCDZTKYSgcdztkys') {
    for (const number of ['1', '12', '123', '1234']) {
      const value = `${prefix}${number}`
      assert.equal(getTrainNumberError(value), '', value)
    }
  }
})

test('车次规则接受新增 N、V、X 号段及小写字头', () => {
  for (const value of [
    'N1', 'N1998', 'n1998',
    'V1', 'V5998', 'V6001', 'V6501', 'V6998', 'V7001', 'V7998', 'v6501',
    'X1', 'X9998', 'x9998',
  ]) {
    assert.equal(getTrainNumberError(value), '', value)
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
