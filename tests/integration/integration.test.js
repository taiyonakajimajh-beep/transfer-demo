import test from 'node:test'
import assert from 'node:assert/strict'
import { normalizeDigits } from '../../src/lib/digits.js'
import { addRecipient, findRecipient, restoreAccounts } from '../../src/lib/recipients.js'
import { createRequestLink } from '../../src/lib/createRequestLink.js'
import { sendRequest } from '../../src/lib/directRequest.js'
import { cancelBatchRequest, createGroup, groupPayment } from '../../src/lib/groupRequest.js'
import { updateCollection } from '../../src/lib/collection.js'
import { cancelRequest, requestStatus } from '../../src/lib/requestStatus.js'
import {
  countUnread, dismissRequest, notificationsFor, readSeenIds, saveSeenIds, visibleUnpaidRequests,
} from '../../src/lib/notifications.js'
import {
  historyFor, parseRequest, paymentFor, receivedRequestsFor, recordRequest, requestStatusFor, transfer,
} from '../../src/lib/payment.js'

// 各テストで独立した口座を使う。ブラウザの保存データには触れない。
function accounts() {
  return {
    userTable: [
      { id: 'a', name: '青山', kozaBango: '0123456', zandaka: 80000, recipientIds: [] },
      { id: 'b', name: '桜井', kozaBango: '0234567', zandaka: 30000, recipientIds: [] },
      { id: 'c', name: '森', kozaBango: '0345678', zandaka: 10000, recipientIds: [] },
    ],
    history: [],
    requests: [],
  }
}

const baseUrl = 'http://localhost:5173/'
const balances = data => data.userTable.map(user => user.zandaka)
const status = data => requestStatus(requestStatusFor(data, 'a')[0]).key

const lookup = (data, number) => findRecipient(data.userTable, data.userTable[0], number)
const restore = data => restoreAccounts(JSON.parse(JSON.stringify(data)), accounts().userTable)
const send = () => transfer(accounts(), 'a', 'b', 3000, null, '昼食代')

function linkRequest(message = '') {
  const link = createRequestLink({ requesterId: 'a', amount: '3000', message }, baseUrl)
  return parseRequest(new URL(link).hash, accounts().userTable)
}

function direct(amount = '3000') {
  return sendRequest(accounts(), { requesterId: 'a', toId: 'b', amount, message: '昼食代' }, baseUrl)
}

function pay(data, id = 'b') {
  const bill = data.requests[0]
  const request = bill.group ? groupPayment(data, id, bill.requestId) : bill
  assert.ok(request)
  return transfer(data, id, request.requesterId, request.amount, request)
}

function group(mode = 'split') {
  return createGroup(accounts(), 'a', {
    mode, input: '9000', ids: ['b', 'c'], message: '会費',
  })
}

function memoryStorage() {
  const items = new Map()
  return {
    getItem: key => items.get(key) ?? null,
    setItem: (key, value) => items.set(key, value),
  }
}

// 入力・送金相手管理
test('01 数字変換 → 口座検索：先頭のゼロを含む全角番号で検索できる', () => {
  const result = lookup(accounts(), normalizeDigits('０２３４５６７'))
  assert.equal(result.person.id, 'b')
  assert.equal(result.registered, false)
})

test('02 数字変換 → 口座検索：存在しない番号では相手を返さない', () => {
  const result = lookup(accounts(), normalizeDigits('９９９９９９９'))
  assert.ok(result.error)
  assert.equal(result.person, undefined)
})

test('03 口座検索 → 登録：検索した相手だけを本人の一覧に追加する', () => {
  const data = accounts()
  const { person } = lookup(data, '0234567')
  const added = addRecipient(data, 'a', person.id)
  assert.deepEqual(added.userTable.map(user => user.recipientIds), [['b'], [], []])
})

test('04 登録 → 口座検索：登録済みと判定される', () => {
  assert.equal(lookup(addRecipient(accounts(), 'a', 'b'), '0234567').registered, true)
})

