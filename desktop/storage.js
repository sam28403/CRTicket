import { openDB } from 'idb'
import {
  backupTicketFingerprint, normalizeBackupTicket, parseTicketBackup,
} from '../src/utils/ticketBackup.js'
import { ticketQuota } from '../server/routes/ticketValidation.js'
import { isAllowedTicketTrain } from '../src/utils/ticketTrainNumber.js'

const defaultUsername = '默认用户'
const database = openDB('CRTicket', 2, {
  async upgrade(db, oldVersion, _, transaction) {
    if (oldVersion === 0) {
      db.createObjectStore('profile').add({ id: 1, username: defaultUsername, avatar: '' }, 1)
      db.createObjectStore('tickets', { keyPath: 'id', autoIncrement: true })
      return
    }
    if (oldVersion === 1) {
      const profiles = transaction.objectStore('profile')
      const user = await profiles.get(1)
      if (user?.username === '旅客') await profiles.put({ ...user, username: defaultUsername }, 1)
    }
  },
})

export async function profile(changes) {
  const db = await database
  if (!changes) return db.get('profile', 1)
  const tx = db.transaction('profile', 'readwrite')
  const user = { ...await tx.store.get(1), ...changes }
  await tx.store.put(user, 1)
  await tx.done
  return user
}

export async function listTickets() {
  const tickets = await (await database).getAll('tickets')
  return tickets.reverse().sort((a, b) => b.created_at.localeCompare(a.created_at))
}

export async function changeTicket(id, input) {
  const ticket = input === null ? null : normalizeBackupTicket(input)
  if (input !== null && !ticket) throw new Error('车票格式有误')
  const tx = (await database).transaction('tickets', 'readwrite')
  const existing = await tx.store.get(id)
  if (!existing) throw new Error('记录不存在')
  if (ticket) {
    if (!isAllowedTicketTrain(ticket.train_no, ticket.travel_date, existing)) {
      throw new Error('请输入正确的车次')
    }
    await tx.store.put({ ...existing, ...ticket, created_at: existing.created_at })
  } else {
    await tx.store.delete(id)
  }
  await tx.done
}

export async function insertTickets(input, importing = false) {
  const rows = parseTicketBackup(input, 1000).map(normalizeBackupTicket)
  const counts = { imported: 0, invalid: 0, skipped: 0, total: rows.length }
  const tx = (await database).transaction('tickets', 'readwrite')
  const existing = await tx.store.count()
  const seen = importing && new Set((await tx.store.getAll()).map(backupTicketFingerprint))
  const pending = []
  for (const ticket of rows) {
    if (!ticket) {
      if (!importing) throw new Error('车票格式有误')
      counts.invalid++
      continue
    }
    if (!importing && !isAllowedTicketTrain(ticket.train_no, ticket.travel_date)) {
      throw new Error('请输入正确的车次')
    }
    if (seen) {
      const key = backupTicketFingerprint(ticket)
      if (seen.has(key)) {
        counts.skipped++
        continue
      }
      seen.add(key)
    }
    ticket.created_at ??= new Date().toISOString()
    pending.push({ ...ticket, user_id: 1 })
  }
  if (existing + pending.length > ticketQuota) throw new Error('车票数量超过上限')
  await Promise.all([tx.done, ...pending.map(ticket => tx.store.add(ticket))])
  counts.imported = pending.length
  return counts
}
