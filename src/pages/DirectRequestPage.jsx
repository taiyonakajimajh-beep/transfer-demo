import { useState } from 'react'
import DigitInput, { AmountInput } from '../components/DigitInput.jsx'
import { normalizeDigits, parseAmount } from '../lib/digits.js'
import { UserIcon } from '../components/icons.jsx'
import './RequestPage.css'
import './DirectRequestPage.css'
import { findRecipient } from '../lib/recipients.js'
import { REQUEST_LIMIT, MESSAGE_LIMIT } from '../lib/limits.js'
import { yen } from '../lib/format.js'

// 相手を指定して請求を送る画面
// candidates … 選べる相手（登録している送金先）
// initialPartner … 最初から選んでおく相手（取引履歴から来たときなど。なければ null）
// onSend(toId, amount, message) … 送れたら null、送れなければエラーの文言を返す
export default function DirectRequestPage({ candidates, users, owner, onAddRecipient, initialPartner, onSend, onBack, onHome }) {
  const [partnerId, setPartnerId] = useState(initialPartner?.id ?? null)
  const [amountInput, setAmountInput] = useState('')
  const { digits, error: amountError } = parseAmount(amountInput)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [sent, setSent] = useState(null)

 
    // 新しい相手の追加（口座番号で検索する欄）
  const [adding, setAdding] = useState(false)
  const [number, setNumber] = useState('')
  const [searched, setSearched] = useState(false)
  const [tooLong, setTooLong] = useState(false)
  const [remember, setRemember] = useState(true)
  const [addedPerson, setAddedPerson] = useState(null)
  const found = searched ? findRecipient(users, owner, number) : {}
  // 送金用の文言なので、自分の口座のときだけ請求用に言い換える
  const searchError = tooLong
    ? '8桁以上の番号は入力できません。口座番号を確認してください。'
    : found.error?.replace('送金', '請求')

  // 8桁以上を貼り付けたときに、先頭7桁で別の口座を検索しないようにする。
  const changeNumber = digits => {
    setSearched(false)
    setTooLong(digits.length > 7)
    if (digits.length <= 7) setNumber(digits)
  }

  const searchNumber = () => {
    setTooLong(false)
    setSearched(true)
  }

  // 一覧に出す相手：取引履歴から選んだ相手・今回追加した相手（未登録でも出す）＋登録済みの送金先
  const people = [initialPartner, addedPerson, ...candidates]
    .filter(Boolean)
    .filter((person, index, list) => list.findIndex(other => other.id === person.id) === index)

  // 検索した相手を選ぶ（「送金相手にも登録する」場合は登録もする）
  const chooseFound = () => {
    const { person, registered } = found
    if (remember && !registered && !onAddRecipient(person.id)) {
      setError('相手を登録できませんでした。もう一度お試しください。')
      return
    }
    setAddedPerson(person)
    setPartnerId(person.id)
    setAdding(false)
    setNumber('')
    setSearched(false)
    setError('')
  }

  const partner = people.find(person => person.id === partnerId)

  const amount = Number(digits)
  const isOver = amount > REQUEST_LIMIT
  const isValid = partner && digits !== '' && amount >= 1 && !isOver

  const handleSubmit = (event) => {
    event.preventDefault()
    if (!isValid) return
    const failure = onSend(partner.id, digits, message)
    if (failure) setError(failure)
    else setSent({ name: partner.name, amount })
  }

  if (sent) {
    return (
      <main className="home request direct-request">
        <section className="direct-request-done" aria-live="polite">
          <h1>請求を送りました</h1>
          <p>
            {sent.name}さんに{yen(sent.amount)}を請求しました。
            <br />
            支払われたかどうかは、口座ホームのベルのマーク（お知らせ）にある「自分が出した請求」で見られます。
          </p>
          <button type="button" className="request-copy" onClick={onHome}>
            口座ホームへ戻る
          </button>
        </section>
      </main>
    )
  }

  return (
    <main className="home request direct-request">
      <header className="heading">
        <button type="button" className="request-back" onClick={onBack}>
          ← 請求方法を選ぶ
        </button>
      </header>

      <h1 className="request-title">相手を指定して請求</h1>

      <form onSubmit={handleSubmit}>
        <section className="request-section" aria-labelledby="direct-request-to">
          <h2 id="direct-request-to">請求する相手</h2>
          {people.length === 0 ? (
            <p className="direct-request-empty">
              送金先が登録されていません。「送金する」から口座番号で相手を追加してください。
            </p>
          ) : (
            <ul className="direct-request-people">
              {people.map(person => (
                <li key={person.id}>
                  <button
                    type="button"
                    className={'direct-request-person' + (person.id === partnerId ? ' selected' : '')}
                    aria-pressed={person.id === partnerId}
                    onClick={() => {
                      setPartnerId(person.id)
                      setError('')
                    }}
                  >
                    <span className="avatar" aria-hidden="true"><UserIcon user={person} /></span>
                    <span className="direct-request-person-info">
                      <span className="direct-request-person-name">{person.name}</span>
                      <span className="direct-request-person-account">口座番号　{person.kozaBango}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}

          {/* 新しい相手を口座番号で探して追加する */}
          {!adding ? (
            <button type="button" className="direct-request-add" onClick={() => setAdding(true)}>
              ＋ 新しい相手を追加
            </button>
          ) : (
            <div className="direct-request-add-box">
              <label htmlFor="direct-request-number">口座番号（7桁）</label>
              <div className="direct-request-search">
                <DigitInput
                  id="direct-request-number"
                  maxLength={7}
                  aria-invalid={!!searchError}
                  aria-describedby="direct-request-number-error"
                  autoComplete="off"
                  placeholder="例：1234567"
                  value={number}
                  onValueChange={changeNumber}
                  onPaste={event => {
                    event.preventDefault()
                    const input = event.currentTarget
                    const pasted = normalizeDigits(event.clipboardData.getData('text'))
                    if (!pasted) return
                    changeNumber(number.slice(0, input.selectionStart) + pasted + number.slice(input.selectionEnd))
                  }}
                  onKeyDown={event => {
                    if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
                      event.preventDefault()
                      searchNumber()
                    }
                  }}
                />
                <button type="button" onClick={searchNumber}>検索する</button>
              </div>
              <div aria-live="polite">
                <div id="direct-request-number-error">
                  {searchError && <p className="request-error">{searchError}</p>}
                </div>
                {found.person && (
                  <div className="direct-request-found">
                    <span className="avatar" aria-hidden="true"><UserIcon user={found.person} /></span>
                    <span className="direct-request-person-info">
                      <span className="direct-request-person-name">{found.person.name}</span>
                      <span className="direct-request-person-account">口座番号　{found.person.kozaBango}</span>
                    </span>
                    {!found.registered && (
                      <label className="direct-request-remember">
                        <input
                          type="checkbox"
                          checked={remember}
                          onChange={event => setRemember(event.target.checked)}
                        />
                        送金相手にも登録する
                      </label>
                    )}
                    <button type="button" className="direct-request-choose" onClick={chooseFound}>
                      この人に請求する
                    </button>
                  </div>
                )}
              </div>
              <button type="button" className="direct-request-add-cancel" onClick={() => {
                setAdding(false)
                setNumber('')
                setTooLong(false)
                setSearched(false)
              }}>
                やめる
              </button>
            </div>
          )}
        </section>

        <section className="request-section">
          <h2><label htmlFor="direct-request-amount">請求金額</label></h2>
          <div className={'request-input' + (amountError || isOver ? ' error' : '')}>
            <AmountInput
              aria-invalid={!!amountError || isOver}
              id="direct-request-amount"
              type="text"
              placeholder="金額"
              value={amountInput}
              onValueChange={text => {
                setAmountInput(text)
                setError('')
              }}
            />
            <span>円</span>
          </div>
          <p className="request-error" aria-live="polite">
            {amountError}
            {isOver && `請求上限額（${yen(REQUEST_LIMIT)}）を超えています。`}
          </p>
        </section>

        <section className="request-section">
          <h2><label htmlFor="direct-request-message">メッセージ（任意）</label></h2>
          <textarea
            id="direct-request-message"
            className="request-message"
            placeholder="例：飲み会代お願いします！"
            value={message}
            onChange={(event) => {
              setMessage(event.target.value)
              setError('')
            }}
            rows={3}
            maxLength={MESSAGE_LIMIT}
          />
        </section>

        <button type="submit" className="request-copy" disabled={!isValid}>
          {partner ? `${partner.name}さんに請求を送る` : '請求を送る'}
        </button>
        <p className="request-error direct-request-error" aria-live="polite">{error}</p>
      </form>
    </main>
  )
}
