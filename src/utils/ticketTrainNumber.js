import { isValidTrainNumber } from './trainNumberRules.js'

function isHistoricalDate(value) {
  if (typeof value !== 'string') return false
  const date = value.replace(/^(\d{4})年(\d{2})月(\d{2})日$/, '$1-$2-$3')
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date > '2026-12-27') return false
  const time = Date.parse(date)
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === date
}

export function isAllowedTicketTrain(train, date, existing) {
  if (isValidTrainNumber(train)) return true
  return typeof train === 'string'
    && train === existing?.train_no
    && /^(?:\d{4}|5\d{4}|[GCDZTKYS]\d{1,4})$/i.test(train)
    && isHistoricalDate(existing.travel_date)
    && isHistoricalDate(date)
}
