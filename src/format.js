// 画面に表示するための書式をまとめたファイル

// 日時を「12/22 11:40」の形にする
export const formatDate = (date) =>
  new Date(date).toLocaleString('ja-JP', {
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })

// 金額を「50,000」の形にする（「円」は付けない）
// 「円」だけ文字の大きさを変えたいときなどに使う
export const formatAmount = (amount) => amount.toLocaleString('ja-JP')

// 金額を「50,000円」の形にする
export const yen = (amount) => formatAmount(amount) + '円'
