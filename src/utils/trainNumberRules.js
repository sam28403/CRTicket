const trainNumberRanges = {
  X: [[1, 9998]],
  G: [[1, 9998]],
  T: [[1, 9998]],
  K: [[1, 9998]],
  D: [[1, 9998]],
  C: [
    [1, 2998],
    [7001, 7998],
  ],
  S: [[1, 2998]],
  Z: [[1, 1998]],
  N: [[1, 1998]],
  V: [[1, 5998], [6001, 6998], [7001, 7998]],
  Y: [[1, 998], [1001, 9998]],
}

export function isValidTrainNumber(value) {
  if (typeof value !== 'string') return false

  const match = /^([A-Z])([1-9]\d{0,3})$/i.exec(value)
  if (!match) return false

  const ranges = trainNumberRanges[match[1].toUpperCase()]
  const number = Number(match[2])
  return Boolean(ranges?.some(([min, max]) => number >= min && number <= max))
}
