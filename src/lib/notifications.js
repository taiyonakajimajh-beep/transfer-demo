import { shareSum } from './splitSlot.js'
import { historyFor, receivedRequestsFor, requestStatusFor } from './payment.js'
import { requestCompletion } from './requestStatus.js'
import { yen } from './format.js'
import { findUser } from './users.js'
// お知らせ（通知）の一覧と、既読の管理

// ユーザーごとに「既読にしたお知らせの id」を保存するキー
// （「開いたら全部既読」だったころの記録の影響を受けないよう、キーの名前を分けている）
const seenKey = 'transfer-demo.notificationsRead'

// ユーザーごとに「一覧から消したお知らせの id」を保存するキー（お知らせ画面の「既読を削除」）
const deletedKey = 'transfer-demo.notificationsDeleted'

// 請求データは残し、この口座で一覧から消したIDだけを別に保存する。
const dismissedKey = userId => 'transfer-demo.dismissedRequests.v1:' + userId

function dismissedIds(userId, storage) {
  const ids = JSON.parse(storage.getItem(dismissedKey(userId)) ?? '[]')
  if (!Array.isArray(ids)) throw new Error('削除した請求を読み込めません。')
  return new Set(ids)
}

// 再請求が届いたときだけ、新しいお知らせとして同じ請求を再表示する。
export function inboxKey(item) {
  return item.remindedAt ? item.requestId + '@' + item.remindedAt : item.requestId
}

export function visibleUnpaidRequests(data, userId, storage) {
  const requests = receivedRequestsFor(data, userId).filter(item => !item.paid)
  try {
    const hidden = dismissedIds(userId, storage ?? localStorage)
    return requests.filter(item => !hidden.has(inboxKey(item)))
  } catch {
    return requests
  }
}

// 旧バージョンで「自分の一覧からだけ削除」した分は、本人が改めて断れるようにする。
export function hiddenBatchRequests(data, userId, storage) {
  try {
    const hidden = dismissedIds(userId, storage ?? localStorage)
    if (!hidden.size) return []
    return receivedRequestsFor(data, userId).filter(item =>
      item.group?.mode === 'each' && !item.paid && hidden.has(inboxKey(item))
    )
  } catch {
    return []
  }
}

export function dismissRequest(userId, requestId, storage) {
  try {
    const store = storage ?? localStorage
    const ids = dismissedIds(userId, store)
    ids.add(requestId)
    store.setItem(dismissedKey(userId), JSON.stringify([...ids]))
    return true
  } catch {
    return false
  }
}

// ログイン中のユーザーへのお知らせを、新しい順に返す
// 1件の形: { id, date, title, body }
//   id    … お知らせごとに重ならない文字列
//   date  … ISO 形式の日時（並べ替えと表示に使う）
//   title … 1行目に太字で出す見出し
//   body  … 2行目に出す説明（省略可）
export function notificationsFor(data, userId, myRequests = requestStatusFor(data, userId)) {
  const list = []
  const paidIndividuals = new Set()

  for (const item of myRequests) {
    const completion = requestCompletion(item)
    if (!completion) continue
    // 個別請求は入金通知を完了通知として使い、既読IDを引き継ぐ。
    if (completion === 'individual-paid') {
      paidIndividuals.add(item.requestId)
      continue
    }
    const total = item.payments.reduce((sum, payment) => sum + payment.amount, 0)
    if (completion === 'split-ended') {
      const remaining = shareSum(item, item.completedIds)
      list.push({
        id: 'split-ended:' + item.requestId,
        date: item.endedAt,
        title: '割り勘を手動で終了しました',
        // メッセージと回収の内訳は改行で分ける（長いメッセージでも内訳が行の途中から始まらないように）
        body: `${item.message || '割り勘'}\n回収済み ${yen(total)} ／ 未回収 ${item.completedIds.length}人分 ${yen(remaining)}`,
      })
      continue
    }
    // 全員分の完了通知は、同時刻の最後の入金通知より先に表示する。
    const lastPayment = item.payments.reduce((latest, payment) =>
      Date.parse(payment.date) > Date.parse(latest.date) ? payment : latest
    )
    list.push({
      id: 'split-completed:' + item.requestId,
      date: lastPayment.date,
      title: '🎉 割り勘の支払いが全員分完了しました！',
      // メッセージと回収の内訳は改行で分ける
      body: `${item.message || '割り勘'}\n${item.payments.length}人から合計${yen(total)}を回収しました。`,
    })
  }

  // 自分あてに送金された（お金を受け取った）ことをお知らせにする
  // ※ 届いた請求は「支払いが必要な請求」として別に表示する（receivedRequestsFor）
  for (const item of historyFor(data, userId)) {
    if (item.type !== 'received') continue
    const from = findUser(data.userTable ?? [], item.partnerId)
    const receipt = `${from?.name ?? '不明なユーザー'}さんから${yen(item.amount)}を受け取りました`
    const individual = paidIndividuals.has(item.requestId)
    list.push({
      id: 'received:' + item.id,
      date: item.date,
      title: individual ? '個別請求の支払いが完了しました' : receipt,
      body: item.requestId ? `${individual ? receipt : '請求への支払い'}${item.message ? '：' + item.message : ''}` : '',
    })
  }
  return list.sort((a, b) => Date.parse(b.date) - Date.parse(a.date))
}

