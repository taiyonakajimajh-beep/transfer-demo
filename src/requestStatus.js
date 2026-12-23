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