test('05 登録 → データ復元：送金相手が保持される', () => {
  const saved = restore(addRecipient(accounts(), 'a', 'c'))
  assert.deepEqual(saved.userTable[0].recipientIds, ['c'])
})

// 通常送金
test('06 数字変換 → 送金：全角・半角混在の金額だけ双方の残高が変わる', () => {
  const sent = transfer(accounts(), 'a', 'b', Number(normalizeDigits('３0００')))
  assert.deepEqual(balances(sent), [77000, 33000, 10000])
})

test('07 送金 → 送金者履歴：出金先、金額、コメントが一致する', () => {
  const [item] = historyFor(send(), 'a')
  assert.deepEqual([item.type, item.partnerId, item.amount, item.message], ['sent', 'b', 3000, '昼食代'])
})

test('08 送金 → 受取人履歴：同じ取引が入金になり、第三者には見えない', () => {
  const data = send()
  const [item] = historyFor(data, 'b')
  assert.deepEqual([item.type, item.partnerId, item.amount], ['received', 'a', 3000])
  assert.equal(item.id, historyFor(data, 'a')[0].id)
  assert.deepEqual(historyFor(data, 'c'), [])
})

test('09 送金 → 通知生成：受取人だけに送金者名と金額が届く', () => {
  const data = send()
  const notices = notificationsFor(data, 'b')
  assert.equal(notices.length, 1)
  assert.match(notices[0].title, /青山.*3,000円/)
  assert.deepEqual(notificationsFor(data, 'a'), [])
  assert.deepEqual(notificationsFor(data, 'c'), [])
})

test('10 送金 → データ復元：全額送金後の残高ゼロも保持する', () => {
  const saved = restore(transfer(accounts(), 'b', 'a', 30000))
  assert.deepEqual(balances(saved), [110000, 0, 10000])
})

test('11 送金失敗 → 履歴取得：残高を1円超えても既存履歴を変更しない', () => {
  const data = send()
  const before = structuredClone(data)
  assert.equal(transfer(data, 'b', 'a', 33001), null)
  assert.deepEqual(historyFor(data, 'b'), historyFor(before, 'b'))
  assert.deepEqual(data, before)
})

// 請求リンク・個人請求
test('12 リンク生成 → 解析：金額・請求者・作成日時が復元できる', () => {
  const bill = linkRequest()
  assert.equal(bill.amount, 3000)
  assert.equal(bill.requesterId, 'a')
  assert.ok(Number.isFinite(Date.parse(bill.createdAt)))
})

test('13 リンク生成 → 解析：日本語・予約文字を含むメッセージが元に戻る', () => {
  const message = '食事 & 飲み物 #1 + 交通費'
  assert.equal(linkRequest(message).message, message)
})

test('14 リンク解析 → 登録：発行直後は支払い待ち、閲覧後は未払いになる', () => {
  const bill = linkRequest()
  const created = recordRequest(accounts(), bill, 'a')
  assert.equal(created.requests[0].requestId, bill.requestId)
  assert.equal(status(created), 'waiting')
  const opened = recordRequest(created, bill, 'b')
  assert.equal(opened.requests.length, 1)
  assert.equal(status(opened), 'unpaid')
})

test('15 個人請求 → 請求状況：指定した人だけが未払いになる', () => {
  const data = direct()
  assert.equal(status(data), 'unpaid')
  assert.deepEqual(requestStatusFor(data, 'a')[0].unpaidIds, ['b'])
})

test('16 個人請求 → 受信一覧：請求者・金額・メッセージが届く', () => {
  const [bill] = receivedRequestsFor(direct(), 'b')
  assert.deepEqual([bill.requesterId, bill.amount, bill.message, bill.paid], ['a', 3000, '昼食代', false])
})

