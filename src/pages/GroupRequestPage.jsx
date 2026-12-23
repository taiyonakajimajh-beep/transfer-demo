import { useRef, useState } from 'react'
import SplitSlot from '../components/SplitSlot.jsx'
import { slotPlan, slotShares } from '../lib/splitSlot.js'
import { UserIcon } from '../components/icons.jsx'
import DigitInput, { AmountInput } from '../components/DigitInput.jsx'
import { normalizeDigits, parseAmount } from '../lib/digits.js'
import { findRecipient } from '../lib/recipients.js'
import { calculateGroup } from '../lib/groupRequest.js'
import { MESSAGE_LIMIT } from '../lib/limits.js'
import { formatAmount } from '../lib/format.js'
import { useI18n } from '../i18n/useI18n.js'
import './GroupRequestPage.css'

export default function GroupRequestPage({ owner, users, onSend, onBack, onStatus, onHome }) {
  const { t, tText, money } = useI18n()
  const [mode, setMode] = useState('split')
  const [values, setValues] = useState({ split: '', each: '' })
  const [ids, setIds] = useState([])
  const [extra, setExtra] = useState([])
  const [number, setNumber] = useState('')
  const [lookupError, setLookupError] = useState('')
  const [message, setMessage] = useState('')
  const [phase, setPhase] = useState('edit')
  const [error, setError] = useState('')
  // 割り勘で、自分も人数に含めて負担するか（外すと相手の人数だけで割る）
  const [includeSelf, setIncludeSelf] = useState(true)
  const [winnerId, setWinnerId] = useState(null)
  const locked = useRef(false)
  const split = mode === 'split'
  const { digits: input, error: amountError } = parseAmount(values[mode])
  const people = users.filter(u => u.id !== owner.id &&
    (owner.recipientIds?.includes(u.id) || extra.includes(u.id)))
  const selected = people.filter(u => ids.includes(u.id))
  const count = selected.length
  const result = calculateGroup(mode, input, count, includeSelf)
  const valid = !result.error && count === ids.length
  const all = count > 0 && count === people.length

  const participants = includeSelf ? [{ ...owner, self: true }, ...selected] : selected
  const plan = split && valid && slotPlan(result.total, participants.length)
  const drawn = winnerId !== null && plan && participants.some(p => p.id === winnerId)
    ? slotShares(result.total, owner.id, ids, includeSelf, winnerId) : null

  function go(next) {
    if (next === 'edit') setWinnerId(null)
    setError('')
    setPhase(next)
    window.scrollTo(0, 0)
  }

  function add() {
    const { person, error } = findRecipient(users, owner, number)
    if (!person) return setLookupError(tText(error.replace('送金', '請求')))
    if (ids.includes(person.id)) return setLookupError(t('alreadySelected'))
    if (!people.some(u => u.id === person.id)) setExtra([...extra, person.id])
    setIds([...ids, person.id])
    setLookupError('')
    setNumber('')
  }

  function submit() {
    if (!valid || locked.current || phase !== 'review') return
    locked.current = true
    const failure = onSend({ mode, input, ids, message, includeSelf,
      ...(drawn ? { winnerId } : {}) })
    if (failure) {
      locked.current = false
      setError(failure)
      return
    }
    go('sent')
  }

  if (phase === 'slot') return (
    <main className="home group-screen">
      <SplitSlot total={result.total} people={participants}
        onBack={() => go('edit')}
        onNext={id => { setWinnerId(id); go('review') }} />
    </main>
  )

  const breakdown = drawn ? (
    <section className="group-summary" aria-live="polite">
      <span>{t('slotSummary', { count: participants.length })}</span>
      <strong>{money(drawn.total)}</strong>
      <p>{t('slotBase')}<b>{t('slotBaseLine', { amount: formatAmount(plan.base), count: participants.length })}</b></p>
      <p>{t('slotCoveredBy')}<b>{winnerId === owner.id ? t('slotYou') : selected.find(p => p.id === winnerId)?.name} {t('slotPlus', { amount: formatAmount(plan.remainder) })}</b></p>
      <p>{t('myShare')}<b>{money(drawn.mine)}</b></p>
      <p>{t('requestedTotal', { count })}<b>{money(drawn.target)}</b></p>
    </section>
  ) : valid && (
    <section className="group-summary" aria-live="polite">
      <span>{!split ? t('perPersonRequested')
        : includeSelf ? t('perPersonSelf', { count: count + 1 })
        : t('perPersonOthers', { count })}</span>
      <strong>{money(result.amount)}</strong>
      {split && <p>{t('totalAmount')}<b>{money(result.total)}</b></p>}
      {split && <p>{t('myShare')}<b>{money(result.mine)}</b></p>}
      <p>{t('requestedTotal', { count })}<b>{money(result.target)}</b></p>
      {result.remainder > 0 && <small>{t('remainder', { amount: formatAmount(result.remainder) })}</small>}
    </section>
  )

  if (phase === 'sent') return (
    <main className="home group-screen">
      <h1 role="status">{t('groupSent', { count })}</h1>
      <p className="group-hint">{t('groupSentHint')}</p>
      {breakdown}
      <button className="group-primary" onClick={onStatus}>{t('seeProgress')}</button>
      <button className="group-sub" onClick={onHome}>{t('backToAccountHome')}</button>
    </main>
  )

  if (phase === 'review') return (
    <main className="home group-screen">
      <button className="group-back" onClick={() => go('edit')}>← {t('editRequest')}</button>
      <h1>{t(split ? 'splitReview' : 'eachReview')}</h1>
      {breakdown}
      <h2>{t('requestedPeople', { count })}</h2>
      <ul className="group-check">
        {selected.map(u => <li key={u.id}>
          <span>{u.name}<small>{t('accountNumber')}{'　'}{u.kozaBango}</small></span>
          {valid && <b>{money(drawn ? drawn.amounts[u.id] : result.amount)}</b>}
        </li>)}
      </ul>
      {message.trim() && <p className="group-memo">{message.trim()}</p>}
      <p className="group-hint">{t('groupReviewHint')}</p>
      {(!valid || error) && <p role="alert">{tText(error) || t('checkPeopleAndAmount')}</p>}
      <button className="group-primary" disabled={!valid} onClick={submit}>
        {t('requestFromAll', { count })}
      </button>
    </main>
  )

  return (
    <main className="home group-screen">
      <button className="group-back" onClick={onBack}>← {t('requestChoice')}</button>
      <h1>{t('choiceGroup')}</h1>
      <div className="group-tabs" role="group" aria-label={t('calculationMethod')}>
        <button aria-pressed={split} onClick={() => setMode('split')}>{t('splitBill')}</button>
        <button aria-pressed={!split} onClick={() => setMode('each')}>{t('groupRequest')}</button>
      </div>
      <p className="group-hint">{split
        ? (includeSelf
          ? t('splitHintSelf')
          : t('splitHintOthers'))
        : t('eachHint')}</p>
      {/* 割り勘のときは、見出しのすぐ右に「自分も割り勘に含める」を置く */}
      <div className="group-value-head">
        <h2><label htmlFor="group-value">{t(split ? 'totalAmount' : 'perPersonAmount')}</label></h2>
        {split && (
          <label className="group-include-self">
            <input type="checkbox" checked={includeSelf} onChange={e => setIncludeSelf(e.target.checked)} />
            {t('includeSelf')}
          </label>
        )}
      </div>
      <div className="group-input">
        <AmountInput aria-invalid={!!amountError} id="group-value" key={mode} autoComplete="off" placeholder={t(split ? 'splitExample' : 'eachExample')}
          value={values[mode]} onValueChange={text => setValues({ ...values, [mode]: text })} />
        <span>{t('yenUnit')}</span>
      </div>
      {amountError && <p role="alert">{tText(amountError)}</p>}
      <div className="group-line">
        <h2>{t('requestPeople', { count })}</h2>
        {people.length > 0 && <button onClick={() => setIds(all ? [] : people.map(u => u.id))}>
          {t(all ? 'clearAll' : 'selectAll')}
        </button>}
      </div>
      {people.map(u => <label key={u.id} className="group-person">
        <input type="checkbox" checked={ids.includes(u.id)}
          onChange={e => setIds(e.target.checked ? [...ids, u.id] : ids.filter(id => id !== u.id))} />
        <span className="avatar" aria-hidden="true"><UserIcon user={u} /></span>
        <span>{u.name}<small>{t('accountNumber')}{'　'}{u.kozaBango}</small></span>
      </label>)}
      <details open={people.length === 0} className="group-lookup">
        <summary>{t('addByNumber')}</summary>
        <form onSubmit={event => { event.preventDefault(); add() }}>
          <DigitInput aria-label={t('accountNumber7')} autoComplete="off" placeholder={t('accountNumber7')}
            value={number} maxLength={7}
            onPaste={event => {
              const field = event.currentTarget
              const digits = normalizeDigits(event.clipboardData.getData('text'))
              if (digits.length + number.length - (field.selectionEnd - field.selectionStart) > 7) {
                event.preventDefault()
                setNumber('')
                setLookupError(t('enter7Digits'))
              }
            }}
            onValueChange={digits => {
              setNumber(digits.length <= 7 ? digits : '')
              setLookupError(digits.length <= 7 ? '' : t('enter7Digits'))
            }} />
          <button>{t('add')}</button>
        </form>
        <small>{t('addOnlyNow')}</small>
        {lookupError && <p role="alert">{lookupError}</p>}
      </details>
      {breakdown}
      {plan && (
        <div className="slot-option">
          <button type="button" className="group-sub" onClick={() => go('slot')}>
            {t('slotOpen')}
          </button>
          <small>{t('slotOpenNote', { base: formatAmount(plan.base), rest: formatAmount(plan.remainder) })}</small>
        </div>
      )}
      {input && count > 0 && result.error && <p role="alert">{tText(result.error)}</p>}
      {!count && <p className="group-hint">{t('choosePeople')}</p>}
      <h2><label htmlFor="group-message">{t('messageOptional')}</label></h2>
      <input id="group-message" maxLength={MESSAGE_LIMIT} value={message} placeholder={t('groupMessageExample')}
        onChange={e => setMessage(e.target.value)} />
      <button disabled={!valid} className="group-primary" onClick={() => go('review')}>
        {t(plan ? 'reviewNormalSplit' : 'reviewRequest')}
      </button>
    </main>
  )
}
