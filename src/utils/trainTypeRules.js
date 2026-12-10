export const trainTypeLabels = {
  highSpeed: '200 km/h以上',
  ordinary: '200 km/h以下',
}

export function isOrdinaryTrain(trainNo) {
  const normalized = String(trainNo || '').trim().toUpperCase()
  return /^[DCSZNVY]\d+$/.test(normalized)
}