// ===== ユーザーごとの id の一覧（既読・削除で共通の保存のしかた） =====
// 1つのキーに { ユーザーID: [id, ...], ... } の形でまとめて保存する

// 保存してある id の一覧（なければ・読めなければ空）
function readUserIds(key, userId) {
  try {
    const ids = JSON.parse(localStorage.getItem(key))?.[userId]
    return Array.isArray(ids) ? ids : []
  } catch {
    return []
  }
}

// id の一覧に idsToAdd を足して保存する（保存できなければ例外を投げる）
function addUserIds(key, userId, idsToAdd, currentIds) {
  const all = JSON.parse(localStorage.getItem(key)) ?? {}
  const before = Array.isArray(all[userId]) ? all[userId] : []
  const ids = mergeSeenIds(before, idsToAdd, currentIds)
  localStorage.setItem(key, JSON.stringify({ ...all, [userId]: ids }))
}

// 既読の一覧に新しく既読にした id を足す。
// currentIds（今お知らせに出ている id）を渡したときは、もう出ていない古い id を片付ける。
// （既読の記録が増え続けないようにするため。お知らせは記録から作り直すので、消えたものがまた出ることはない）
export function mergeSeenIds(before, idsToAdd, currentIds) {
  const kept = currentIds ? before.filter(id => currentIds.includes(id)) : before
  return [...new Set([...kept, ...idsToAdd])]
}

// 既読にしたお知らせの id の一覧（まだ1件も見ていなければ空）
// 日時ではなく id で覚えるので、あとから届いた古い日付のお知らせも未読になる
export function readSeenIds(userId) {
  return readUserIds(seenKey, userId)
}

// 指定したお知らせ（id の配列）を既読として記録する
// currentIds を渡すと、今お知らせに出ていない古い既読の記録を一緒に片付ける
export function saveSeenIds(userId, idsToAdd, currentIds) {
  try {
    addUserIds(seenKey, userId, idsToAdd, currentIds)
  } catch {
    // 保存できなくても画面の表示には影響させない
  }
}

// まだ見ていないお知らせの数
export function countUnread(notifications, seenIds) {
  return notifications.filter(item => !seenIds.includes(item.id)).length
}

// ===== 既読のお知らせの削除（お知らせ画面の「既読を削除」） =====
// お知らせは取引履歴などから毎回作り直すので、消すのは「表示だけ」。
// 消したお知らせの id をユーザーごとに覚えておき、一覧から除く（取引履歴や請求の記録は消さない）

// 消したお知らせを除いた一覧
export function withoutDeleted(notifications, deletedIds) {
  return notifications.filter(item => !deletedIds.includes(item.id))
}

// 消したお知らせの id の一覧
export function readDeletedIds(userId) {
  return readUserIds(deletedKey, userId)
}

// お知らせ（id の配列）を消したことにする。保存できたら true
// currentIds（今作られるお知らせ全部の id）にないものは片付けて、記録が増え続けないようにする
export function saveDeletedIds(userId, idsToAdd, currentIds) {
  try {
    addUserIds(deletedKey, userId, idsToAdd, currentIds)
    return true
  } catch {
    return false
  }
}
