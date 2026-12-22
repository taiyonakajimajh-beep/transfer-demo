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

// TODO: ダミー通知を消すときは、このテストも消す
test('ダミー通知は、自分以外の2人からの請求として新しい順に2件出る', () => {
  const data = {
    userTable: [{ id: '1', name: '青山 そら' }, { id: '2', name: '桜井 花' }, { id: '3', name: '高橋 陸' }],
    history: [],
    requests: [],
  }
  const list = notificationsFor(data, '1')
  assert.equal(list.length, 2)
  assert.equal(list[0].title, '桜井 花さんから3,000円の請求が届きました')
  assert.equal(list[1].title, '高橋 陸さんから1,500円の請求が届きました')
})
