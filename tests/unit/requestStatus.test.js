import test from 'node:test'
import assert from 'node:assert/strict'
import { requestStatus } from '../../src/lib/requestStatus.js'

const pay = ownerId => ({ ownerId, amount: 1000 })

test('届いた人が全員払っていれば「支払い済み」', () => {
  assert.equal(requestStatus({ payments: [pay('2')], unpaidIds: [] }).key, 'paid')
})

test('払った人と払っていない人がいれば「一部支払い済み」', () => {
  assert.equal(requestStatus({ payments: [pay('2')], unpaidIds: ['3'] }).key, 'partial')
})

test('届いているのに誰も払っていなければ「未払い」', () => {
  assert.equal(requestStatus({ payments: [], unpaidIds: ['2'] }).key, 'unpaid')
})

test('まだ誰にも届いていなければ「支払い待ち」', () => {
  const status = requestStatus({ payments: [], unpaidIds: [] })
  assert.equal(status.key, 'waiting')
  assert.equal(status.label, '支払い待ち')
})

test('一覧から削除すると hidden が付き、記録そのものは残る', async () => {
  const { hideRequest } = await import('../../src/lib/requestStatus.js')
  const data = { requests: [{ requestId: '1:100', requesterId: '1' }, { requestId: '1:200', requesterId: '1' }] }
  const next = hideRequest(data, '1:100', '1')
  assert.equal(next.requests.length, 2)
  assert.equal(next.requests[0].hidden, true)
  assert.equal(next.requests[1].hidden, undefined)
})

test('ほかの人の請求は一覧から削除できない', async () => {
  const { hideRequest } = await import('../../src/lib/requestStatus.js')
  const data = { requests: [{ requestId: '2:100', requesterId: '2' }] }
  assert.equal(hideRequest(data, '2:100', '1'), data)
})

test('取り消した請求は支払えず、相手の「届いた請求」からも消える', async () => {
  const { cancelRequest, isCancelled } = await import('../../src/lib/requestStatus.js')
  const { createRequestLink } = await import('../../src/lib/createRequestLink.js')
  const { parseRequest, receivedRequestsFor, recordRequest, transfer } = await import('../../src/lib/payment.js')
  const users = [{ id: '1', zandaka: 0 }, { id: '2', zandaka: 5000 }]
  const bill = parseRequest(new URL(createRequestLink({ amount: 1000, requesterId: '1' }, 'http://x/')).hash, users)
  let data = { userTable: users, history: [], requests: [] }
  data = recordRequest(data, bill, '1')   // 請求した人が記録
  data = recordRequest(data, bill, '2')   // 相手がリンクを開いた
  assert.equal(receivedRequestsFor(data, '2').length, 1)

  // ほかの人は取り消せない
  assert.equal(cancelRequest(data, bill.requestId, '2'), data)

  const cancelled = cancelRequest(data, bill.requestId, '1')
  assert.equal(isCancelled(cancelled, bill.requestId), true)
  assert.equal(cancelled.requests[0].hidden, true)
  assert.equal(transfer(cancelled, '2', '1', 1000, bill), null)
  assert.equal(receivedRequestsFor(cancelled, '2').length, 0)
  // 取り消す前なら支払える
  assert.notEqual(transfer(data, '2', '1', 1000, bill), null)
})
