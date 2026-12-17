export function travelCard(text) {
  if (typeof text !== 'string' || text.length > 255) return
  const body = text.trim().match(/^\{([^{}\r\n]+)\}$/)?.[1]
  if (!body) return
  const parts = body.split(/[,，]/).map(part => part.trim())
  if (parts.some(part => !part)) return
  const [name, from, to, count, minutes, mileage] = parts
  const train = name.length <= 40 && /^[a-z]*\d+[a-z]*(?:\/[a-z]*\d+[a-z]*)*$/i.test(name)
  if (!train) return parts.length === 1 ? { station: name } : undefined
  const card = { train: name.toUpperCase(), from, to }
  if (parts.length === 1 || parts.length === 3) return card
  if (parts.length !== 6 || ![count, minutes].every(value =>
    /^\d+$/.test(value) && +value > 0 && +value <= 2147483647
  ) || !/^\d+(?:\.\d+)?$/.test(mileage) || !Number.isFinite(mileage * 60 / minutes)) return
  return { ...card, stationCount: +count, minutes: +minutes, mileage }
}
