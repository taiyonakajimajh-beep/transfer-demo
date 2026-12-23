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
    <div className="wreath-scene">
      <SantaSky />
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
    </div>
  )
}

// リースのうしろの空：星がまたたき、トナカイが引くサンタのそりが左から右へ飛んでいく（飾りなので読み上げない）
const stars = [
  [28, 22], [70, 48], [112, 16], [186, 30], [232, 54], [268, 20], [46, 112], [258, 118], [150, 132],
]

function SantaSky() {
  return (
    <svg className="santa-sky" viewBox="0 0 300 170" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect className="santa-sky-bg" x="0" y="0" width="300" height="170" rx="16" />
      {/* 月 */}
      <circle className="santa-sky-moon" cx="250" cy="40" r="15" />
      <circle className="santa-sky-bg-cut" cx="258" cy="35" r="13" />
      {/* 星 */}
      {stars.map(([x, y], i) => (
        <circle
          key={i}
          className="santa-sky-star"
          cx={x} cy={y} r={i % 3 === 0 ? 1.8 : 1.2}
          style={{ animationDelay: `${(i * 0.37) % 2}s` }}
        />
      ))}
      {/* そりとトナカイ（左から右へ） */}
      <g className="santa-sleigh">
        <g className="santa-sleigh-bob">
          {/* 手綱 */}
          <path className="santa-rein" d="M14 4 Q34 -2 48 6 L68 6" />
          {/* そり */}
          <path className="santa-silhouette" d="M0 12 L24 12 Q28 12 28 8 L28 5 L22 5 L20 8 L5 8 Q0 8 0 12 Z" />
          <path className="santa-runner" d="M-3 16 L26 16 Q31 16 32 12" />
          <path className="santa-runner" d="M5 12 L5 16 M20 12 L20 16" />
          {/* サンタ（赤い服と帽子） */}
          <circle className="santa-suit" cx="12" cy="5" r="4.5" />
          <circle className="santa-face" cx="13" cy="-1" r="2.4" />
          <path className="santa-suit" d="M10.5 -2 L15.5 -2 L11 -7 Z" />
          <circle className="santa-pom" cx="11" cy="-7" r="1.1" />
          {/* トナカイ（2頭） */}
          <Reindeer x={44} />
          <Reindeer x={64} />
        </g>
      </g>
    </svg>
  )
}

function Reindeer({ x }) {
  return (
    <g className="santa-silhouette-group" transform={`translate(${x} 0)`}>
      <ellipse className="santa-silhouette" cx="0" cy="7" rx="7" ry="2.8" />
      <path className="santa-leg" d="M-5 9 L-8 13 M-3 9 L-4 14 M4 9 L7 13 M5 9 L9 12" />
      <path className="santa-silhouette" d="M5 6 L8 1 L11 1 L12 3 L9 4 L7 7 Z" />
      <path className="santa-leg" d="M9 1 L8 -3 M8 -2 L6 -4 M10 1 L12 -3 M11.5 -2 L14 -3" />
    </g>
  )
}
