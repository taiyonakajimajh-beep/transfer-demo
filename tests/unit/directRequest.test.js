import test from 'node:test'
import assert from 'node:assert/strict'
import { sendRequest } from '../../src/lib/directRequest.js'
import { requestStatusFor } from '../../src/lib/payment.js'

const base = 'http://localhost:5173/'
const data = () => ({
  userTable: [
    { id: '1', name: '青山 そら', zandaka: 80000 },
    { id: '2', name: '桜井 花', zandaka: 30000 },
  ],
  history: [],
  requests: [],
})

test('相手を指定した請求は、宛先付きで記録され、請求状況では未払いになる', () => {
  const next = sendRequest(data(), { requesterId: '1', toId: '2', amount: '3000', message: 'ランチ代' }, base)
  assert.equal(next.requests.length, 1)
  assert.equal(next.requests[0].toId, '2')
  assert.equal(next.requests[0].amount, 3000)
  assert.equal(next.requests[0].message, 'ランチ代')
  assert.deepEqual(requestStatusFor(next, '1')[0].unpaidIds, ['2'])
})

test('自分あてや存在しない相手には送れず、金額が不正ならエラーになる', () => {
  assert.equal(sendRequest(data(), { requesterId: '1', toId: '1', amount: '3000' }, base), null)
  assert.equal(sendRequest(data(), { requesterId: '1', toId: '9', amount: '3000' }, base), null)
  assert.throws(() => sendRequest(data(), { requesterId: '1', toId: '2', amount: '0' }, base))
})
