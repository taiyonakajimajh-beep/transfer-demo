import { REQUEST_LIMIT, MESSAGE_LIMIT } from './limits.js'

// 請求の合言葉（リンクに載せる、推測できない文字列）を作る
// リンクには金額やメッセージを載せず、この合言葉だけを載せる（割り勘・一括請求のリンクと同じ考え方）
export function newRequestToken() {
  const bytes = new Uint8Array(12)
  globalThis.crypto.getRandomValues(bytes)
  return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('')
}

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
  // 上限（limits.js）を超える請求は作らない
  if (yen > REQUEST_LIMIT) {
    throw new Error(`請求金額は${REQUEST_LIMIT.toLocaleString('ja-JP')}円以下にしてください`)
  }

  // メッセージの文字数のチェック
  if (typeof message !== 'string' || message.length > MESSAGE_LIMIT) {
    throw new Error(`メッセージは${MESSAGE_LIMIT}文字までです`)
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

// 記録した請求から、支払い画面のアドレス（#request?...）を作る
// 合言葉（token）がある請求は、合言葉だけのアドレスにする（金額などは載せない）
// 合言葉がない古い請求だけ、これまでの形（アプリの中では記録と照らし合わせて使う）
export function requestHash({ amount, message, requesterId, createdAt, group, requestId, token }) {
  if (group) return '#request?group=' + encodeURIComponent(requestId)
  if (token) return '#request?id=' + encodeURIComponent(token)
  const params = new URLSearchParams({
    amount: String(amount),
    message: message ?? '',
    requesterId,
    createdAt,
  })
  return '#request?' + params.toString()
}

// 記録した請求から、相手に送るリンク（このアプリのアドレス＋支払い画面の #request?...）を作る
export function requestUrl(item, location = window.location) {
  return location.origin + location.pathname + requestHash(item)
}
