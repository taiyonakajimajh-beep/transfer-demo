import test from 'node:test'
import assert from 'node:assert/strict'
import { createRequestLink } from './createRequestLink.js'
import { parseRequest, transfer } from './payment.js'

const data = {
  userTable: [{ id: '1', zandaka: 80000 }, { id: '2', zandaka: 3000 }],
  history: [],
}
const hash = new URL(createRequestLink({
  amount: 3000, requesterId: '1', message: '食事 & 飲み物',
}, 'http://localhost:5173/')).hash
const bill = parseRequest(hash, '1')

test('請求リンクから支払い、双方の残高と履歴を更新する', () => {
  assert.equal(bill.message, '食事 & 飲み物')
  const result = transfer(data, '2', 3000, bill)
  assert.deepEqual(result.userTable.map(u => u.zandaka), [83000, 0])
  assert.equal(result.history[0].type, 'received')
  assert.equal(result.history[0].partnerId, '2')
  const restored = transfer(result, '2', 3000)
  assert.deepEqual(restored.userTable, data.userTable)
  assert.equal(restored.history[0].type, 'sent')
  assert.equal(transfer(restored, '2', 3000, bill), null)
})

test('不正な金額、別の請求者、重複項目を拒否する', () => {
  for (const value of ['0', '-1', '1.5', 'NaN', '9007199254740992']) {
    assert.equal(parseRequest(hash.replace('amount=3000', 'amount=' + value), '1'), null)
  }
  assert.equal(parseRequest(hash, '2'), null)
  assert.equal(parseRequest(hash + '&amount=3', '1'), null)
  assert.equal(parseRequest('#request', '1'), null)
})

test('残高不足、本人への支払い、金額の不一致を拒否する', () => {
  assert.equal(transfer(data, '2', 3001, { ...bill, amount: 3001 }), null)
  assert.equal(transfer(data, '1', 3000, bill), null)
  assert.equal(transfer(data, '2', 2000, bill), null)
})
