export const otherSeatLabels = {
  0: '棚车',
  5: '包厢硬卧',
  B: '混编硬座',
  C: '混编硬卧',
  E: '特等软座',
  G: '二人软包',
  H: '一人软包',
  K: '混编软座',
  L: '混编软卧',
  Q: '多功能座',
}

export const hasAvailableSeat = (value) =>
  value === '有' ||
  value === '>20' ||
  (/^\d+$/.test(value) && Number(value) > 0)

export const hasPlentyOfSeats = (value) =>
  value === '有' || value === '>20' || Number(value) > 20

export const isKnownSeat = (value) =>
  value !== undefined && value !== null && value !== '' && value !== '--'
