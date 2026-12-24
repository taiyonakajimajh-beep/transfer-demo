import { shareOf } from './splitSlot.js'
import { groupPayment, batchCancelled, manuallyClosed } from './groupRequest.js'
import { MESSAGE_LIMIT, REQUEST_LIMIT, TRANSFER_LIMIT } from './limits.js'
import { newRequestToken } from './createRequestLink.js'
import { findUser } from './users.js'

// 請求リンク（#request?...）を読む
// requests（保存してある請求の記録）を渡したときは、記録と照らし合わせる（アプリの中ではこちら）
//   #request?id=合言葉 … 合言葉に合う記録から、金額・メッセージ・請求者を取り出す
//   これまでの形（amount=… 入り）… 同じ請求の記録があるときだけ受け付け、金額などは記録のものを使う
//   → URL を書き換えたり、手で作ったりしたリンクでは支払えない
// requests を渡さないときは、リンクの中身だけを読む（請求を作るときの内部処理やテストで使う）
export function parseRequest(hash, users, requests) {
  if (hash.startsWith('#request?id=')) {
    if (!requests) return null
    const token = new URLSearchParams(hash.slice(9)).get('id')
    const saved = requests.find(item => item.token && item.token === token && !item.group)
    if (!saved || !users.some(user => user.id === saved.requesterId)) return null
    const { requestId, requesterId, amount, message = '', createdAt } = saved
    return { amount, requesterId, createdAt, message, requestId }
  }
  if (!hash.startsWith('#request?')) return null
  const params = new URLSearchParams(hash.slice(9))
  const amount = Number(params.get('amount'))
  const requesterId = params.get('requesterId')
  const createdAt = params.get('createdAt')
  const message = params.get('message') ?? ''
  if (['amount', 'requesterId', 'createdAt', 'message'].some(k => params.getAll(k).length > 1)
    || !/^[0-9]+$/.test(params.get('amount')) || !Number.isSafeInteger(amount) || amount < 1
    || !users.some(user => user.id === requesterId) || !Number.isFinite(Date.parse(createdAt))
    || message.length > MESSAGE_LIMIT || amount > REQUEST_LIMIT) return null

  const parsed = { amount, requesterId, createdAt, message, requestId: requesterId + ':' + Date.parse(createdAt) }
  if (!requests) return parsed
  const saved = requests.find(item => item.requestId === parsed.requestId && !item.group)
  if (!saved) return null
  return { ...parsed, amount: saved.amount, message: saved.message ?? '' }
}

// 既存の履歴は先頭ユーザー視点。各取引を閲覧中の口座から見た入出金に変換する。
export function historyFor(data, userId) {
  return data.history.flatMap(item => {
    const ownerId = item.ownerId ?? data.userTable[0].id
    if (ownerId === userId) return [item]
    if (item.partnerId !== userId) return []
    return [{ ...item, partnerId: ownerId, type: item.type === 'sent' ? 'received' : 'sent' }]
  })
}

// 通常のリンクは全員で1回。割り勘・一括請求は参加者ごとに1回。
export function paymentFor(data, requestId, userId) {
  if (!requestId) return undefined
  const group = requestId.startsWith('group:')
  return data.history.find(item =>
    item.requestId === requestId && (!group || item.ownerId === userId)
  )
}