test('17 個人請求 → 受信一覧：第三者と請求者自身には届かない', () => {
  const data = direct()
  assert.deepEqual(receivedRequestsFor(data, 'c'), [])
  assert.deepEqual(receivedRequestsFor(data, 'a'), [])
})

test('18 請求取り消し → 支払い：取り消し前に開いた請求も支払えない', () => {
  const data = direct()
  const [bill] = receivedRequestsFor(data, 'b')
  const cancelled = cancelRequest(data, bill.requestId, 'a')
  assert.deepEqual(receivedRequestsFor(cancelled, 'b'), [])
  assert.equal(transfer(cancelled, 'b', 'a', bill.amount, bill), null)
  assert.deepEqual(balances(cancelled), [80000, 30000, 10000])
})

// 支払い
test('19 支払い → 請求状況：双方で支払い済みになる', () => {
  const paid = pay(direct())
  assert.equal(status(paid), 'paid')
  assert.equal(receivedRequestsFor(paid, 'b')[0].paid, true)
})

test('20 支払い → 履歴取得：入出金が同じ請求に紐づく', () => {
  const paid = pay(direct())
  const [debit] = historyFor(paid, 'b')
  const [credit] = historyFor(paid, 'a')
  assert.equal(debit.requestId, paid.requests[0].requestId)
  assert.equal(credit.requestId, debit.requestId)
  assert.deepEqual([debit.type, credit.type, credit.message], ['sent', 'received', '昼食代'])
})

test('21 個人請求の支払い → 通知：入金と完了を1件にまとめる', () => {
  const notices = notificationsFor(pay(direct()), 'a')
  assert.equal(notices.length, 1)
  assert.match(notices[0].title, /支払いが完了/)
  assert.match(notices[0].body, /桜井.*3,000円.*昼食代/s)
})

test('22 通常リンクの支払い → 決済判定：別の閲覧者も再決済できない', () => {
  const bill = linkRequest()
  const opened = recordRequest(recordRequest(accounts(), bill, 'b'), bill, 'c')
  const paid = pay(opened)
  assert.equal(paymentFor(paid, bill.requestId, 'c').ownerId, 'b')
  assert.equal(transfer(paid, 'c', 'a', bill.amount, bill), null)
  assert.equal(paid.history.length, 1)
})

test('23 支払い失敗 → 請求状況：未払いのまま取引も通知も増えない', () => {
  const data = direct('30001')
  const before = structuredClone(data)
  assert.equal(pay(data), null)
  assert.deepEqual(data, before)
  assert.equal(status(data), 'unpaid')
  assert.deepEqual(notificationsFor(data, 'a'), [])
})

test('24 支払い → データ復元：残高と決済記録を保持する', () => {
  const paid = restore(pay(direct()))
  assert.deepEqual(balances(paid), [83000, 27000, 10000])
  assert.equal(paymentFor(paid, paid.requests[0].requestId, 'b').amount, 3000)
})

// グループ請求
test('25 割り勘作成 → 状況取得：本人を含む3人分を計算し、相手2人を未払いにする', () => {
  const [bill] = requestStatusFor(group(), 'a')
  assert.equal(bill.amount, 3000)
  assert.deepEqual(bill.unpaidIds, ['b', 'c'])
})

test('26 一括請求 → 受信一覧：各人に指定額の全額が届く', () => {
  const data = group('each')
  for (const id of ['b', 'c']) {
    assert.equal(receivedRequestsFor(data, id)[0].amount, 9000)
  }
  assert.deepEqual(receivedRequestsFor(data, 'a'), [])
})

test('27 一部支払い → 状況取得：未払いの人だけが残る', () => {
  const partial = pay(group())
  assert.equal(status(partial), 'partial')
  assert.deepEqual(requestStatusFor(partial, 'a')[0].unpaidIds, ['c'])
})

