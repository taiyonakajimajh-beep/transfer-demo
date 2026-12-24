import { useState, useEffect, useRef } from 'react'
import { slotPlan, drawIndex } from '../lib/splitSlot.js'
import { formatAmount } from '../lib/format.js'
import { useI18n } from '../i18n/useI18n.js'
import { startSlotSound } from '../lib/slotSound.js'
import './SplitSlot.css'

const steps = 24
const duration = 3100
// 人の抽選とは独立して、最後の動きだけを選ぶ。
function chooseFinish() {
  const r = Math.random()
  if (r < 0.50) return 'normal'
  if (r < 0.75) return 'slide'
  if (r < 0.90) return 'back'
  return 'again'
}

// どの演出も最初の24コマでいったん静止。最後の位置から逆算して名前を並べる。
function finishPlan(kind, count) {
  if (kind === 'slide') return { delta: 1, pause: 560, move: 340 }
  if (kind === 'back') return { delta: -1, pause: 640, move: 460 }
  if (kind === 'again') {
    // 再回転後の名前が仮停止と同じにならないようにする。
    return { delta: 7 % count === 0 ? 8 : 7, pause: 720, move: 1320 }
  }
  return { delta: 0, pause: 0, move: 0 }
}

export default function SplitSlot({ people, total, onBack, onNext }) {
  const { t, money } = useI18n()
  const label = p => p.self ? t('slotYou') : p.name
  const plan = slotPlan(total, people.length)
  const [sound, setSound] = useState(true)
  const [picked, setPicked] = useState(null)
  const [kind, setKind] = useState('normal')
  const strip = useRef(null)
  const animation = useRef(null)
  const [done, setDone] = useState(false)
  const [agreed, setAgreed] = useState(false)
  const audio = useRef(null)
  const timers = useRef([])
  const started = useRef(false)
  const [reduced, setReduced] = useState(false)
  useEffect(() => () => {
    if (animation.current !== null) cancelAnimationFrame(animation.current)
    timers.current.forEach(clearTimeout)
    audio.current?.close()
  }, [])
  // Hook（useState など）はすべてこの上で呼ぶ。途中で return すると、描き直しのたびに Hook の数が変わって壊れる
  if (!plan) return <button type="button" onClick={onBack}>{t('slotChanged')}</button>
  const { base, remainder } = plan
  const spinning = picked !== null && !done
  const winner = people[picked]

  function toggleAudio() {
    if (sound) {
      audio.current?.close()
      audio.current = null
    } else if (spinning) audio.current = startSlotSound()
    setSound(!sound)
  }

  function start() {
    if (!agreed || started.current) return
    started.current = true
    const index = drawIndex(people.length)
    const skip = Boolean(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
    const effect = skip ? 'normal' : chooseFinish()
    const { delta, pause, move } = finishPlan(effect, people.length)
    setReduced(skip)
    setKind(effect)
    setPicked(index)
    if (sound) audio.current = startSlotSound()
    const later = (fn, ms) => timers.current.push(setTimeout(fn, ms))
    const finish = () => {
      setDone(true)
      audio.current?.play('stop')
      later(() => audio.current?.play('bell'), 130)
      later(() => {
        audio.current?.close()
        audio.current = null
      }, 630)
    }
    if (skip) {
      later(finish, 100)
      return
    }

    let began
    let lastRow = -1
    let paused = false
    const frame = now => {
      if (began === undefined) began = now
      const elapsed = now - began
      const after = elapsed - duration
      if (after >= pause + move) {
        finish()
        return
      }
      let pos
      if (after < 0) {
        pos = steps * (1 - (1 - elapsed / duration) ** 2)
      } else {
        if (!paused) {
          paused = true
          audio.current?.play('stop')
          lastRow = steps
        }
        const t = Math.max(0, (after - pause) / move)
        // 逆戻りだけ、少し引っかかってから戻る。
        const progress = effect === 'back'
          ? t * t * (3 - 2 * t) - 0.10 * Math.sin(2 * Math.PI * t)
          : 1 - (1 - t) ** (effect === 'again' ? 2.4 : 2)
        pos = steps + delta * progress
      }
      if (strip.current) strip.current.style.transform = 'translateY(' + (-3 * pos) + 'rem)'
      const current = Math.round(pos)
      if (current !== lastRow) {
        if (current !== steps && current !== steps + delta) audio.current?.play('tick')
        lastRow = current
      }
      animation.current = requestAnimationFrame(frame)
    }
    animation.current = requestAnimationFrame(frame)
  }

  const rolling = spinning && !reduced
  const target = rolling ? steps + finishPlan(kind, people.length).delta : 0
  const frameCount = rolling ? Math.max(target, steps) + 3 : 3
  const row = i => {
    const offset = (picked ?? 0) + i - target - 1
    return people[((offset % people.length) + people.length) % people.length]
  }
  return (
    <section className="split-slot">
      <div className="slot-nav">
        <button type="button" onClick={onBack}>← {t('slotBack')}</button>
        <button type="button" className="slot-sound" onClick={toggleAudio} aria-pressed={sound}>
          <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 9h4l5-4v14l-5-4H3Z" />
            <path d={sound ? 'M16 8q4 4 0 8M19 5q7 7 0 14' : 'M16 9l6 6m0-6-6 6'} />
          </svg>{t('slotSound')} {sound ? 'ON' : 'OFF'}
        </button>
      </div>
      <h1>{t('slotTitle')}</h1>
      <p className="slot-guide">{t('slotGuide', { amount: formatAmount(total), count: people.length })}<br/>
        {t('slotGuideAmount', { base: formatAmount(base), high: formatAmount(base + remainder) })}</p>
      <div className="slot-machine" aria-hidden="true">
        <div className="slot-lights"><i />{t('slotRemainder', { amount: formatAmount(remainder) })}<i /></div>
        <div className="slot-drum">
          <div className="slot-window">
            <div key={rolling ? 'moving' : 'still'} ref={strip} style={{willChange: rolling ? 'transform' : 'auto'}}>
              {Array.from({length: frameCount}, (_, i) =>
                <div key={i}>{i === 1 && (!winner || (reduced && !done)) ? '？' : label(row(i))}</div>)}
            </div>
          </div>
        </div>
        <div className="slot-caption">{t(done ? 'slotDecided' : spinning ? 'slotSpinning' : 'slotCaption')}</div>
      </div>
      <div role="status" className="slot-status">
        {done ? t(winner.self ? 'slotResultYou' : 'slotResult', { name: winner.name, amount: formatAmount(remainder) }) : t(spinning ? 'slotSpinning' : 'slotMembers')}
      </div>
      <ul className="slot-members">
        {people.map(person => {
          const hit = done && person.id === winner.id
          return <li key={person.id} className={hit ? 'slot-hit' : ''}>
            <span>{label(person)}</span>
            {hit && <em>{t('slotPlus', { amount: formatAmount(remainder) })}</em>}
            <b>{done ? money(base + (hit ? remainder : 0)) : '—'}</b>
          </li>
        })}
      </ul>
      {picked === null && <label className="slot-agree">
        <input type="checkbox" checked={agreed} onChange={e => setAgreed(e.target.checked)} />
        {t('slotAgree')}
      </label>}
      {done ? <button type="button" className="group-primary" onClick={() => onNext(winner.id)}>{t('reviewRequest')}</button>
        : <button type="button" className="group-primary" disabled={!agreed || spinning} onClick={start}>
          {t(spinning ? 'slotSpinning' : 'slotSpin')}</button>}
      <small>{t('slotNotSent')}</small>
    </section>
  )
}
