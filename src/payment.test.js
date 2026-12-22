import test from 'node:test'
import assert from 'node:assert/strict'
import { createRequestLink } from './createRequestLink.js'
import { historyFor, parseRequest, transfer } from './payment.js'

const data = {
  userTable: [{ id: '1', zandaka: 80000 }, { id: '2', zandaka: 3000 }],
  history: [],
}
const hash = new URL(createRequestLink({
  amount: 3000, requesterId: '1', message: '食事 & 飲み物',
}, 'http://localhost:5173/')).hash
const bill = parseRequest(hash, data.userTable)

test('請求リンクから支払い、双方の残高と履歴を更新する', () => {
  assert.equal(bill.message, '食事 & 飲み物')
  const result = transfer(data, '2', '1', 3000, bill)
  assert.deepEqual(result.userTable.map(u => u.zandaka), [83000, 0])
  assert.equal(historyFor(result, '1')[0].type, 'received')
  assert.equal(historyFor(result, '1')[0].partnerId, '2')
  const restored = transfer(result, '1', '2', 3000)
  assert.deepEqual(restored.userTable, data.userTable)
  assert.equal(restored.history[0].type, 'sent')
  assert.equal(transfer(restored, '2', '1', 3000, bill), null)
})

test('不正な金額、別の請求者、重複項目を拒否する', () => {
  for (const value of ['0', '-1', '1.5', 'NaN', '9007199254740992']) {
    assert.equal(parseRequest(hash.replace('amount=3000', 'amount=' + value), data.userTable), null)
  }
  assert.equal(parseRequest(hash.replace('requesterId=1', 'requesterId=99'), data.userTable), null)
  assert.equal(parseRequest(hash + '&amount=3', data.userTable), null)
  assert.equal(parseRequest('#request', data.userTable), null)
})

test('残高不足、本人への支払い、金額の不一致を拒否する', () => {
  assert.equal(transfer(data, '2', '1', 3001, { ...bill, amount: 3001 }), null)
  assert.equal(transfer(data, '1', '1', 3000, bill), null)
  assert.equal(transfer(data, '2', '1', 2000, bill), null)
})

test('支払者には出金を表示し、他人の取引は表示しない', () => {
  const result = transfer(data, '2', '1', 3000, bill)
  assert.equal(historyFor(result, '2')[0].type, 'sent')
  assert.equal(historyFor(result, '2')[0].partnerId, '1')
  assert.deepEqual(historyFor(result, '3'), [])
  const old = { ...data, history: [{ type: 'received', partnerId: '2' }] }
  assert.equal(historyFor(old, '2')[0].type, 'sent')
})
