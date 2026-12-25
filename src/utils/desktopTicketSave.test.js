import test from 'node:test'
import assert from 'node:assert/strict'
import { createDesktopTicketSave, resetTicketForm } from './desktopTicketSave.js'
import { createDefaultTicket } from './ticketShared.js'

const payload = { ticket_number: 'E123', distance: 123 }

for (const format of ['PDF', 'PNG']) {
  test(`桌面版 ${format} 先写入记录，再导出和重置表单`, async () => {
    const calls = []
    const save = createDesktopTicketSave({
      store: value => calls.push(value),
      reset: () => calls.push('reset'),
    })
    await save(payload, number => calls.push([format, number]))
    assert.deepEqual(calls, [payload, [format, 'E123'], 'reset'])
  })
}

test('保存失败时保留表单，不触发下载', async () => {
  const save = createDesktopTicketSave({
    store: () => { throw new Error('车票数量超过上限') },
    reset: assert.fail,
  })
  await assert.rejects(save(payload, assert.fail), /超过上限/)
})

test('导出失败后重试不重复写入，修改内容后重新存储', async () => {
  const stored = []
  let resets = 0
  const save = createDesktopTicketSave({
    store: value => stored.push(value),
    reset: () => resets++,
  })
  const failDownload = () => { throw new Error() }
  await assert.rejects(save(payload, failDownload), /导出失败/)
  assert.equal(resets, 0)
  await save({ ...payload }, () => {})
  assert.equal(resets, 1)
  assert.deepEqual(stored, [payload])

  await assert.rejects(save(payload, failDownload), /导出失败/)
  const changed = { ...payload, distance: 456 }
  await save(changed, () => {})
  assert.deepEqual(stored, [payload, payload, changed])
})

test('重置票面、里程、积分和空调选项', () => {
  const ticket = { number: 'E123', distance: 123, message: 'test', theme: 'other' }
  const credit = { value: true }
  const conditioner = { value: true }
  resetTicketForm(ticket, credit, conditioner)
  assert.deepEqual(ticket, { ...createDefaultTicket(), distance: undefined })
  assert.equal(credit.value, false)
  assert.equal(conditioner.value, false)
})
