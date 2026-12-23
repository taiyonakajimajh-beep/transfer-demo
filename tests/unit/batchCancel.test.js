import test from 'node:test'
import assert from 'node:assert/strict'
import { createGroup, cancelBatchRequest, groupPayment } from '../../src/lib/groupRequest.js'
import { transfer, requestStatusFor, receivedRequestsFor } from '../../src/lib/payment.js'
import { requestStatus } from '../../src/lib/requestStatus.js'
import { hiddenBatchRequests, visibleUnpaidRequests } from '../../src/lib/notifications.js'

const initial = { userTable: ['a','b','c','d','e'].map(id => ({ id, zandaka: 10000 })), history: [] }
const draft = { mode: 'each', input: '1200', ids: ['b','c','d'], message: '会費' }
const data = createGroup(initial, 'a', draft, 1000)
const id = data.requests[0].requestId
const status = state => requestStatusFor(state, 'a')[0]

test('キャンセルした人は未払いから外れ、他の人の金額・残高・履歴は変わらない', () => {
  const next = cancelBatchRequest(data, 'b', id)
  assert.deepEqual(status(next).cancelledIds, ['b'])
  assert.deepEqual(status(next).unpaidIds, ['c', 'd'])
  assert.deepEqual(receivedRequestsFor(next, 'b'), [])
  assert.equal(receivedRequestsFor(next, 'c')[0].amount, 1200)
  assert.equal(next.userTable, data.userTable)
  assert.equal(next.history, data.history)
  assert.equal(data.requests[0].cancelledIds, undefined)
  assert.equal(cancelBatchRequest(next, 'b', id), null)
})

test('先に断れば開いていた画面からも支払えず、先に支払えば断れない', () => {
  const bill = groupPayment(data, 'b', id)
  const declined = cancelBatchRequest(data, 'b', id)
  assert.equal(groupPayment(declined, 'b', id), null)
  assert.equal(transfer(declined, 'b', 'a', 1200, bill), null)
  const paid = transfer(data, 'b', 'a', 1200, bill)
  assert.equal(cancelBatchRequest(paid, 'b', id), null)
  const next = cancelBatchRequest(paid, 'c', id)
  assert.equal(requestStatus(status(next)).key, 'partial')
  assert.deepEqual(status(next).unpaidIds, ['d'])
  const closed = transfer(next, 'd', 'a', 1200, groupPayment(next, 'd', id))
  assert.equal(requestStatus(status(closed)).key, 'closed')
  assert.deepEqual(status(closed).unpaidIds, [])
  assert.equal(closed.history.length, 2)
})

test('全員が断ったときは支払い済みや支払い待ちと区別する', () => {
  const result = draft.ids.reduce((state, user) => cancelBatchRequest(state, user, id), data)
  assert.deepEqual(status(result).unpaidIds, [])
  assert.equal(requestStatus(status(result)).key, 'cancelled')
  assert.equal(result.history.length, 0)
})

test('割り勘・通常請求・請求者本人・宛先以外には適用しない', () => {
  const split = createGroup(initial, 'a', { ...draft, mode: 'split' }, 1000)
  const direct = { ...data, requests: [{ ...data.requests[0], group: undefined }] }
  assert.equal(cancelBatchRequest(split, 'b', id), null)
  assert.equal(cancelBatchRequest(direct, 'b', id), null)
  assert.equal(cancelBatchRequest(data, 'a', id), null)
  assert.equal(cancelBatchRequest(data, 'e', id), null)
  assert.equal(cancelBatchRequest(data, 'b', 'unknown'), null)
})

test('以前非表示にした一括請求は明示的に断るまで未払い。別の請求は残す', () => {
  const storage = { getItem: () => JSON.stringify([id]) }
  const more = createGroup(data, 'a', draft, 2000)
  assert.equal(hiddenBatchRequests(more, 'b', storage).length, 1)
  assert.equal(visibleUnpaidRequests(more, 'b', storage).length, 1)
  const next = cancelBatchRequest(more, 'b', id)
  assert.deepEqual(hiddenBatchRequests(next, 'b', storage), [])
  assert.equal(receivedRequestsFor(next, 'b').length, 1)
  assert.equal(requestStatusFor(next, 'a')[0].unpaidIds.length, 3)
})
