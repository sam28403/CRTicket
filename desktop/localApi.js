import { changeTicket, insertTickets, listTickets, profile } from './storage.js'

export async function initializeProfile() {
  const user = await profile()
  localStorage.setItem('user', JSON.stringify(user))
  localStorage.setItem('login', 'true')
}

function counts(tickets, field, label) {
  const totals = new Map()
  for (const ticket of tickets) {
    const value = ticket[field]
    if (value) totals.set(value, (totals.get(value) || 0) + 1)
  }
  return Array.from(totals, ([value, count]) => ({ [label]: value, count }))
    .sort((a, b) => b.count - a.count)
}

async function dispatch(url, body) {
  const { pathname, searchParams } = new URL(url, location.href)
  const success = { success: true }
  switch (pathname) {
    case '/user/session':
      return { ...success, user: await profile() }
    case '/user/update-profile': {
      const username = body.username?.trim()
      if (!username) throw new Error('请输入用户名')
      return { ...success, user: await profile({ username }) }
    }
    case '/user/update-avatar':
      return { ...success, user: await profile({ avatar: body.avatar }), message: '头像已更新' }
    case '/ticket/list/1':
      return listTickets()
    case '/ticket/add':
    case '/ticket/add-batch': {
      const result = await insertTickets(pathname === '/ticket/add' ? [body] : body.tickets)
      return { ...success, count: result.imported }
    }
    case '/user/import-backup':
      return { ...success, data: await insertTickets(body.backup, true) }
    case '/user/statistics': {
      const tickets = await listTickets()
      return { ...success, data: {
        departures: counts(tickets, 'departure_station', 'station'),
        arrivals: counts(tickets, 'arrival_station', 'station'),
      } }
    }
    case '/user/monthly-tickets': {
      const prefix = searchParams.get('year') + '年' + searchParams.get('month').padStart(2, '0') + '月'
      const monthly = (await listTickets()).filter(t => t.travel_date?.startsWith(prefix))
      return { ...success, data: { tickets: counts(monthly, 'travel_date', 'travel_date') } }
    }
    case '/user/ticket-history': {
      const tickets = await listTickets()
      const data = tickets.sort((a, b) => (b.travel_date || '').localeCompare(a.travel_date || ''))
        .slice(0, 500).map(ticket => ({
          id: ticket.id,
          departureStation: ticket.departure_station,
          arrivalStation: ticket.arrival_station,
          travelDate: ticket.travel_date,
          trainNumber: ticket.train_no,
        }))
      return { ...success, data }
    }
  }
  const match = pathname.match(/^\/ticket\/(update|delete)\/(\d+)$/)
  if (!match) throw new Error('本地操作不可用')
  await changeTicket(Number(match[2]), match[1] === 'delete' ? null : body)
  return success
}

export async function localAdapter(config) {
  const body = typeof config.data === 'string' ? JSON.parse(config.data) : config.data
  const data = await dispatch(config.url, body)
  return { config, data, status: 200, statusText: 'OK', headers: {} }
}
