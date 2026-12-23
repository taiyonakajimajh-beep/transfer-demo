import test from 'node:test'
import assert from 'node:assert/strict'
import { requestStatus } from './requestStatus.js'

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
  const { hideRequest } = await import('./requestStatus.js')
  const data = { requests: [{ requestId: '1:100', requesterId: '1' }, { requestId: '1:200', requesterId: '1' }] }
  const next = hideRequest(data, '1:100', '1')
  assert.equal(next.requests.length, 2)
  assert.equal(next.requests[0].hidden, true)
  assert.equal(next.requests[1].hidden, undefined)
})

test('ほかの人の請求は一覧から削除できない', async () => {
  const { hideRequest } = await import('./requestStatus.js')
  const data = { requests: [{ requestId: '2:100', requesterId: '2' }] }
  assert.equal(hideRequest(data, '2:100', '1'), data)
})
