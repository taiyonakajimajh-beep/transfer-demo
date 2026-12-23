import test from 'node:test'
import assert from 'node:assert/strict'
import { normalizeDigits, normalizeAmountInput, parseAmount, formatAmountInput } from '../../src/lib/digits.js'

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

test('金額は全角・半角の混在と正しい3桁区切りを受け付ける', () => {
  for (const text of ['1000', '１0０0', '1,000', '１，０００']) {
    assert.deepEqual(parseAmount(text), { digits: '1000', error: '' })
  }
})

test('不正な金額を別の金額に変換しない', () => {
  for (const text of ['-500', '－５００', '1.5', '1,000.00', '1a2b3', '1,,00', '1000円', '0', '００']) {
    assert.equal(formatAmountInput(text), text)
    const { digits, error } = parseAmount(text)
    assert.equal(digits, '', text)
    assert.ok(error, text)
  }
})

test('金額を消したらエラーも消す', () => {
  assert.deepEqual(parseAmount(''), { digits: '', error: '' })
})

test('金額の先頭のゼロを除き、表示は3桁区切りに統一する', () => {
  for (const [text, display] of [
    ['1,00', '100'], ['0001', '1'], ['1000', '1,000'], ['1,000', '1,000'],
    ['００１，０００', '1,000'], ['1234567', '1,234,567'],
  ]) {
    assert.equal(formatAmountInput(text), display)
    assert.equal(parseAmount(text).digits, display.replaceAll(',', ''))
  }
})

test('金額欄の表示は数字とカンマを半角にし、不正な文字も残す', () => {
  assert.equal(normalizeAmountInput('１，０0０'), '1,000')
  assert.equal(normalizeAmountInput('-５００'), '-500')
  assert.equal(normalizeAmountInput('１.５'), '1.5')
})
