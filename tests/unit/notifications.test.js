import test from 'node:test'
import assert from 'node:assert/strict'
import { countUnread, notificationsFor, visibleUnpaidRequests, dismissRequest } from '../../src/lib/notifications.js'
import { createGroup, groupPayment } from '../../src/lib/groupRequest.js'
import { recordRequest, requestStatusFor, transfer } from '../../src/lib/payment.js'
import { requestCompletion } from '../../src/lib/requestStatus.js'
import { sendRequest } from '../../src/lib/directRequest.js'
import { updateCollection } from '../../src/lib/collection.js'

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
  assert.match(completion.body, /会費\n2人から合計2,000円/)
  assert.ok(receipts.every(item => item.id.startsWith('received:')))
  assert.deepEqual(notificationsFor(paid, 'b'), [])
  assert.deepEqual(notificationsFor(paid, 'c'), [])
  const seen = receipts.map(item => item.id)
  assert.equal(countUnread(notices, seen), 1)
  assert.equal(countUnread(notificationsFor(paid, 'a'), [...seen, completion.id]), 0)
})

test('一部回収した割り勘は手動終了の時刻で未回収額を請求者だけに通知する', () => {
  const first = pay(createGroup(accounts, 'a', split), 'b')
  assert.equal(requestCompletion(requestStatusFor(first, 'a')[0]), null)
  const id = first.requests[0].requestId
  const now = Date.parse(first.history[0].date) + 1000
  const ended = updateCollection(first, 'a', id, 'complete', ['c'], now)
  assert.equal(requestCompletion(requestStatusFor(ended, 'a')[0]), 'split-ended')
  const [notice, ...receipts] = notificationsFor(ended, 'a')
  assert.equal(notice.date, new Date(now).toISOString())
  assert.match(notice.title, /手動で終了/)
  assert.match(notice.body, /会費\n回収済み 1,000円.*未回収 1人分 1,000円/)
  assert.deepEqual(receipts, notificationsFor(first, 'a'))
  assert.equal(countUnread(notificationsFor(ended, 'a'), [notice.id]), 1)
  assert.deepEqual(notificationsFor(ended, 'c'), [])
})

test('誰も支払っていなくても割り勘の手動終了を通知する', () => {
  const group = createGroup(accounts, 'a', split)
  const ended = updateCollection(group, 'a', group.requests[0].requestId, 'complete', split.ids)
  const notices = notificationsFor(ended, 'a')
  assert.equal(notices.length, 1)
  assert.match(notices[0].body, /回収済み 0円.*未回収 2人分 2,000円/)
  assert.equal(ended.history.length, 0)
})

for (const kind of ['宛先指定', 'リンク']) {
  test(kind + 'の個別請求は入金時に完了し、入金通知と重複せず既読を引き継ぐ', () => {
    const draft = { requesterId: 'a', amount: 1500, message: '昼食' }
    const sent = kind === '宛先指定'
      ? sendRequest(accounts, { ...draft, toId: 'b' }, 'https://example.com/')
      : recordRequest(accounts, { ...draft, requestId: 'a:100', createdAt: new Date(100).toISOString() }, 'b')
    assert.equal(requestCompletion(requestStatusFor(sent, 'a')[0]), null)
    assert.deepEqual(notificationsFor(sent, 'a'), [])
    const paid = transfer(sent, 'b', 'a', 1500, sent.requests[0])
    assert.equal(requestCompletion(requestStatusFor(paid, 'a')[0]), 'individual-paid')
    const notices = notificationsFor(paid, 'a')
    assert.equal(notices.length, 1)
    assert.equal(notices[0].date, paid.history[0].date)
    assert.match(notices[0].title, /個別請求の支払いが完了/)
    assert.match(notices[0].body, /bさんから1,500円.*昼食/)
    assert.equal(countUnread(notices, ['received:' + paid.history[0].id]), 0)
    assert.deepEqual(notificationsFor(paid, 'b'), [])
  })
}

test('一括請求は全員入金後も一覧に残し、個別の入金通知だけを出す', () => {
  const batch = createGroup(accounts, 'a', { ...split, mode: 'each' })
  const paid = pay(pay(batch, 'b'), 'c')
  assert.equal(requestCompletion(requestStatusFor(paid, 'a')[0]), null)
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

test('既読を足すとき、今お知らせに出ていない古い既読の記録は片付ける', async () => {
  const { mergeSeenIds, countUnread } = await import('../../src/lib/notifications.js')
  // 既読の記録に、もう出ていない old-1・old-2 が残っている
  const before = ['old-1', 'a', 'old-2']
  const current = ['a', 'b', 'c']
  const next = mergeSeenIds(before, ['b'], current)
  assert.deepEqual(next, ['a', 'b'])
  // 片付けても、今出ているお知らせの未読の数は変わらない（c だけ未読）
  assert.equal(countUnread(current.map(id => ({ id })), next), 1)
  // currentIds を渡さないときは、これまでどおり足すだけ
  assert.deepEqual(mergeSeenIds(before, ['b']), ['old-1', 'a', 'old-2', 'b'])
})

test('既読を削除すると、消したお知らせだけが一覧から除かれる', async () => {
  const { withoutDeleted, countUnread, mergeSeenIds } = await import('../../src/lib/notifications.js')
  const list = [{ id: 'a' }, { id: 'b' }, { id: 'c' }]
  const seen = ['a', 'b']
  // 既読（a・b）だけを消す。未読の c は残る
  const deleted = mergeSeenIds([], list.filter(item => seen.includes(item.id)).map(item => item.id), list.map(item => item.id))
  const shown = withoutDeleted(list, deleted)
  assert.deepEqual(shown.map(item => item.id), ['c'])
  assert.equal(countUnread(shown, seen), 1)
  // もう作られないお知らせの削除記録は片付く
  assert.deepEqual(mergeSeenIds(['old', 'a'], [], ['a', 'c']), ['a'])
})
