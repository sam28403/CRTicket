import { createDefaultTicket } from './ticketShared.js'

export function createDesktopTicketSave({ store, reset }) {
  let savedPayload

  return async (payload, download) => {
    const key = JSON.stringify(payload)
    if (savedPayload !== key) {
      await store(payload)
      savedPayload = key
    }

    try {
      await download(payload.ticket_number)
    } catch (cause) {
      throw new Error('车票已保存，导出失败，请重试', { cause })
    }
    savedPayload = undefined
    await reset()
  }
}

export function resetTicketForm(ticket, credit, conditioner) {
  Object.assign(ticket, createDefaultTicket(), { distance: undefined })
  credit.value = false
  conditioner.value = false
}
