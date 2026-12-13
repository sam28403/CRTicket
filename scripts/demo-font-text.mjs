import { demoFields } from '../src/components/overview/demoFields.js'
import { monitorColumns, monitorTrains } from '../src/components/overview/demoMonitor.js'

const ticket = Object.fromEntries(demoFields.map(([key, , value]) => [key, value]))
const monitorText = monitorTrains.map(({ train, from, to, seats }) => {
  const labels = monitorColumns
    .filter(([key]) => key in seats)
    .map(([, label]) => label)
  return [train, from, to, ...labels].join('')
})

// Match the font families used in ticketArtwork.css and LeftTicketCard.vue.
const text = {
  simsun: [
    '站开￥元限乘当日当次车售',
    ticket.date, ticket.time, ticket.price, ticket.seatNo,
    ticket.gate, ticket.sellPlace, ticket.message,
  ].join(''),
  fangzheng: [
    '　→张', ticket.number, ticket.from, ticket.to, ...monitorText,
  ].join(''),
}

process.stdout.write(JSON.stringify(text))
