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
