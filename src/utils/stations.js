import stationData from '../station_name.js'
import supplements from '../station_supplements.js'

function readStations(data) {
  return data.split('@').filter(Boolean).map(row => {
    const [code, name, telecode, en, abbr, sequence, cityCode, city] = row.split('|')
    return { code, name, telecode, en, abbr, sequence, cityCode, city }
  })
}

const official = readStations(stationData)
const officialNames = new Set(official.map(station => station.name))
const additional = readStations(supplements).filter(station => !officialNames.has(station.name))

export function parseStations({ officialOnly = false } = {}) {
  return officialOnly ? [...official] : [...official, ...additional]
}
