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

// 輪の上の点の位置（角度は 0 が真上、時計回り）
const onRing = (deg, r = 46) => ({
  x: 60 + r * Math.sin((deg * Math.PI) / 180),
  y: 60 - r * Math.cos((deg * Math.PI) / 180),
})
// ヒイラギの飾り（葉2枚と赤い実3つ）を付ける場所：上・左・右
const hollies = [0, -100, 100].map(deg => ({ deg, ...onRing(deg) }))
// 葉：輪に沿って流れるように、3列（内・中・外）に重ねて並べる
// 列ごとに少し向きと色を変え、すき間なく重ねて、ふんわり茂った見た目にする
const LEAF_STEPS = 26
const leafRows = [
  { r: 41, lean: 35, shift: 0, tone: 'deep' },
  { r: 47, lean: 0, shift: 0.5, tone: 'mid' },
  { r: 52, lean: -22, shift: 0.25, tone: 'light' },
]
const leaves = leafRows.flatMap(row =>
  Array.from({ length: LEAF_STEPS }, (_, i) => {
    const deg = (360 / LEAF_STEPS) * (i + row.shift)
    return { ...onRing(deg, row.r), rot: deg + 90 + row.lean, tone: row.tone }
  })
)
// 輪の上の小さな白い点（雪の粒のような飾り）
const dots = [-150, -55, 45, 150, 205, 160].map(deg => onRing(deg, 47))

// 金色のベル1つ分。リボンの結び目（60, 110）からひもで下げ、ひもの付け根を軸に揺らす
// x … ベルの中心の横位置、delay … 揺れ始めを少しずらす秒数（2つが同じに揺れないように）
function Bell({ x, delay }) {
  const top = 119
  return (
    <g className="wreath-bell" style={{ transformOrigin: `${x}px ${top - 6}px`, animationDelay: `${0.55 + delay}s, ${1.45 + delay}s` }}>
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
      {/* 輪：土台の上に、とがった葉を流れるように重ねる */}
      <circle className="wreath-ring" cx="60" cy="60" r="47" />
      {leaves.map((leaf, i) => (
        <path
          key={i}
          className={'wreath-leaf ' + leaf.tone}
          d="M0 0 C3.6 -3.5 3.6 -9 0 -13 C-3.6 -9 -3.6 -3.5 0 0 Z"
          transform={`translate(${leaf.x} ${leaf.y}) rotate(${leaf.rot})`}
        />
      ))}
      {/* 白い点 */}
      {dots.map((d, i) => (
        <circle key={i} className="wreath-dot" cx={d.x} cy={d.y} r="1.6" />
      ))}
      {/* ヒイラギ（葉2枚と実3つ） */}
      {hollies.map((h, i) => (
        <g key={i} transform={`translate(${h.x} ${h.y}) rotate(${h.deg})`}>
          <ellipse className="wreath-holly" cx="-7" cy="-1" rx="8" ry="4" transform="rotate(-20 -7 -1)" />
          <ellipse className="wreath-holly" cx="7" cy="-1" rx="8" ry="4" transform="rotate(20 7 -1)" />
          <circle className="wreath-berry" cx="-2.8" cy="1.5" r="3" />
          <circle className="wreath-berry" cx="2.8" cy="1.5" r="3" />
          <circle className="wreath-berry" cx="0" cy="-2.6" r="3" />
          <circle className="wreath-berry-shine" cx="-0.8" cy="-3.6" r="0.9" />
        </g>
      ))}
      {/* 下のリボン：丸みのある蝶結び */}
      <g className="wreath-bow">
        <path d="M60 108 C52 97 39 98 41 107 C42 114 53 113 60 108 Z" />
        <path d="M60 108 C68 97 81 98 79 107 C78 114 67 113 60 108 Z" />
        <path d="M58 109 C55 115 51 119 47 123 L52 123 L54 126 C57 121 59 115 60 110 Z" />
        <path d="M62 109 C65 115 69 119 73 123 L68 123 L66 126 C63 121 61 115 60 110 Z" />
        <circle cx="60" cy="108" r="4.5" />
        <circle className="wreath-bow-shine" cx="58.6" cy="106.6" r="1.3" />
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

// リースのうしろを、トナカイが引くサンタのそりが飛ぶ。DVD の画面のように斜めに飛び、四方の端で跳ね返る（左右の端では向きも変える）（飾りなので読み上げない）
function SantaSky() {
  return (
    <svg className="santa-sky" viewBox="0 0 300 170" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
      {/* そりとトナカイ（左から右へ） */}
      <g className="santa-sleigh-y">
      <g className="santa-sleigh">
        <g className="santa-sleigh-bob">
          {/* 手綱 */}
          <path className="santa-rein" d="M14 4 Q34 -2 48 6 L68 6" />
          {/* そり */}
          <path className="santa-sleigh-body" d="M0 12 L24 12 Q28 12 28 8 L28 5 L22 5 L20 8 L5 8 Q0 8 0 12 Z" />
          <path className="santa-runner" d="M-3 16 L26 16 Q31 16 32 12" />
          <path className="santa-runner" d="M5 12 L5 16 M20 12 L20 16" />
          {/* サンタ（赤い服と帽子） */}
          <circle className="santa-suit" cx="12" cy="5" r="4.5" />
          <circle className="santa-face" cx="13" cy="-1" r="2.4" />
          <path className="santa-suit" d="M10.5 -2 L15.5 -2 L11 -7 Z" />
          <circle className="santa-pom" cx="11" cy="-7" r="1.1" />
          {/* トナカイ（2頭） */}
          <Reindeer x={46} />
          <Reindeer x={68} />
        </g>
      </g>
      </g>
    </svg>
  )
}

// かわいいトナカイ（右向き）：丸い頭、大きな目、赤い鼻、ほっぺ、短い足
function Reindeer({ x }) {
  return (
    <g className="santa-reindeer" transform={`translate(${x} 0)`}>
      <path className="santa-leg" d="M-4 9.5 L-4.5 13.5 M-1.5 10 L-1.5 14 M2 10 L2 14 M4.5 9.5 L5 13.5" />
      <circle className="santa-deer-light" cx="-6.6" cy="5.6" r="1.3" />
      <ellipse className="santa-silhouette" cx="0" cy="7" rx="6.5" ry="3.6" />
      <ellipse className="santa-deer-light" cx="0.5" cy="8.4" rx="4" ry="1.7" />
      <path className="santa-antler" d="M6.4 -1.6 L5.4 -5.6 M5.8 -4 L3.8 -5.2 M8.6 -1.6 L9.6 -5.6 M9.2 -4 L11.2 -5.2" />
      <ellipse className="santa-silhouette" cx="4.6" cy="-0.4" rx="1.7" ry="0.8" transform="rotate(-30 4.6 -0.4)" />
      <circle className="santa-silhouette" cx="7.6" cy="1.6" r="3.8" />
      <ellipse className="santa-deer-light" cx="10.2" cy="3.1" rx="2.1" ry="1.6" />
      <circle className="santa-blush" cx="7.9" cy="3.4" r="0.8" />
      <circle className="santa-eye" cx="8.4" cy="0.7" r="0.8" />
      <circle className="santa-eye-shine" cx="8.7" cy="0.4" r="0.28" />
      <circle className="santa-nose" cx="12.2" cy="2.7" r="1.15" />
    </g>
  )
}
