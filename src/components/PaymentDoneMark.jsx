import { useSeasonal } from '../lib/seasonal.js'
import { snowSeason } from '../lib/snowSeason.js'
import './PaymentDoneMark.css'

// 完了のチェックマーク（動き付き）。支払い完了・送金完了の画面で使う
// label … 読み上げソフト向けの名前（例：支払い完了・送金完了）
// 12月で「冬の演出」がオンのときは、クリスマスのリースの見た目にする
export default function PaymentDoneMark({ label = '完了' }) {
  const seasonal = useSeasonal()
  const wreath = seasonal && snowSeason().active
  return wreath ? <WreathMark label={label} /> : <CheckMark label={label} />
}

// いつもの見た目：円が描かれたあとに、チェックが書かれる
// 線の長さ（pathLength）を 1 にそろえ、CSS で「見えている長さ」を 0 から 1 へ伸ばしている
function CheckMark({ label }) {
  return (
    <svg className="payment-done-mark" viewBox="0 0 120 120" role="img" aria-label={label}>
      <circle
        className="payment-done-circle"
        cx="60" cy="60" r="52"
        pathLength="1"
        // 真上（時計の12時）から描き始める
        transform="rotate(-90 60 60)"
      />
      <path className="payment-done-check" d="M38 62 L54 78 L84 40" pathLength="1" />
    </svg>
  )
}

// リースの葉（輪のまわりに、内側・外側を交互にずらして並べる）
const LEAF_COUNT = 18
const leaves = Array.from({ length: LEAF_COUNT }, (_, i) => {
  const angle = (360 / LEAF_COUNT) * i - 90
  const offset = i % 2 === 0 ? 4 : -4
  return { angle, offset, delay: 0.45 + i * 0.03 }
})
// 赤い実（リボンのある下のほうは避ける）
const berries = [-60, -20, 20, 60, 150, 210].map((deg, i) => ({
  x: 60 + 52 * Math.cos(((deg - 90) * Math.PI) / 180),
  y: 60 + 52 * Math.sin(((deg - 90) * Math.PI) / 180),
  delay: 0.95 + i * 0.05,
}))

// 金色のベル1つ分。リボンの結び目（60, 110）からひもで下げ、ひもの付け根を軸に揺らす
// x … ベルの中心の横位置、delay … 揺れ始めを少しずらす秒数（2つが同じに揺れないように）
function Bell({ x, delay }) {
  const top = 119
  return (
    <g className="wreath-bell" style={{ transformOrigin: `${x}px ${top - 6}px`, animationDelay: `1.35s, ${1.9 + delay}s` }}>
      <path className="wreath-bell-string" d={`M60 112 L${x} ${top - 6}`} />
      <path
        className="wreath-bell-body"
        d={`M${x - 5} ${top + 6} Q${x - 5} ${top - 5} ${x} ${top - 6} Q${x + 5} ${top - 5} ${x + 5} ${top + 6} L${x + 6.5} ${top + 8} L${x - 6.5} ${top + 8} Z`}
      />
      <circle className="wreath-bell-clapper" cx={x} cy={top + 9.5} r="1.8" />
    </g>
  )
}

// 12月の見た目：輪が描かれ、葉と実が出て、リボンとベルが付き、最後にチェックが書かれてベルが揺れる
function WreathMark({ label }) {
  return (
    <svg className="payment-done-mark wreath" viewBox="0 0 120 120" role="img" aria-label={label}>
      {/* 輪（土台のつる） */}
      <circle
        className="wreath-ring"
        cx="60" cy="60" r="52"
        pathLength="1"
        transform="rotate(-90 60 60)"
      />
      {/* 葉 */}
      {leaves.map((leaf, i) => (
        <g key={i} transform={`rotate(${leaf.angle} 60 60)`}>
          <ellipse
            className={'wreath-leaf' + (i % 2 ? ' dark' : '')}
            cx={60 + 52 + leaf.offset} cy="60" rx="5" ry="9"
            style={{ animationDelay: `${leaf.delay}s` }}
          />
        </g>
      ))}
      {/* 赤い実 */}
      {berries.map((berry, i) => (
        <circle
          key={i}
          className="wreath-berry"
          cx={berry.x} cy={berry.y} r="4"
          style={{ animationDelay: `${berry.delay}s` }}
        />
      ))}
      {/* 下のリボン */}
      <g className="wreath-bow">
        <path d="M60 110 L45 101 L46 117 Z" />
        <path d="M60 110 L75 101 L74 117 Z" />
        <path d="M57 112 L50 126 L55 125 L60 115 Z" />
        <path d="M63 112 L70 126 L65 125 L60 115 Z" />
        <circle cx="60" cy="110" r="4" />
      </g>
      {/* リボンの結び目からぶら下がる金色のベル（2つ） */}
      <Bell x={51} delay={0} />
      <Bell x={69} delay={0.12} />
      {/* 中央のチェック */}
      <path className="wreath-check" d="M40 61 L54 75 L81 43" pathLength="1" />
    </svg>
  )
}
