import test from 'node:test'
import assert from 'node:assert/strict'
import { paymentFor, parseRequest, recordRequest, requestStatusFor, transfer } from '../../src/lib/payment.js'
import { createGroup, groupPayment } from '../../src/lib/groupRequest.js'
import { notificationsFor, visibleUnpaidRequests } from '../../src/lib/notifications.js'
import { requestStatus } from '../../src/lib/requestStatus.js'

const data = {
  userTable: ['a', 'b', 'c', 'd'].map(id => ({ id, zandaka: 10000 })),
  history: [],
}
const bill = parseRequest('#request?requesterId=a&amount=1200&createdAt=2026-12-23T10:00:00Z', data.userTable)
const opened = recordRequest(recordRequest(data, bill, 'b'), bill, 'c')
const storage = { getItem: () => null }
const inbox = (state, id) => visibleUnpaidRequests(state, id, storage)

test('先に開いた人より先に支払いを完了した人だけが引き落とされる', () => {
  assert.equal(inbox(opened, 'b').length, 1)
  assert.equal(inbox(opened, 'c').length, 1)
  const paid = transfer(opened, 'c', 'a', 1200, bill)
  assert.equal(paymentFor(paid, bill.requestId, 'b').ownerId, 'c')
  assert.equal(transfer(paid, 'b', 'a', 1200, bill), null)
  assert.equal(transfer(paid, 'c', 'a', 1200, bill), null)
  assert.deepEqual(paid.userTable.map(u => u.zandaka), [11200, 10000, 8800, 10000])
  assert.equal(paid.history.length, 1)
  assert.deepEqual(inbox(paid, 'b'), [])
  assert.deepEqual(inbox(paid, 'c'), [])
  assert.equal(notificationsFor(paid, 'a').length, 1)
  assert.deepEqual(notificationsFor(paid, 'b'), [])
  const [status] = requestStatusFor(paid, 'a')
  assert.deepEqual(status.unpaidIds, [])
  assert.equal(requestStatus(status).key, 'paid')
})

test('後から開いた人には請求も通知も追加しない。履歴だけの既存データでも再決済できない', () => {
  const paid = transfer(opened, 'b', 'a', 1200, bill)
  for (const state of [paid, { ...paid, requests: [] }]) {
    assert.equal(recordRequest(state, bill, 'd'), state)
    assert.equal(transfer(state, 'd', 'a', 1200, bill), null)
    assert.deepEqual(inbox(state, 'd'), [])
    assert.deepEqual(notificationsFor(state, 'd'), [])
  }
})

test('同額の別リンク・通常送金には影響しない', () => {
  const paid = transfer(opened, 'b', 'a', 1200, bill)
  const next = parseRequest('#request?requesterId=a&amount=1200&createdAt=2026-12-23T10:01:00Z', data.userTable)
  const other = recordRequest(paid, next, 'c')
  assert.deepEqual(inbox(other, 'c').map(r => r.requestId), [next.requestId])
  assert.ok(transfer(other, 'c', 'a', 1200, next))
  assert.ok(transfer(other, 'c', 'a', 1200))
})

for (const mode of ['split', 'each']) {
  test(mode + ' は他の参加者の未払い通知を残し、各自1回だけ支払える', () => {
    const group = createGroup(data, 'a', { mode, input: '3600', ids: ['b', 'c'], message: '' })
    const id = group.requests[0].requestId
    const item = groupPayment(group, 'b', id)
    const first = transfer(group, 'b', 'a', item.amount, item)
    assert.deepEqual(inbox(first, 'b'), [])
    assert.equal(inbox(first, 'c').length, 1)
    assert.equal(transfer(first, 'b', 'a', item.amount, item), null)
    const second = transfer(first, 'c', 'a', item.amount, groupPayment(first, 'c', id))
    assert.equal(second.history.length, 2)
    assert.deepEqual(inbox(second, 'c'), [])
  })
}
