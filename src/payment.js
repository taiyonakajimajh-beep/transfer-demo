export function parseRequest(hash, ownerId) {
  if (!hash.startsWith('#request?')) return null
  const params = new URLSearchParams(hash.slice(9))
  const amount = Number(params.get('amount'))
  const requesterId = params.get('requesterId')
  const createdAt = params.get('createdAt')
  const message = params.get('message') ?? ''
  if (['amount', 'requesterId', 'createdAt', 'message'].some(k => params.getAll(k).length > 1)
    || !/^[0-9]+$/.test(params.get('amount')) || !Number.isSafeInteger(amount) || amount < 1
    || requesterId !== ownerId || !Number.isFinite(Date.parse(createdAt))
    || message.length > 100) return null

  return { amount, requesterId, createdAt, message, requestId: requesterId + ':' + Date.parse(createdAt) }
}

// 請求への支払いはホーム口座から見ると入金、通常の送金は出金。
export function transfer(data, partnerId, amount, request = null) {
  const [owner, ...others] = data.userTable
  const partner = others.find(user => user.id === partnerId)
  if (!partner || !Number.isSafeInteger(amount) || amount < 1) return null
  if (request && (request.amount !== amount || request.requesterId !== owner.id
    || data.history.some(item => item.requestId === request.requestId))) return null

  const [from, to] = request ? [partner, owner] : [owner, partner]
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
    type: request ? 'received' : 'sent',
    amount,
    partnerId,
  }
  return { userTable, history: [record, ...data.history] }
}
