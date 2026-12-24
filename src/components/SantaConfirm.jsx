import { useLayoutEffect, useRef, useState } from 'react'
import { useSeasonal } from '../lib/seasonal.js'
import { snowSeason } from '../lib/snowSeason.js'
import { UserIcon } from './icons.jsx'
import SantaRunner from './SantaRunner.jsx'
import { STORAGE_KEY } from '../lib/accountStore.js'
import { useI18n } from '../i18n/useI18n.js'
import './SantaConfirm.css'

const WAIT_MS = 5000

// 送金前の確認と、確定までの取り消しを担当する。
// 実際にデモ口座を更新するのは、親から受け取った onConfirm だけ。
export default function SantaConfirm({
  recipient, amount, balance, message, onEdit, onConfirm,
  requestHash = null, payerName,
}) {
  const { t, money } = useI18n()
  const isPayment = requestHash !== null
  // 対応表の名前の先頭（送金なら sendReview、支払いなら payReview のように使い分ける）
  const kind = isPayment ? 'pay' : 'send'
  const expectedHash = requestHash ?? ('#send/' + recipient.id)
  const [phase, setPhase] = useState('ready')
  const [elapsed, setElapsed] = useState(0)
  const [isDecember, setIsDecember] = useState(false)
  const seasonal = useSeasonal()
  const slow = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const pending = useRef(null)
  const heading = useRef(null)
  const waiting = phase === 'waiting'
  const remaining = Math.ceil((WAIT_MS - elapsed) / 1000)
  const short = amount > balance

  // Reactの再描画を待たずに、予約を無効化する。
  function clearPending() {
    const job = pending.current
    if (!job) return
    pending.current = null
    cancelAnimationFrame(job.frame)
  }

  function cancel() {
    if (!pending.current) return
    clearPending()
    setElapsed(0)
    setPhase('cancelled')
  }

  useLayoutEffect(() => {
    heading.current?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
    const hide = () => { if (document.hidden) cancel() }
    const escape = event => { if (event.key === 'Escape') cancel() }
    const storage = event => {
      if (event.key === null || event.key === STORAGE_KEY) cancel()
    }
    document.addEventListener('visibilitychange', hide)
    window.addEventListener('pagehide', cancel)
    window.addEventListener('hashchange', cancel)
    window.addEventListener('keydown', escape)
    window.addEventListener('storage', storage)
    return () => {
      clearPending()
      document.removeEventListener('visibilitychange', hide)
      window.removeEventListener('pagehide', cancel)
      window.removeEventListener('hashchange', cancel)
      window.removeEventListener('keydown', escape)
      window.removeEventListener('storage', storage)
    }
  }, [])

  function start() {
    if (pending.current || document.hidden || short || amount < 1 || !Number.isSafeInteger(amount)) return
    // 通常送金と請求のどちらでも、開いた時と同じ宛先でのみ開始する。
    if (isPayment && !requestHash.startsWith('#request?')) return
    if (window.location.hash !== expectedHash) return
    const job = { start: performance.now(), frame: 0, hash: window.location.hash }
    // ボタンを押したときに12月か。雪と同じく日本時間で判定する（端末の時間帯の設定に左右されない）
    setIsDecember(snowSeason().active)
    pending.current = job
    setElapsed(0)
    setPhase('waiting')

    function tick() {
      if (pending.current !== job) return
      if (document.hidden || window.location.hash !== job.hash) return cancel()
      const ms = performance.now() - job.start
      if (ms < WAIT_MS) {
        setElapsed(slow ? Math.floor(ms / 1000) * 1000 : ms)
        job.frame = requestAnimationFrame(tick)
        return
      }
      // 先に予約を取り除き、同じ予約で2回確定しないようにする。
      pending.current = null
      onConfirm()
    }
    job.frame = requestAnimationFrame(tick)
  }

  const stopped = phase === 'cancelled'
  const note = waiting
    ? t('waitingNote')
    : stopped ? t(kind + 'CancelledNote')
    : short ? t(isPayment ? 'insufficient' : 'sendShortNote')
    : t('readyNote')

  return (
    <main className="home santa-review">
      <header>
        <h1 tabIndex={-1} ref={heading} aria-live="polite">
          {t(kind + (waiting ? 'Waiting' : stopped ? 'Cancelled' : 'Review'))}
        </h1>
      </header>
      <div className="profile santa-recipient">
        <span className="avatar" aria-hidden="true"><UserIcon user={recipient} /></span>
        <div>
          {isPayment && <small>{t('payTo')}</small>}
          <strong>{t('personName', { name: recipient.name })}</strong>
          <small>{t('accountNumber')}{'　'}•••• {String(recipient.kozaBango).slice(-4)}</small>
        </div>
      </div>
      <div className="santa-total">
        {t(kind + 'Total')}
        <strong>{money(amount)}</strong>
      </div>
      {isPayment && <div className="santa-row">{t('payer')}<b>{t('personName', { name: payerName })}</b></div>}
      <div className="santa-row">{t(kind + 'Before')}<b>{money(balance)}</b></div>
      <div className="santa-row">{t(kind + 'After')}<b>{short ? '―' : money(balance - amount)}</b></div>
      {message && <div className="santa-row">{t(kind + 'Message')}<b>{message}</b></div>}

      <div className="santa-stage">
        {/* 12月で、設定メニューの「冬の演出」がオンのときだけサンタを出す */}
        {waiting && isDecember && seasonal && <SantaRunner elapsed={elapsed} duration={WAIT_MS} />}
        <button className="santa-trigger" type="button"
          data-waiting={waiting} aria-describedby="santa-note"
          disabled={short && !waiting && !stopped}
          onClick={waiting ? cancel : stopped ? onEdit : start}
          onKeyDown={event => { if (event.repeat) event.preventDefault() }}>
          {waiting && <span className="santa-fill" aria-hidden="true"
            style={{ transform: 'scaleX(' + elapsed / WAIT_MS + ')' }} />}
          <span>
            {t(waiting ? kind + 'Cancel' : stopped ? kind + 'Back' : isPayment ? 'pay' : 'sendMoney')}
          </span>
          {waiting && <span className="santa-clock">{t('secondsLeft', { seconds: remaining })}</span>}
        </button>
      </div>
      <p id="santa-note" role="status">{note}</p>
      {!waiting && !stopped && <button type="button" className="santa-edit" onClick={onEdit}>
        {t(isPayment ? 'payBack' : 'editTransfer')}
      </button>}
    </main>
  )
}
