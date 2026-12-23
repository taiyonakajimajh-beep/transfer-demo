import test from 'node:test'
import assert from 'node:assert/strict'
import { normalizeDigits } from './digits.js'

test('半角・全角・混在した数字を半角に統一し、先頭のゼロを保持する', () => {
  assert.equal(normalizeDigits('０１２３４５６７８９'), '0123456789')
  assert.equal(normalizeDigits('０1２3４5６'), '0123456')
  assert.equal(normalizeDigits('９'), '9')
  assert.equal(normalizeDigits('50000'), '50000')
  assert.equal(normalizeDigits('５0００１'), '50001')
})

test('空欄と数字以外の扱いは従来どおり', () => {
  assert.equal(normalizeDigits(''), '')
  assert.equal(normalizeDigits('Ａa①円'), '')
  assert.equal(normalizeDigits('３，０００円'), '3000')
})