export function transfer(data, senderId, recipientId, amount, request = null, message = '') {
  const from = findUser(data.userTable, senderId)
  const to = findUser(data.userTable, recipientId)
  if (!from || !to || from === to || !Number.isSafeInteger(amount) || amount < 1) return null
  if (typeof message !== 'string' || message.length > MESSAGE_LIMIT) return null
  // 上限（limits.js）を超える送金・支払いはできない。画面を通さずに呼ばれても止める
  if (amount > (request ? REQUEST_LIMIT : TRANSFER_LIMIT)) return null
  if (request && (request.amount !== amount || request.requesterId !== recipientId
    || !request.requestId || paymentFor(data, request.requestId, senderId))) return null
  // 記録してある請求なら、記録の金額・請求者と合っているときだけ支払える（書き換えた請求では支払えない）
  const recorded = request?.requestId && !request.requestId.startsWith('group:')
    && (data.requests ?? []).find(item => item.requestId === request.requestId)
  if (recorded && (recorded.amount !== amount || recorded.requesterId !== recipientId)) return null
  // 請求した人が取り消した請求には支払えない
  if (request?.requestId && (data.requests ?? []).some(item => item.requestId === request.requestId && item.cancelled)) return null
  if (request?.requestId?.startsWith('group:')) {
    const saved = groupPayment(data, senderId, request.requestId)
    if (!saved || saved.requesterId !== recipientId || saved.amount !== amount) return null
    request = saved
  }
  if (from.zandaka < amount || !Number.isSafeInteger(to.zandaka + amount)) return null
  const userTable = data.userTable.map(user => {
    if (user === from) return { ...user, zandaka: user.zandaka - amount }
    if (user === to) return { ...user, zandaka: user.zandaka + amount }
    return user
  })
  const record = {
    ...request,
    id: Math.max(0, ...data.history.map(item => item.id)) + 1,
    date: new Date().toISOString(),
    type: 'sent',
    amount,
    ownerId: senderId,
    partnerId: recipientId,
    message: request?.message ?? message.trim(),
  }
  return { ...data, userTable, history: [record, ...data.history] }
}

// 請求を記録する（請求者が作成したとき／ほかの人がリンクを開いたとき）
// 変化がなければ同じ data をそのまま返す
export function recordRequest(data, request, userId) {
  // グループの宛先は作成時に確定済み。リンクを開いても変更しない。
  if (!request?.requestId || request.requestId.startsWith('group:')) return data
  // 支払い後にリンクを開いた人には未払いのお知らせを追加しない。
  if (paymentFor(data, request.requestId, userId)) return data
  const requests = data.requests ?? []
  const saved = requests.find(item => item.requestId === request.requestId)
  const isRequester = userId === request.requesterId

  // まだ記録されていない請求なら、リンクの内容から1件作る
  if (!saved) {
    const { requestId, requesterId, amount, message, createdAt, toId = null } = request
    const newRequest = {
      requestId, requesterId, amount, message, createdAt, toId,
      // リンクに載せる合言葉（推測できない文字列）
      token: request.token ?? newRequestToken(),
      receivedBy: isRequester ? [] : [userId],
    }
    return { ...data, requests: [newRequest, ...requests] }
  }

  // 記録済みの請求：開いた人が請求者以外で、まだ入っていなければ追加する
  if (isRequester || saved.receivedBy.includes(userId)) return data
  return {
    ...data,
    requests: requests.map(item =>
      item === saved ? { ...item, receivedBy: [...item.receivedBy, userId] } : item
    ),
  }
}

// 自分が出した請求ごとに、支払った人・まだ払っていない人をまとめる
export function requestStatusFor(data, userId) {
  return (data.requests ?? [])
    .filter(item => item.requesterId === userId)
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
    .map(item => {
      const payments = data.history.filter(h => h.requestId === item.requestId)
      const paidIds = payments.map(h => h.ownerId)
      const cancelledIds = item.receivedBy.filter(id => batchCancelled(item, id) && !paidIds.includes(id))
      const completedIds = item.receivedBy.filter(id => manuallyClosed(item, id) && !paidIds.includes(id))
      return {
        ...item,
        payments,
        cancelledIds,
        completedIds,
        unpaidIds: !item.group && payments.length > 0
          ? []
          : item.receivedBy.filter(id =>
              !paidIds.includes(id) && !cancelledIds.includes(id) && !completedIds.includes(id)
            ),
      }
    })
}

// 自分に届いた請求（宛先が自分、またはリンクを開いた）を、新しい順に返す
// paid は「この請求が決済済みで、自分がもう支払う必要がないか」を示す。
export function receivedRequestsFor(data, userId) {
  return (data.requests ?? [])
    .filter(item => item.requesterId !== userId &&
      !batchCancelled(item, userId) && !manuallyClosed(item, userId))
    .filter(item => item.toId === userId || item.receivedBy.includes(userId))
    // 請求した人が取り消した請求は出さない
    .filter(item => !item.cancelled)
    .map(item => ({
      ...item,
      amount: shareOf(item, userId),
      remindedAt: item.reminders?.[userId],
      paid: Boolean(paymentFor(data, item.requestId, userId)),
    }))
    .sort((a, b) => Date.parse(b.remindedAt ?? b.createdAt) - Date.parse(a.remindedAt ?? a.createdAt))
}
