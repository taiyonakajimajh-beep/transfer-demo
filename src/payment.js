export function parseRequest(hash, users) {
  if (!hash.startsWith('#request?')) return null
  const params = new URLSearchParams(hash.slice(9))
  const amount = Number(params.get('amount'))
  const requesterId = params.get('requesterId')
  const createdAt = params.get('createdAt')
  const message = params.get('message') ?? ''
  if (['amount', 'requesterId', 'createdAt', 'message'].some(k => params.getAll(k).length > 1)
    || !/^[0-9]+$/.test(params.get('amount')) || !Number.isSafeInteger(amount) || amount < 1
    || !users.some(user => user.id === requesterId) || !Number.isFinite(Date.parse(createdAt))
    || message.length > 100) return null

  return { amount, requesterId, createdAt, message, requestId: requesterId + ':' + Date.parse(createdAt) }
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

export function transfer(data, senderId, recipientId, amount, request = null) {
  const from = data.userTable.find(user => user.id === senderId)
  const to = data.userTable.find(user => user.id === recipientId)
  if (!from || !to || from === to || !Number.isSafeInteger(amount) || amount < 1) return null
  if (request && (request.amount !== amount || request.requesterId !== recipientId
    || data.history.some(item => item.requestId === request.requestId))) return null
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
  }
  return { userTable, history: [record, ...data.history] }
}
