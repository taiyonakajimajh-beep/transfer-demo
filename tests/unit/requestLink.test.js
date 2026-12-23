import test from 'node:test'
import assert from 'node:assert/strict'
import { createRequestLink, requestHash } from '../../src/lib/createRequestLink.js'
import { parseRequest, recordRequest, transfer } from '../../src/lib/payment.js'

const users = [{ id: '1', zandaka: 0 }, { id: '2', zandaka: 200000 }]
const base = 'http://localhost:5173/'

// 請求した人が請求リンクを作って記録したところ
function created(amount = 3000, message = 'ランチ代') {
  const draft = parseRequest(new URL(createRequestLink({ amount, message, requesterId: '1' }, base)).hash, users)
  const data = recordRequest({ userTable: users, history: [], requests: [] }, draft, '1')
  return { data, saved: data.requests[0] }
}

test('相手に送るリンクは合言葉だけで、金額・メッセージ・請求者を載せない', () => {
  const { saved } = created()
  const hash = requestHash(saved)
  assert.match(hash, /^#request\?id=[0-9a-f]{24}$/)
  assert.doesNotMatch(hash, /amount|message|requesterId|3000/)
})

test('合言葉のリンクを開くと、記録から金額などを取り出して支払える', () => {
  const { data, saved } = created()
  const bill = parseRequest(requestHash(saved), users, data.requests)
  assert.equal(bill.amount, 3000)
  assert.equal(bill.message, 'ランチ代')
  assert.notEqual(transfer(data, '2', '1', 3000, bill), null)
})

test('知らない合言葉・合言葉を書き換えたリンクは無効', () => {
  const { data, saved } = created()
  assert.equal(parseRequest('#request?id=0123456789abcdef01234567', users, data.requests), null)
  assert.equal(parseRequest(requestHash(saved).slice(0, -1) + 'x', users, data.requests), null)
})

test('これまでの形のリンクで金額を書き換えても、記録の金額で読まれる', () => {
  const { data, saved } = created()
  const params = new URLSearchParams({ amount: '9999', message: '', requesterId: '1', createdAt: saved.createdAt })
  const bill = parseRequest('#request?' + params, users, data.requests)
  assert.equal(bill.amount, 3000)
  // 書き換えた金額では支払えない
  assert.equal(transfer(data, '2', '1', 9999, { ...bill, amount: 9999 }), null)
})

test('記録のない、手で作ったリンクは無効', () => {
  const { data } = created()
  const forged = '#request?amount=40000&message=&requesterId=1&createdAt=2026-12-23T00:00:00.000Z'
  assert.equal(parseRequest(forged, users, data.requests), null)
})

test('上限（5万円）を超える送金・請求リンク・リンクの読み取りは止まる', () => {
  const data = { userTable: users, history: [], requests: [] }
  assert.equal(transfer(data, '2', '1', 120000), null)
  assert.throws(() => createRequestLink({ amount: 120000, requesterId: '1' }, base))
  assert.equal(parseRequest('#request?amount=120000&message=&requesterId=1&createdAt=2026-12-23T00:00:00.000Z', users), null)
  // 上限ちょうどは送れる
  assert.notEqual(transfer(data, '2', '1', 50000), null)
})
