import test from 'node:test'
import assert from 'node:assert/strict'
import { createGroup, groupPayment, cancelBatchRequest } from '../../src/lib/groupRequest.js'
import { requestStatusFor, transfer, receivedRequestsFor } from '../../src/lib/payment.js'
import { requestStatus } from '../../src/lib/requestStatus.js'
import { visibleUnpaidRequests, dismissRequest, inboxKey } from '../../src/lib/notifications.js'
import { updateCollection } from '../../src/lib/collection.js'

const db = { userTable: ['a','b','c','d','e'].map(id => ({ id, zandaka: 20000 })), history: [] }
const draft = { mode: 'split', input: '4003', ids: ['b','c','d'], message: '会費' }
const initial = createGroup(db, 'a', draft, 100)
const id = initial.requests[0].requestId
const report = data => requestStatusFor(data, 'a')[0]
const pay = (data, person) => transfer(data, person, 'a', 1000, groupPayment(initial, person, id))
const update = (data, action, ids) => updateCollection(data, 'a', id, action, ids, 500)
const paid = pay(initial, 'b')

test('途中で割り勘全体を終了しても、入金・残高・履歴を増やさない', () => {
  const ended = update(paid, 'complete', ['c','d'])
  assert.deepEqual(report(ended).completedIds, ['c','d'])
  assert.deepEqual(report(ended).unpaidIds, [])
  assert.equal(report(ended).payments.length, 1)
  assert.equal(requestStatus(report(ended)).label, '手動終了')
  assert.equal(ended.history, paid.history)
  assert.equal(ended.userTable, paid.userTable)
  assert.deepEqual(receivedRequestsFor(ended, 'c'), [])
  assert.equal(groupPayment(ended, 'c', id), null)
  assert.equal(pay(ended, 'c'), null)
  assert.equal(update(ended, 'remind', ['d']), null)
  assert.equal(update(ended, 'complete', ['c','d']), null)
})

test('全員未払いでも終了でき、個別完了や確認中に状況が変わった場合は拒否する', () => {
  assert.equal(update(initial, 'complete', ['b']), null)
  assert.equal(update(paid, 'complete', draft.ids), null)
  const ended = update(initial, 'complete', draft.ids)
  assert.equal(ended.history.length, 0)
  assert.equal(report(ended).completedIds.length, 3)
  assert.equal(requestStatus(report(ended)).key, 'closed')
})

test('再請求は同一ID。選んだ未払いの相手にだけ表示し、何度送っても支払えるのは1回', () => {
  const sent = update(paid, 'remind', ['c'])
  assert.equal(sent.requests.length, 1)
  assert.equal(sent.requests[0].requestId, id)
  assert.equal(sent.requests[0].amount, 1000)
  assert.equal(sent.requests[0].message, '会費')
  assert.deepEqual(report(sent).unpaidIds, ['c','d'])
  assert.equal(sent.history, paid.history)
  assert.equal(sent.userTable, paid.userTable)
  assert.equal(receivedRequestsFor(sent, 'c')[0].remindedAt, new Date(500).toISOString())
  assert.equal(receivedRequestsFor(sent, 'd')[0].remindedAt, undefined)
  const again = updateCollection(sent, 'a', id, 'remind', ['c'], 600)
  assert.equal(receivedRequestsFor(again, 'c').length, 1)
  const next = pay(again, 'c')
  assert.equal(pay(next, 'c'), null)
  assert.equal(update(next, 'remind', ['c']), null)
})

test('対象外の人・空・重複・他人からの更新・支払い済みは拒否する', () => {
  for (const ids of [[], ['b'], ['c','c'], ['a'], ['c','e'], ['c','b']]) {
    assert.equal(update(paid, 'remind', ids), null)
  }
  assert.equal(updateCollection(initial, 'b', id, 'complete', draft.ids), null)
  assert.equal(updateCollection(initial, 'b', id, 'remind', ['c']), null)
  assert.equal(update({ ...initial, requests: [{...initial.requests[0], group: undefined}] }, 'remind', ['b']), null)
})

test('一括請求は再請求だけ。断った人と入金済みの人は対象外', () => {
  const batch = createGroup(db, 'a', { ...draft, mode: 'each', input: '1000' }, 100)
  const state = cancelBatchRequest(pay(batch, 'b'), 'c', id)
  assert.equal(update(state, 'complete', ['d']), null)
  assert.equal(update(state, 'remind', ['b']), null)
  assert.equal(update(state, 'remind', ['c']), null)
  assert.deepEqual(report(update(state, 'remind', ['d'])).unpaidIds, ['d'])
})

test('未払いの割り勘を再送すると一覧の先頭に1件だけ出て、再度非表示にできる', () => {
  const saved = new Map()
  const storage = { getItem: k => saved.get(k), setItem: (k,v) => saved.set(k,v) }
  const more = createGroup(initial, 'a', draft, 200)
  const list = data => visibleUnpaidRequests(data, 'c', storage)
  dismissRequest('c', id, storage)
  assert.equal(list(more).length, 1)
  const sent = update(more, 'remind', ['c'])
  assert.equal(list(sent).length, 2)
  assert.equal(list(sent)[0].requestId, id)
  dismissRequest('c', inboxKey(list(sent)[0]), storage)
  assert.equal(list(sent).length, 1)
})
