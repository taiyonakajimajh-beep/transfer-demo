// お知らせ（通知）の一覧と、既読の管理

// ユーザーごとに「既読にしたお知らせの id」を保存するキー
// （「開いたら全部既読」だったころの記録の影響を受けないよう、キーの名前を分けている）
const seenKey = 'transfer-demo.notificationsRead'

// ログイン中のユーザーへのお知らせを、新しい順に返す
// 1件の形: { id, date, title, body }
//   id    … お知らせごとに重ならない文字列
//   date  … ISO 形式の日時（並べ替えと表示に使う）
//   title … 1行目に太字で出す見出し
//   body  … 2行目に出す説明（省略可）
export function notificationsFor(data, userId) {
  const list = []

  // TODO: 請求が来たらここにお知らせを追加する。
  // 相手を指定した請求（「請求方法を選ぶ」→「相手を指定して請求する」）は、
  // 請求の記録（data.requests）に宛先 toId が入っているので、例えば次のように足せる。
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
