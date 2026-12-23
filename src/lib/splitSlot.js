import { REQUEST_LIMIT } from './limits.js'

// 100円単位で全員の基本額をそろえ、残りを1人にまとめる。
export function slotPlan(total, count) {
  if (!Number.isSafeInteger(total) || !Number.isSafeInteger(count) || count < 2) return null
  const base = Math.floor(total / count / 100) * 100
  const remainder = total - base * count
  if (base < 100 || remainder === 0 || base + remainder > REQUEST_LIMIT) return null
  return { base, remainder }
}

// 結果を最初に一度決める。アニメーションの速さは抽選に影響しない。
export function drawIndex(count, random = Math.random) {
  return Math.floor(random() * count)
}

// 保存前にも参加者と金額を検証し、選ばれた1人のIDから負担額を再計算する。
export function slotShares(total, ownerId, ids, includeSelf, winnerId) {
  const people = includeSelf ? [ownerId, ...ids] : ids
  const plan = slotPlan(total, people.length)
  if (!plan || !people.includes(winnerId)) {
    throw new Error('参加者と金額を確認し、もう一度抽選してください。')
  }
  const { base, remainder } = plan
  const amounts = Object.fromEntries(people.map(id =>
    [id, id === winnerId ? base + remainder : base]))
  const mine = includeSelf ? amounts[ownerId] : 0
  return { amounts, mine, target: total - mine, amount: base, total }
}

export function shareOf(item, id) {
  return item.group?.amounts ? item.group.amounts[id] : item.amount
}

export function shareSum(item, ids) {
  return ids.reduce((sum, id) => sum + shareOf(item, id), 0)
}
