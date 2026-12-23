import { REQUEST_LIMIT, MESSAGE_LIMIT } from './limits.js'
import { shareOf, slotShares } from './splitSlot.js'
import { yen } from './format.js'

// アプリ内で共有する請求。残高の移動は受け手が「支払う」を確定した時だけ。

// 割り勘（split）は合計金額を人数で割る。includeSelf が true なら自分も人数に入れる（自分も負担する）。
// false なら相手の人数だけで割る（割り切れない端数だけ自分の負担）
export function calculateGroup(mode, input, count, includeSelf = true) {
  if (!Number.isSafeInteger(count) || count < 1) return { error: '相手を1人以上選んでください。' }
  if (mode !== 'split' && mode !== 'each') return { error: '請求方法を選んでください。' }
  const value = Number(input)
  if (!/^[0-9]+$/.test(String(input)) || !Number.isSafeInteger(value) || value < 1) {
    return { error: '1円以上の整数を入力してください。' }
  }
  const split = mode === 'split'
  const people = count + (includeSelf ? 1 : 0)
  const amount = split ? Math.floor(value / people) : value
  if (!amount) return { error: '1人あたり1円以上になるようにしてください。' }
  if (amount > REQUEST_LIMIT) return { error: `1人あたりの請求上限は${yen(REQUEST_LIMIT)}です。` }
  const target = amount * count
  const total = split ? value : target
  if (!Number.isSafeInteger(target)) return { error: '金額を確認してください。' }
  return { amount, total, target, mine: total - target, remainder: split ? value % people : 0 }
}

// 1グループにつき1件を作り、既存の支払い履歴で相手ごとに集計する。
export function createGroup(data, requesterId, { mode, input, ids, message, includeSelf = true, winnerId }, now = Date.now()) {
  if (!Array.isArray(ids) || !ids.length || new Set(ids).size !== ids.length ||
      ids.includes(requesterId) || ![requesterId, ...ids].every(id => data.userTable.some(u => u.id === id))) {
    throw new Error('請求相手を選び直してください。')
  }
  if (typeof message !== 'string' || message.length > MESSAGE_LIMIT) throw new Error(`メッセージは${MESSAGE_LIMIT}文字までです。`)
  const result = calculateGroup(mode, input, ids.length, includeSelf)
  if (result.error) throw new Error(result.error)
  let slot = null
  if (winnerId !== undefined) {
    if (mode !== 'split') throw new Error('端数スロットは割り勘専用です。')
    slot = slotShares(result.total, requesterId, ids, includeSelf, winnerId)
  }
  const requests = data.requests ?? []
  const prefix = 'group:' + requesterId + ':' + now
  let requestId = prefix
  let serial = 0
  while (requests.some(r => r.requestId === requestId)) requestId = prefix + ':' + (++serial)
  const entry = {
    requestId, requesterId, amount: slot?.amount ?? result.amount, message: message.trim(),
    createdAt: new Date(now).toISOString(), toId: null, receivedBy: [...ids],
    group: { mode, total: result.total, mine: slot?.mine ?? result.mine,
      ...(slot ? { amounts: slot.amounts } : {}),
      includeSelf: mode === 'split' ? Boolean(includeSelf) : undefined },
  }
  return { ...data, requests: [entry, ...requests] }
}

// キャンセルは一括請求の受取人ごとに記録する。元の宛先と取引履歴は残す。
export function batchCancelled(item, userId) {
  return item?.group?.mode === 'each' && Boolean(item.cancelledIds?.includes(userId))
}

export function cancelBatchRequest(data, userId, requestId) {
  const item = data?.requests?.find(r => r.requestId === requestId)
  if (item?.group?.mode !== 'each' || !item.receivedBy.includes(userId) ||
      item.requesterId === userId || batchCancelled(item, userId) ||
      data.history.some(h => h.requestId === requestId && h.ownerId === userId)) return null
  const cancelledIds = [...(item.cancelledIds ?? []), userId]
  return { ...data, requests: data.requests.map(r => r === item ? { ...r, cancelledIds } : r) }
}

// 手動完了は振込履歴ではなく、割り勘の請求自体に記録する。
export function manuallyClosed(item, userId) {
  return item?.group?.mode === 'split' && Boolean(item.completedIds?.includes(userId))
}

// 金額・請求者は保存済みの請求から取得。URLにはグループのIDだけを含める。
export function groupPayment(data, userId, requestId) {
  const entry = data.requests?.find(r => r.requestId === requestId && r.group)
  if (!entry || !entry.receivedBy.includes(userId) || entry.requesterId === userId) return null
  if (batchCancelled(entry, userId) || manuallyClosed(entry, userId)) return null
  const { requesterId, message, createdAt } = entry
  const amount = shareOf(entry, userId)
  if (!Number.isSafeInteger(amount) || amount < 1 || amount > REQUEST_LIMIT) return null
  return { requestId, requesterId, amount, message, createdAt }
}
