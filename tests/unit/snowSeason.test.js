import test from 'node:test'
import assert from 'node:assert/strict'
import { snowSeason } from '../../src/lib/snowSeason.js'

test('日本時間の12月だけ雪を表示し、年越しで停止する', () => {
  for (const year of [2026, 2027]) {
    const start = Date.UTC(year, 10, 30, 15)
    const end = Date.UTC(year, 11, 31, 15)
    assert.deepEqual(snowSeason(start - 1), { active: false, untilMidnight: 1 })
    assert.equal(snowSeason(start).active, true)
    assert.deepEqual(snowSeason(end - 1), { active: true, untilMidnight: 1 })
    assert.equal(snowSeason(end).active, false)
  }
})
