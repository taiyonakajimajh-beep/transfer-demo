import test from 'node:test'
import assert from 'node:assert/strict'
import { countUnread, notificationsFor } from './notifications.js'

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
