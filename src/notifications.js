// お知らせ（通知）の一覧と、既読の管理

// ユーザーごとに「既読にしたお知らせの id」を保存するキー
// （以前の「最後に見た日時」を保存していたキーとは別にして、古い記録の影響を受けないようにする）
const seenKey = 'transfer-demo.notificationsSeenIds'

// ログイン中のユーザーへのお知らせを、新しい順に返す
// 1件の形: { id, date, title, body }
//   id    … お知らせごとに重ならない文字列
//   date  … ISO 形式の日時（並べ替えと表示に使う）
//   title … 1行目に太字で出す見出し
//   body  … 2行目に出す説明（省略可）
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

  // TODO: 請求が来たらここにお知らせを追加する。
  // 今の請求の記録（data.requests）には「誰に宛てた請求か」が入っていないため、
  // 宛先（例: toId）を記録するようにしたあと、次のように足す想定。
  //
  // for (const item of data.requests ?? []) {
  //   if (item.toId !== userId) continue
  //   list.push({
  //     id: 'request:' + item.requestId,
  //     date: item.createdAt,
  //     title: `${請求者の名前}さんから${item.amount}円の請求が届きました`,
  //     body: item.message,
  //   })
  // }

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

// 表示したお知らせを既読として記録する
export function saveSeenIds(userId, notifications) {
  try {
    const all = JSON.parse(localStorage.getItem(seenKey)) ?? {}
    const before = Array.isArray(all[userId]) ? all[userId] : []
    const ids = [...new Set([...before, ...notifications.map(item => item.id)])]
    localStorage.setItem(seenKey, JSON.stringify({ ...all, [userId]: ids }))
  } catch {
    // 保存できなくても画面の表示には影響させない
  }
}

// まだ見ていないお知らせの数
export function countUnread(notifications, seenIds) {
  return notifications.filter(item => !seenIds.includes(item.id)).length
}
