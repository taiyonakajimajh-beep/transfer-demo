import { useRef, useState } from 'react'
import SplitSlot from '../components/SplitSlot.jsx'
import { slotPlan, slotShares } from '../lib/splitSlot.js'
import { UserIcon } from '../components/icons.jsx'
import DigitInput, { AmountInput } from '../components/DigitInput.jsx'
import { normalizeDigits, parseAmount } from '../lib/digits.js'
import { findRecipient } from '../lib/recipients.js'
import { calculateGroup } from '../lib/groupRequest.js'
import { MESSAGE_LIMIT } from '../lib/limits.js'
import { yen } from '../lib/format.js'
import './GroupRequestPage.css'

export default function GroupRequestPage({ owner, users, onSend, onBack, onStatus, onHome }) {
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
    if (!person) return setLookupError(error.replace('送金', '請求'))
    if (ids.includes(person.id)) return setLookupError('すでに選択されています。')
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
      <span>端数スロット・{participants.length}人で割り勘</span>
      <strong>{yen(drawn.total)}</strong>
      <p>基本額<b>{yen(plan.base)} × {participants.length}人</b></p>
      <p>端数の負担<b>{winnerId === owner.id ? '自分' : selected.find(p => p.id === winnerId)?.name} ＋{yen(plan.remainder)}</b></p>
      <p>自分の負担額<b>{yen(drawn.mine)}</b></p>
      <p>請求合計（{count}人分）<b>{yen(drawn.target)}</b></p>
    </section>
  ) : valid && (
    <section className="group-summary" aria-live="polite">
      <span>{!split ? '1人あたりの請求額'
        : includeSelf ? '1人あたり（自分を含む' + (count + 1) + '人で割る）'
        : '1人あたり（相手の' + count + '人で割る）'}</span>
      <strong>{yen(result.amount)}</strong>
      {split && <p>合計金額<b>{yen(result.total)}</b></p>}
      {split && <p>自分の負担額<b>{yen(result.mine)}</b></p>}
      <p>請求合計（{count}人分）<b>{yen(result.target)}</b></p>
      {result.remainder > 0 && <small>通常の割り勘では、余った{result.remainder}円を自分が負担します。</small>}
    </section>
  )

  if (phase === 'sent') return (
    <main className="home group-screen">
      <h1 role="status">{count}人に請求を送りました</h1>
      <p className="group-hint">相手の「お知らせ」に届きます。まだお金は移動していません。</p>
      {breakdown}
      <button className="group-primary" onClick={onStatus}>お知らせで回収状況を見る</button>
      <button className="group-sub" onClick={onHome}>口座ホームへ戻る</button>
    </main>
  )

  if (phase === 'review') return (
    <main className="home group-screen">
      <button className="group-back" onClick={() => go('edit')}>← 内容を修正する</button>
      <h1>{split ? '割り勘の確認' : '一括請求の確認'}</h1>
      {breakdown}
      <h2>請求先（{count}人）</h2>
      <ul className="group-check">
        {selected.map(u => <li key={u.id}>
          <span>{u.name}<small>口座番号　{u.kozaBango}</small></span>
          {valid && <b>{yen(drawn ? drawn.amounts[u.id] : result.amount)}</b>}
        </li>)}
      </ul>
      {message.trim() && <p className="group-memo">{message.trim()}</p>}
      <p className="group-hint">自分には請求しません。相手が支払うと残高に反映されます。</p>
      {(!valid || error) && <p role="alert">{error || '相手と金額を確認してください。'}</p>}
      <button className="group-primary" disabled={!valid} onClick={submit}>
        {count}人にまとめて請求する
      </button>
    </main>
  )

  return (
    <main className="home group-screen">
      <button className="group-back" onClick={onBack}>← 請求方法を選ぶ</button>
      <h1>割り勘・一括請求</h1>
      <div className="group-tabs" role="group" aria-label="計算方法">
        <button aria-pressed={split} onClick={() => setMode('split')}>割り勘</button>
        <button aria-pressed={!split} onClick={() => setMode('each')}>一括請求</button>
      </div>
      <p className="group-hint">{split
        ? (includeSelf
          ? '合計金額を、自分と選んだ相手で分けます。'
          : '合計金額を、選んだ相手だけで分けます（端数以外は自分の負担なし）。')
        : '選んだ相手に、それぞれ同じ金額を請求します。'}</p>
      {/* 割り勘のときは、見出しのすぐ右に「自分も割り勘に含める」を置く */}
      <div className="group-value-head">
        <h2><label htmlFor="group-value">{split ? '合計金額' : '1人あたりの金額'}</label></h2>
        {split && (
          <label className="group-include-self">
            <input type="checkbox" checked={includeSelf} onChange={e => setIncludeSelf(e.target.checked)} />
            自分も割り勘に含める
          </label>
        )}
      </div>
      <div className="group-input">
        <AmountInput aria-invalid={!!amountError} id="group-value" key={mode} autoComplete="off" placeholder={split ? '例：18500' : '例：3700'}
          value={values[mode]} onValueChange={text => setValues({ ...values, [mode]: text })} />
        <span>円</span>
      </div>
      {amountError && <p role="alert">{amountError}</p>}
      <div className="group-line">
        <h2>請求する相手（{count}人）</h2>
        {people.length > 0 && <button onClick={() => setIds(all ? [] : people.map(u => u.id))}>
          {all ? 'すべて解除' : '全員選択'}
        </button>}
      </div>
      {people.map(u => <label key={u.id} className="group-person">
        <input type="checkbox" checked={ids.includes(u.id)}
          onChange={e => setIds(e.target.checked ? [...ids, u.id] : ids.filter(id => id !== u.id))} />
        <span className="avatar" aria-hidden="true"><UserIcon user={u} /></span>
        <span>{u.name}<small>口座番号　{u.kozaBango}</small></span>
      </label>)}
      <details open={people.length === 0} className="group-lookup">
        <summary>口座番号で相手を追加</summary>
        <form onSubmit={event => { event.preventDefault(); add() }}>
          <DigitInput aria-label="口座番号（7桁）" autoComplete="off" placeholder="口座番号（7桁）"
            value={number} maxLength={7}
            onPaste={event => {
              const field = event.currentTarget
              const digits = normalizeDigits(event.clipboardData.getData('text'))
              if (digits.length + number.length - (field.selectionEnd - field.selectionStart) > 7) {
                event.preventDefault()
                setNumber('')
                setLookupError('7桁の番号を入力してください。')
              }
            }}
            onValueChange={digits => {
              setNumber(digits.length <= 7 ? digits : '')
              setLookupError(digits.length <= 7 ? '' : '7桁の番号を入力してください。')
            }} />
          <button>追加</button>
        </form>
        <small>今回の請求先にだけ追加します。</small>
        {lookupError && <p role="alert">{lookupError}</p>}
      </details>
      {breakdown}
      {plan && (
        <div className="slot-option">
          <button type="button" className="group-sub" onClick={() => go('slot')}>
            端数スロットで決める
          </button>
          <small>基本は1人{yen(plan.base)}。抽選で決まった1人が残りの{yen(plan.remainder)}を負担します。</small>
        </div>
      )}
      {input && count > 0 && result.error && <p role="alert">{result.error}</p>}
      {!count && <p className="group-hint">相手を1人以上選んでください。</p>}
      <h2><label htmlFor="group-message">メッセージ（任意）</label></h2>
      <input id="group-message" maxLength={MESSAGE_LIMIT} value={message} placeholder="例：忘年会の会費"
        onChange={e => setMessage(e.target.value)} />
      <button disabled={!valid} className="group-primary" onClick={() => go('review')}>
        {plan ? '通常の割り勘で確認する' : '請求内容を確認する'}
      </button>
    </main>
  )
}
