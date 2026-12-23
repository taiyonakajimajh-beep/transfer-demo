import './PaymentDoneMark.css'

// 完了のチェックマーク（動き付き）。支払い完了・送金完了の画面で使う
// label … 読み上げソフト向けの名前（例：支払い完了・送金完了）
// 円が描かれたあとに、チェックが書かれるように見せる。
// 線の長さ（pathLength）を 1 にそろえ、CSS で「見えている長さ」を 0 から 1 へ伸ばしている
export default function PaymentDoneMark({ label = '完了' }) {
  return (
    <svg
      className="payment-done-mark"
      viewBox="0 0 120 120"
      role="img"
      aria-label={label}
    >
      <circle
        className="payment-done-circle"
        cx="60" cy="60" r="52"
        pathLength="1"
        // 真上（時計の12時）から描き始める
        transform="rotate(-90 60 60)"
      />
      <path
        className="payment-done-check"
        d="M38 62 L54 78 L84 40"
        pathLength="1"
      />
    </svg>
  )
}
