// 画面に表示するための書式をまとめたファイル

// 日時を「12/22 11:40」の形にする
export const formatDate = (date) =>
  new Date(date).toLocaleString('ja-JP', {
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