test('28 全員支払い → 状況取得：回収額・残高・支払い状況が一致する', () => {
  const paid = pay(pay(group()), 'c')
  assert.equal(status(paid), 'paid')
  assert.deepEqual(balances(paid), [86000, 27000, 7000])
  assert.equal(requestStatusFor(paid, 'a')[0].payments.reduce((sum, p) => sum + p.amount, 0), 6000)
})

test('29 リマインド → 受信一覧：未払いの人だけに再通知する', () => {
  const partial = pay(group())
  const id = partial.requests[0].requestId
  assert.equal(updateCollection(partial, 'a', id, 'remind', ['b']), null)
  const reminded = updateCollection(partial, 'a', id, 'remind', ['c'])
  assert.ok(receivedRequestsFor(reminded, 'c')[0].remindedAt)
  assert.equal(receivedRequestsFor(reminded, 'b')[0].remindedAt, undefined)
})

test('30 手動終了 → 支払い：終了前に取得した請求では決済できない', () => {
  const partial = pay(group())
  const id = partial.requests[0].requestId
  const bill = groupPayment(partial, 'c', id)
  assert.ok(bill)
  const closed = updateCollection(partial, 'a', id, 'complete', ['c'])
  assert.equal(status(closed), 'closed')
  assert.equal(transfer(closed, 'c', 'a', bill.amount, bill), null)
})

test('31 一括請求キャンセル → 状況取得：キャンセルした人だけが未払いから外れる', () => {
  const data = group('each')
  const cancelled = cancelBatchRequest(data, 'b', data.requests[0].requestId)
  const [bill] = requestStatusFor(cancelled, 'a')
  assert.deepEqual(bill.cancelledIds, ['b'])
  assert.deepEqual(bill.unpaidIds, ['c'])
})

// 通知・既読管理
test('32 通知生成 → 未読件数：既読の入金後に届いた新しい入金だけを数える', () => {
  const first = send()
  const seen = notificationsFor(first, 'b').map(item => item.id)
  assert.equal(countUnread(notificationsFor(first, 'b'), seen), 0)
  const second = transfer(first, 'a', 'b', 1)
  assert.equal(countUnread(notificationsFor(second, 'b'), seen), 1)
})

test('33 既読保存 → 未読件数：既読情報は口座ごとに保持する', t => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'localStorage', original)
    else delete globalThis.localStorage
  })
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: memoryStorage() })
  const notices = notificationsFor(send(), 'b')
  assert.equal(countUnread(notices, readSeenIds('b')), 1)
  saveSeenIds('b', [notices[0].id])
  assert.equal(countUnread(notices, readSeenIds('b')), 0)
  assert.deepEqual(readSeenIds('c'), [])
})

test('34 請求の非表示 → 未払い一覧：削除した本人だけ非表示になり、請求記録は残る', () => {
  const storage = memoryStorage()
  const data = group('each')
  const id = data.requests[0].requestId
  assert.equal(visibleUnpaidRequests(data, 'b', storage).length, 1)
  assert.equal(dismissRequest('b', id, storage), true)
  assert.deepEqual(visibleUnpaidRequests(data, 'b', storage), [])
  assert.equal(visibleUnpaidRequests(data, 'c', storage).length, 1)
  assert.deepEqual(requestStatusFor(data, 'a')[0].unpaidIds, ['b', 'c'])
})

test('35 割り勘全員支払い → 完了通知：入金2件に加えて完了通知を1件だけ生成する', () => {
  const partial = pay(group())
  const id = partial.requests[0].requestId
  const completedId = 'split-completed:' + id
  assert.equal(notificationsFor(partial, 'a').some(item => item.id === completedId), false)
  const paid = pay(partial, 'c')
  const notices = notificationsFor(paid, 'a')
  const expected = paid.history.map(item => 'received:' + item.id)
  assert.deepEqual(notices.map(item => item.id).sort(), [...expected, completedId].sort())
  assert.match(notices.find(item => item.id === completedId).body, /6,000円/)
})
