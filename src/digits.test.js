import test from 'node:test'
import assert from 'node:assert/strict'
import { limitInputLength, normalizeDigits } from './digits.js'

test('口座番号は全角の変換中も7桁までとし、確定後も先頭のゼロを残す', () => {
  assert.equal(limitInputLength('0123456８', 8, 7), '0123456')
  assert.equal(limitInputLength('０１２３４５６７８', 9, 7), '０１２３４５６')
  assert.equal(normalizeDigits(limitInputLength('０1２3４5６７', 8, 7)), '0123456')
})

test('7桁の途中への挿入を抑え、選択した桁の置き換えは許可する', () => {
  assert.equal(limitInputLength('012９3456', 4, 7), '0123456')
  assert.equal(limitInputLength('012９456', 4, 7), '012９456')
  assert.equal(limitInputLength('012９８７56', 6, 7), '012９８56')
})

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
