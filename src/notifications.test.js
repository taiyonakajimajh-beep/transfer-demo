import test from 'node:test'
import assert from 'node:assert/strict'
import { countUnread, notificationsFor, visibleUnpaidRequests, dismissRequest } from './notifications.js'
import { createGroup, groupPayment } from './groupRequest.js'
import { transfer } from './payment.js'
import { updateCollection } from './collection.js'

const accounts = {
  userTable: ['a', 'b', 'c'].map(id => ({ id, name: id, zandaka: 10000 })),
  history: [],
}
const split = { mode: 'split', input: '3001', ids: ['b', 'c'], message: '会費' }

function pay(data, payer) {
  const bill = groupPayment(data, payer, data.requests[0].requestId)
  return transfer(data, payer, 'a', bill.amount, bill)
}

test('最後の入金で請求者だけに割り勘完了を1件通知し、既読状態を保つ', () => {
  const first = pay(createGroup(accounts, 'a', split), 'b')
  assert.equal(notificationsFor(first, 'a').length, 1)
  const paid = pay(first, 'c')
  const notices = notificationsFor(paid, 'a')
  assert.equal(notices.length, 3)
  const [completion, ...receipts] = notices
  assert.equal(completion.id, 'split-completed:' + paid.requests[0].requestId)
  assert.equal(completion.date, paid.history[0].date)
  assert.match(completion.title, /全員分完了/)
  assert.match(completion.body, /会費.*2人から合計2,000円/)
  assert.ok(receipts.every(item => item.id.startsWith('received:')))
  assert.deepEqual(notificationsFor(paid, 'b'), [])
  assert.deepEqual(notificationsFor(paid, 'c'), [])
  const seen = receipts.map(item => item.id)
  assert.equal(countUnread(notices, seen), 1)
  assert.equal(countUnread(notificationsFor(paid, 'a'), [...seen, completion.id]), 0)
})

test('割り勘の手動終了と一括請求の全員入金では個別の入金通知だけを残す', () => {
  const first = pay(createGroup(accounts, 'a', split), 'b')
  const ended = updateCollection(first, 'a', first.requests[0].requestId, 'complete', ['c'])
  assert.deepEqual(notificationsFor(ended, 'a'), notificationsFor(first, 'a'))
  const batch = createGroup(accounts, 'a', { ...split, mode: 'each' })
  const paid = pay(pay(batch, 'b'), 'c')
  assert.equal(notificationsFor(paid, 'a').length, 2)
})

test('一覧からの削除は対象の口座と請求だけに反映し、元の請求も履歴も変更しない', () => {
  const saved = new Map()
  const storage = { getItem: key => saved.get(key), setItem: (key, value) => saved.set(key, value) }
  const data = {
    history: [{ requestId: 'paid', ownerId: 'b' }],
    requests: ['group:1', 'other', 'paid'].map(requestId => ({
      requestId, requesterId: 'a', receivedBy: ['b', 'c'], createdAt: '2026-12-23',
    })),
  }
  const before = JSON.stringify(data)
  const ids = user => visibleUnpaidRequests(data, user, storage).map(item => item.requestId)
  assert.deepEqual(ids('b'), ['group:1', 'other'])
  assert.equal(dismissRequest('b', 'group:1', storage), true)
  assert.deepEqual(ids('b'), ['other'])
  // 別の人が支払い済みの通常リンクは、削除操作に関係なく表示しない。
  assert.deepEqual(ids('c'), ['group:1', 'other'])
  assert.equal(JSON.stringify(data), before)
})

test('削除の保存に失敗したときは成功扱いにしない', () => {
  const storage = { getItem: () => null, setItem: () => { throw new Error('容量不足') } }
  assert.equal(dismissRequest('b', 'x', storage), false)
})

const list = [
  { id: 'a', date: '2026-12-22T10:00:00+09:00', title: 'A' },
  { id: 'b', date: '2026-12-22T12:00:00+09:00', title: 'B' },
]

test('一度も見ていなければ、すべて未読', () => {
  assert.equal(countUnread(list, []), 2)
})

test('既読にした id のお知らせだけを未読から外す', () => {
  assert.equal(countUnread(list, ['b']), 1)
  assert.equal(countUnread(list, ['a', 'b']), 0)
})

test('あとから届いた古い日付のお知らせも、見ていなければ未読になる', () => {
  // 'b' だけ既読の状態で、それより古い日付の 'old' が新しく届いた
  const withOld = [...list, { id: 'old', date: '2026-12-20T09:00:00+09:00', title: '古い日付' }]
  assert.equal(countUnread(withOld, ['a', 'b']), 1)
})

test('送金を受け取ったらお知らせになる（請求への支払いはその旨も出す）', () => {
  const data = {
    userTable: [{ id: '1', name: '青山 そら' }, { id: '2', name: '桜井 花' }],
    requests: [],
    history: [
      { id: 1, date: '2026-12-22T10:00:00+09:00', type: 'sent', amount: 2000, ownerId: '2', partnerId: '1' },
      { id: 2, date: '2026-12-22T11:00:00+09:00', type: 'sent', amount: 3000, ownerId: '2', partnerId: '1', requestId: '1:1', message: '飲み会代' },
    ],
  }
  const list = notificationsFor(data, '1')
  assert.deepEqual(list.map(item => [item.title, item.body]), [
    ['桜井 花さんから3,000円を受け取りました', '請求への支払い：飲み会代'],
    ['桜井 花さんから2,000円を受け取りました', ''],
  ])
  // 送った側（桜井さん）には出ない
  assert.equal(notificationsFor(data, '2').length, 0)
})
