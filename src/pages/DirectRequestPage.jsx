import { useState } from 'react'
import DigitInput from '../DigitInput.jsx'
import { UserIcon } from '../icons.jsx'
import './RequestPage.css'
import './DirectRequestPage.css'

// 1回あたりの請求上限額（円）。請求リンクの作成画面と同じ
const SEIKYU_JOGEN = 50000

// 相手を指定して請求を送る画面
// candidates … 選べる相手（登録している送金先）
// initialPartner … 最初から選んでおく相手（取引履歴から来たときなど。なければ null）
// onSend(toId, amount, message) … 送れたら null、送れなければエラーの文言を返す
export default function DirectRequestPage({ candidates, initialPartner, onSend, onBack, onHome }) {
  const [partnerId, setPartnerId] = useState(initialPartner?.id ?? null)
  const [kingaku, setKingaku] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [sent, setSent] = useState(null)

  // 取引履歴から選んだ相手が送金先に登録されていなくても、一覧の先頭に出す
  const people = initialPartner && !candidates.some(person => person.id === initialPartner.id)
    ? [initialPartner, ...candidates]
    : candidates
  const partner = people.find(person => person.id === partnerId)

  const amount = Number(kingaku)
  const isOver = amount > SEIKYU_JOGEN
  const isValid = partner && kingaku !== '' && amount >= 1 && !isOver

  const handleSubmit = (event) => {
    event.preventDefault()
    if (!isValid) return
    const failure = onSend(partner.id, kingaku, message)
    if (failure) setError(failure)
    else setSent({ name: partner.name, amount })
  }

  if (sent) {
    return (
      <main className="home request direct-request">
        <section className="direct-request-done" aria-live="polite">
          <h1>請求を送りました</h1>
          <p>
            {sent.name}さんに{sent.amount.toLocaleString('ja-JP')}円を請求しました。
            <br />
            支払われたかどうかは「請求状況を確認」で見られます。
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
                      <span className="direct-request-person-koza">口座番号　{person.kozaBango}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="request-section">
          <h2><label htmlFor="direct-request-amount">請求金額</label></h2>
          <div className={'request-input' + (isOver ? ' error' : '')}>
            <DigitInput
              id="direct-request-amount"
              type="text"
              placeholder="金額"
              value={kingaku}
              onValueChange={digits => {
                setKingaku(digits)
                setError('')
              }}
            />
            <span>円</span>
          </div>
          <p className="request-error" aria-live="polite">
            {isOver && `請求上限額（${SEIKYU_JOGEN.toLocaleString('ja-JP')}円）を超えています。`}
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
            maxLength={100}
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
