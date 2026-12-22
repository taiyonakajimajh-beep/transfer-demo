// お知らせ（通知）の一覧と、既読の管理
import { requestHash } from './directRequest.js'

// ユーザーごとに「既読にしたお知らせの id」を保存するキー
// （「開いたら全部既読」だったころの記録の影響を受けないよう、キーの名前を分けている）
const seenKey = 'transfer-demo.notificationsRead'

// ログイン中のユーザーへのお知らせを、新しい順に返す
// 1件の形: { id, date, title, body }
//   id    … お知らせごとに重ならない文字列
//   date  … ISO 形式の日時（並べ替えと表示に使う）
//   title … 1行目に太字で出す見出し
//   body  … 2行目に出す説明（省略可）
//   action … 押したときに開く画面の「#request?...」（請求の支払い画面。省略可）
//   paid  … 請求をもう支払ったかどうか（請求のお知らせのみ）
export function notificationsFor(data, userId) {
  const list = []

  // TODO: 後で消す（請求の通知ができるまでの、表示確認用のダミー通知2件）
  // ログイン中のユーザー以外の先頭2人から請求が届いた、という想定で出す
  const others = (data.userTable ?? []).filter(user => user.id !== userId)
  const dummies = [
    { amount: 3000, message: '請求メッセージ（ダミー）', date: '2026-12-22T09:30:00+09:00' },
    { amount: 1500, message: '請求メッセージ（ダミー）', date: '2026-12-21T18:10:00+09:00' },
  ]
  dummies.forEach((dummy, index) => {
    const from = others[index]
    if (!from) return
    list.push({
      id: `dummy:${userId}:${index}`,
      date: dummy.date,
      title: `${from.name}さんから${dummy.amount.toLocaleString('ja-JP')}円の請求が届きました`,
      body: dummy.message,
    })
  })

  // 相手を指定して送られた請求（宛先 toId が自分のもの）
  for (const item of data.requests ?? []) {
    if (item.toId !== userId) continue
    const from = (data.userTable ?? []).find(user => user.id === item.requesterId)
    const paid = (data.history ?? []).some(
      record => record.requestId === item.requestId && record.ownerId === userId
    )
    list.push({
      id: 'request:' + item.requestId,
      date: item.createdAt,
      title: `${from?.name ?? '不明なユーザー'}さんから${item.amount.toLocaleString('ja-JP')}円の請求が届きました`,
      body: item.message,
      // 押したときに開く支払い画面
      action: requestHash(item),
      paid,
    })
  }

  return list.sort((a, b) => Date.parse(b.date) - Date.parse(a.date))
}

// 既読にしたお知らせの id の一覧（まだ1件も見ていなければ空）
// 日時ではなく id で覚えるので、あとから届いた古い日付のお知らせも未読になる
export function readSeenIds(userId) {
  try {
    const ids = JSON.parse(localStorage.getItem(seenKey))?.[userId]
    return Array.isArray(ids) ? ids : []
  } catch {
    return []
  }
}

// 指定したお知らせ（id の配列）を既読として記録する
export function saveSeenIds(userId, idsToAdd) {
  try {
    const all = JSON.parse(localStorage.getItem(seenKey)) ?? {}
    const before = Array.isArray(all[userId]) ? all[userId] : []
    const ids = [...new Set([...before, ...idsToAdd])]
    localStorage.setItem(seenKey, JSON.stringify({ ...all, [userId]: ids }))
  } catch {
    // 保存できなくても画面の表示には影響させない
  }
}

// まだ見ていないお知らせの数
export function countUnread(notifications, seenIds) {
  return notifications.filter(item => !seenIds.includes(item.id)).length
}
