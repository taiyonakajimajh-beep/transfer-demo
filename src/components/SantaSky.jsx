import './SantaSky.css'

// リースのうしろを、トナカイが引くサンタのそりが飛ぶ。DVD の画面のように斜めに飛び、四方の端で跳ね返る（左右の端では向きも変える）（飾りなので読み上げない）
export default function SantaSky() {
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
          <path className="santa-sleigh-runner" d="M-3 16 L26 16 Q31 16 32 12" />
          <path className="santa-sleigh-runner" d="M5 12 L5 16 M20 12 L20 16" />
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
