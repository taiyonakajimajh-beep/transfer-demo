import test from 'node:test'
import assert from 'node:assert/strict'
import { requestHash, sendRequest } from './directRequest.js'
import { notificationsFor } from './notifications.js'
import { parseRequest, requestStatusFor, transfer } from './payment.js'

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
  assert.deepEqual(requestStatusFor(next, '1')[0].unpaidIds, ['2'])
})

test('宛先の人のお知らせに届き、押すと開く支払い画面は同じ請求になる', () => {
  const next = sendRequest(data(), { requesterId: '1', toId: '2', amount: '3000', message: 'ランチ代' }, base)
  const notice = notificationsFor(next, '2').find(item => item.id.startsWith('request:'))
  assert.equal(notice.title, '青山 そらさんから3,000円の請求が届きました')
  assert.equal(notice.body, 'ランチ代')
  assert.equal(notice.paid, false)

  const bill = parseRequest(notice.action, next.userTable)
  assert.equal(bill.requestId, next.requests[0].requestId)

  // 支払うと「支払い済み」になる
  const paid = transfer(next, '2', '1', 3000, bill)
  assert.equal(notificationsFor(paid, '2').find(item => item.id === notice.id).paid, true)
})

test('請求した本人には、その請求のお知らせは届かない', () => {
  const next = sendRequest(data(), { requesterId: '1', toId: '2', amount: '3000' }, base)
  assert.equal(notificationsFor(next, '1').some(item => item.id.startsWith('request:')), false)
})

test('自分あてや存在しない相手には送れず、金額が不正ならエラーになる', () => {
  assert.equal(sendRequest(data(), { requesterId: '1', toId: '1', amount: '3000' }, base), null)
  assert.equal(sendRequest(data(), { requesterId: '1', toId: '9', amount: '3000' }, base), null)
  assert.throws(() => sendRequest(data(), { requesterId: '1', toId: '2', amount: '0' }, base))
})

test('requestHash は記録した請求から支払い画面の形を作る', () => {
  const next = sendRequest(data(), { requesterId: '1', toId: '2', amount: '1500' }, base)
  assert.match(requestHash(next.requests[0]), /^#request\?amount=1500&message=&requesterId=1&createdAt=/)
})
