import './SantaRunner.css'

// 送金確認のカウントダウン中に、ゲージの先をロープで引っぱって走るサンタ（12月だけ。飾りなので読み上げない）
// elapsed … 経過ミリ秒、duration … カウントダウン全体のミリ秒（ゲージと同じ値で動かす）
export default function SantaRunner({ elapsed, duration }) {
  const p = elapsed / duration
  const step = elapsed * Math.PI * 2 / 520
  const stride = Math.sin(step)
  const lift = Math.cos(step)
  // ゲージが追いついたら振り向き、ロープが張ると足が浮く。
  const turn = smoothStep(0.58, 0.81, p)
  const pull = smoothStep(0.81, 0.9, p)
  const hop = Math.sin(Math.PI * turn)
  const facing = 1 - 2 * turn
  const bounce = -3 * Math.abs(lift) * (1 - pull)
  const offset = 12 - 48 * p + 14 * Math.sin(Math.PI * p) - 34 * turn + 9 * pull
  const left = 'calc(' + p * 100 + '% + ' + offset + 'px)'
  const ropeX = (-offset + 6 - 12 * p) * 96 / 36
  const handX = 46 - 33 * facing
  const handY = 59 + bounce - 11 * hop - pull * (9 + 3 * lift)
  const tilt = pull * (24 + 5 * stride)

  return (
    <svg className="santa-runner" style={{ left }} viewBox="0 0 92 96" aria-hidden="true">
      <path d={`M${handX} ${handY} L${ropeX} 99`} fill="none" stroke="currentColor" strokeWidth="3.5" />
      <circle cx={ropeX} cy="99" r="5" fill="#f7c16a" stroke="currentColor" strokeWidth="2" />
      <ellipse cx="49" cy="91" rx="31" ry="4" fill="#426786" opacity=".22"/>
      <g transform={`translate(${handX} ${handY}) rotate(${tilt}) scale(${facing} 1) translate(-13 ${-59 - bounce})`}
        stroke="#502332" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
      <g transform={`translate(${-stride * 8} ${Math.min(lift, 0) * 6})`}><path fill="#a9122b" d="M54 70H67V86H54Z"/><path fill="#302638" d="M54 81H67L68 90H46Q43 82 54 84Z"/></g>
      <g transform={`translate(${stride * 8} ${-Math.max(lift, 0) * 6})`}><path fill="#ce162a" d="M34 70H47V86H34Z"/><path fill="#35293b" d="M34 81H47L48 90H25Q24 82 34 84Z"/><path stroke="#725963" d="M27 87 32 86"/></g>
      <g transform={`translate(0 ${bounce})`}>
      <path fill="#007566" d="M64 42Q53 20 67 27Q75 13 77 30Q92 24 78 44C105 88 57 79 55 69Z"/>
      <path d="M65 40L78 37" stroke="#f9bd44" strokeWidth="4"/>
      <path fill="#ffdd7e" stroke="none" d="M78 49 80 54 85 55 81 58 82 63 78 60 74 63 75 58 71 55 76 54Z"/>
      <path fill="#f22f37" d="M41 39C27 42 19 66 24 75Q43 82 68 74C74 60 65 45 56 41Z"/>
      <path fill="#a90b24" stroke="none" d="M60 48Q76 75 60 73L46 74Q63 65 60 48Z"/>
      <path fill="#fff6e8" d="M23 72Q44 77 68 70Q74 70 71 77Q50 83 23 79Q18 77 23 72Z"/>
      <path fill="#342638" d="M24 63Q49 69 69 61L69 68Q44 74 23 70Z"/>
      <rect x="32" y="64" width="11" height="9" rx="1" fill="#ffcf57"/><path d="M36 68H39" strokeWidth="3"/>
      <g transform={`rotate(${stride * 3} 42 38)`}>
      <path fill="#fff9ed" d="M26 26Q11 28 19 44Q12 51 21 55Q20 62 32 61Q38 70 47 60Q58 62 60 54Q71 52 68 40L62 27Z"/>
      <path fill="#ffbb91" d="M26 26Q13 44 35 47L52 43Q63 39 57 30Z"/>
      <circle cx="55" cy="39" r="5" fill="#ffad82"/>
      <ellipse cx="42" cy="41" rx="5" ry="3" fill="#f97966" stroke="none"/>
      <g fill="#352535" stroke="none"><ellipse cx="26" cy="36" rx="1.9" ry="2.9"/><ellipse cx="40" cy="36" rx="2.1" ry="2.9"/></g>
      <path d="M23 32 27 31M37 31 42 32" stroke="#fff" strokeWidth="2.5"/>
      <path d="M27 49Q32 60 38 49" fill="#83273a"/>
      <path fill="white" d="M31 43Q27 40 22 44Q18 48 14 45Q16 55 30 50Q42 56 49 45Q42 49 38 44Q36 42 31 43Z"/>
      <ellipse cx="30" cy="42" rx="5" ry="4" fill="#f78c6d"/>
      <path fill="#e81d34" d="M19 26Q29-7 56 9Q66 15 82 12L72 23 56 26 57 30Z"/>
      <path fill="#ad0827" stroke="none" d="M47 15Q59 23 78 15L72 22 54 28Z"/>
      <path fill="#fffdf5" d="M19 21Q38 16 60 23Q68 27 61 34Q38 27 19 31Q12 26 19 21Z"/>
      <g transform={`translate(0 ${lift * 2})`}><circle cx="80" cy="16" r="7" fill="#fff9ed"/></g>
      </g>
      <path d="M54 55Q50 65 34 66L22 62 25 54 39 56" fill="#f22f37"/>
      <path fill="#fff9ed" d="M25 53Q31 54 27 66L19 64 21 53Z"/>
      <path fill="#007566" d="M21 54C12 43 2 54 9 61Q13 65 21 63Z"/>
      </g></g>
    </svg>
  )
}

function smoothStep(start, end, value) {
  const t = Math.max(0, Math.min(1, (value - start) / (end - start)))
  return t * t * (3 - 2 * t)
}
