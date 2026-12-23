import test from 'node:test'
import assert from 'node:assert/strict'
import { calculateGroup, createGroup, groupPayment } from '../../src/lib/groupRequest.js'
import { receivedRequestsFor, requestStatusFor, transfer, recordRequest } from '../../src/lib/payment.js'
import { requestHash } from '../../src/lib/createRequestLink.js'

const data = { userTable: ['a', 'b', 'c', 'd', 'e', 'f'].map(id => ({ id, zandaka: 20000 })), history: [] }
const draft = { mode: 'split', input: '18503', ids: ['b', 'c', 'd', 'e'], message: '会費' }

test('割り勘は自分を含め、端数は自分が負担', () => {
  assert.deepEqual(calculateGroup('split', '18503', 4),
    { amount: 3700, total: 18503, target: 14800, mine: 3703, remainder: 3 })
  assert.equal(calculateGroup('split', '18500', 4).mine, 3700)
})

test('一括請求は指定した金額を各人に請求', () => {
  assert.equal(calculateGroup('each', '1200', 3).target, 3600)
  assert.equal(calculateGroup('each', '50000', 2).amount, 50000)
  for (const input of ['0', '50001', '1.5', '-1', '', '1e2']) {
    assert.ok(calculateGroup('each', input, 3).error)
  }
  assert.ok(calculateGroup('split', '4', 4).error)
  assert.ok(calculateGroup('split', '250005', 4).error)
})

test('請求先なし・自分・重複・存在しない相手は登録しない', () => {
  for (const ids of [[], ['a'], ['b', 'b'], ['b', 'x']]) {
    assert.throws(() => createGroup(data, 'a', { ...draft, ids }))
  }
  assert.equal(data.requests, undefined)
})

test('選んだ相手のみ支払えて、二重支払い・金額変更・途中参加を拒否', () => {
  const group = createGroup(data, 'a', draft, 100)
  const [item] = receivedRequestsFor(group, 'b')
  const id = new URLSearchParams(requestHash(item).slice(9)).get('group')
  const bill = groupPayment(group, 'b', id)
  assert.equal(bill.amount, 3700)
  assert.equal(receivedRequestsFor(group, 'f').length, 0)
  assert.equal(groupPayment(group, 'f', id), null)
  assert.equal(recordRequest(group, bill, 'f'), group)
  assert.equal(transfer(group, 'f', 'a', 3700, bill), null)
  assert.equal(transfer(group, 'b', 'a', 1, { ...bill, amount: 1 }), null)
  const next = transfer(group, 'b', 'a', 3700, bill)
  assert.equal(transfer(next, 'b', 'a', 3700, bill), null)
  assert.deepEqual(requestStatusFor(next, 'a')[0].unpaidIds, ['c','d','e'])
  assert.equal(receivedRequestsFor(next, 'b')[0].paid, true)
  const paid = ['c','d','e'].reduce((state, id) => transfer(state, id, 'a', 3700, bill), next)
  assert.equal(paid.userTable[0].zandaka, 34800)
  assert.equal(requestStatusFor(paid, 'a')[0].unpaidIds.length, 0)
  assert.equal(createGroup(group, 'a', draft, 100).requests.length, 2)
  assert.notEqual(createGroup(group, 'a', draft, 100).requests[0].requestId, id)
})

test('割り勘で自分を含めないときは、相手の人数だけで割る（端数だけ自分の負担）', () => {
  assert.deepEqual(calculateGroup('split', '10003', 4, false),
    { amount: 2500, total: 10003, target: 10000, mine: 3, remainder: 3 })
  // 自分を含めるとき（これまでどおり）
  assert.equal(calculateGroup('split', '10000', 4, true).amount, 2000)
  // 一括請求には関係しない
  assert.equal(calculateGroup('each', '1200', 3, false).target, 3600)
  // 記録にも含めたかどうかを残す
  const group = createGroup(data, 'a', { ...draft, input: '10000', includeSelf: false }, 300)
  assert.equal(group.requests[0].amount, 2500)
  assert.equal(group.requests[0].group.includeSelf, false)
  assert.equal(group.requests[0].group.mine, 0)
})
