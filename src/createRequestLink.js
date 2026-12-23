export function createRequestLink(
  { amount, message = '', requesterId },
  baseUrl = window.location.href
) {
  // 請求金額を数値に変換
  const yen = Number(amount)

  // 金額のチェック
  if (!/^[0-9]+$/.test(String(amount)) ||
      !Number.isSafeInteger(yen) || yen < 1) {
    throw new Error('請求金額は1円以上の整数で入力してください')
  }

  // 請求者IDのチェック
  if (!String(requesterId ?? '').trim()) {
    throw new Error('請求者IDが必要です')
  }

  // 請求情報をURL用のデータに変換
  const params = new URLSearchParams({
    amount: String(yen),
    message,
    requesterId: String(requesterId),
    createdAt: new Date().toISOString()
  })

  // 請求リンクを作成
  const url = new URL(baseUrl)
  url.search = ''
  url.hash = 'request?' + params.toString()

  // 完成したリンクを返す
  return url.href
}

// 請求の記録から、支払い画面のアドレス（#request?...）を作り直す
export function requestHash({ amount, message, requesterId, createdAt, group, requestId }) {
  if (group) return '#request?group=' + encodeURIComponent(requestId)
  const params = new URLSearchParams({
    amount: String(amount),
    message: message ?? '',
    requesterId,
    createdAt,
  })
  return '#request?' + params.toString()
}