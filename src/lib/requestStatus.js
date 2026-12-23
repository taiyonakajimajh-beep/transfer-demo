// 自分が出した請求の「支払いの状況」を判定する
// item は requestStatusFor（payment.js）が返す1件（payments と unpaidIds を持つ）
//
//   paid     … 支払い済み：届いた人が全員払った（未払いの人がいない）
//   partial  … 一部支払い済み：払った人と、まだ払っていない人がいる
//   unpaid   … 未払い：届いた人がいるが、まだ誰も払っていない
//   waiting  … 支払い待ち：まだ誰にも届いていない（リンクを開いた人がいない）
export function requestStatus(item) {
  const paidCount = item.payments.length
  const unpaidCount = item.unpaidIds.length
  if (item.completedIds?.length) return { key: 'closed', label: '手動終了' }
  if (item.cancelledIds?.length && unpaidCount === 0) {
    return paidCount > 0
      ? { key: 'closed', label: '回収終了' }
      : { key: 'cancelled', label: '全員キャンセル' }
  }
  if (paidCount > 0 && unpaidCount === 0) return { key: 'paid', label: '支払い済み' }
  if (paidCount > 0) return { key: 'partial', label: '一部支払い済み' }
  if (unpaidCount > 0) return { key: 'unpaid', label: '未払い' }
  return { key: 'waiting', label: '支払い待ち' }
}

// 「自分が出した請求」からお知らせに移す理由。一括請求は一覧に残す。
export function requestCompletion(item) {
  if (item.cancelled) return null
  const status = requestStatus(item).key
  if (!item.group && status === 'paid') return 'individual-paid'
  if (item.group?.mode !== 'split') return null
  if (status === 'closed' && item.endedAt) return 'split-ended'
  if (status === 'paid') return 'split-paid'
  return null
}

// 自分が出した請求を「一覧に出さない」ようにする（お知らせ画面の「一覧から削除」）
// 支払いの記録や取引履歴とのつながりを残すため、請求の記録そのものは消さずに hidden を付ける。
// 請求した本人の請求でなければ、何も変えずにそのまま返す
export function hideRequest(data, requestId, userId) {
  const target = (data.requests ?? []).find(item => item.requestId === requestId)
  if (!target || target.requesterId !== userId) return data
  return {
    ...data,
    requests: data.requests.map(item => (item === target ? { ...item, hidden: true } : item)),
  }
}

// 自分が出した請求を取り消す（お知らせ画面の「取り消す」）
// cancelled を付けて、これ以降は支払えないようにする。一覧からも消す（hidden）。
// すでに支払った人の記録や取引履歴はそのまま残る。請求した本人でなければ何も変えない
export function cancelRequest(data, requestId, userId, now = Date.now()) {
  const target = (data.requests ?? []).find(item => item.requestId === requestId)
  if (!target || target.requesterId !== userId) return data
  return {
    ...data,
    requests: data.requests.map(item => (item === target
      ? { ...item, cancelled: true, cancelledAt: new Date(now).toISOString(), hidden: true }
      : item)),
  }
}

// その請求が取り消されているか
export function isCancelled(data, requestId) {
  return Boolean(requestId && (data?.requests ?? []).some(item => item.requestId === requestId && item.cancelled))
}
