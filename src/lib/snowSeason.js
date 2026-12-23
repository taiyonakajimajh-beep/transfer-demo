const japanOffset = 9 * 60 * 60 * 1000
const day = 24 * 60 * 60 * 1000

export function snowSeason(now = Date.now()) {
  const japanTime = now + japanOffset
  return {
    active: new Date(japanTime).getUTCMonth() === 11,
    untilMidnight: day - (japanTime % day),
  }
}
