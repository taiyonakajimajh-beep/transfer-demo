import DigitInput from '../DigitInput.jsx'
import { useState } from 'react'
import './TransferPage.css'
import { UserIcon } from '../icons.jsx'
import SantaConfirm from './SantaConfirm.jsx'

// 1回あたりの送金上限額（円）
const SOKIN_JOGEN = 50000
// メッセージの文字数上限
const MESSAGE_LIMIT = 100

export default function TransferPage({ recipient, balance, onTransfer, onBack, onGoHome }) {
  const [kingaku, setKingaku] = useState('')
  const [sent, setSent] = useState(false)
  const [reviewing, setReviewing] = useState(false)
  const [failed, setFailed] = useState(false)
  //送金時に入力できる任意のメッセージに関する変数↓
  const [OPTIONAL_MESSAGE, setOptionalMessage] = useState('')
  // 現在のメッセージの文字数
  const messageCount = OPTIONAL_MESSAGE.length

  const amount = Number(kingaku)
  const isOver = amount > SOKIN_JOGEN
  const isShort = amount > balance
  const isValid = kingaku !== '' && amount >= 1 && !isOver && !isShort

  const handleChange = (digits) => {
    setKingaku(digits)
    setFailed(false)
  }

    // 入力画面では、まだ残高も履歴も変更しない
  const handleSubmit = (event) => {
    event.preventDefault()
    if (!isValid) return
    setFailed(false)
    setReviewing(true)
  }

  // 取り消さずに5秒経ったときだけ呼ばれる
  const finishTransfer = () => {
    const success = isValid && onTransfer(recipient.id, amount, undefined, OPTIONAL_MESSAGE)
    setReviewing(false)
    if (success) {
      setSent(true)
    } else {
      setFailed(true)
    }
  }

  if (reviewing && !sent) {
    return (
      <SantaConfirm
        key={recipient.id}
        recipient={recipient}
        amount={amount}
        balance={balance}
        message={OPTIONAL_MESSAGE}
        onEdit={() => setReviewing(false)}
        onConfirm={finishTransfer}
      />
    )
  }

  return (
    <main className="home transfer">
      <header className="heading">
        <button type="button" className="send-back" onClick={onBack}>← 送金相手を選択</button>
      </header>

      {/* ホーム画面へ戻るボタン */}
        {!sent && (
          <button
            type="button"
            className="transfer-home"
            onClick={onGoHome}
          >
            →トップ画面へ戻る
          </button>
      )}

      {sent ? (
        <section className="transfer-done" aria-live="polite">
          <h1>送金しました</h1>
          <p>
            {recipient.name}さんに
            {amount.toLocaleString('ja-JP')}円を送金しました。
          </p>
          <button type="button" className="transfer-submit" onClick={onGoHome}>
            トップ画面へ戻る
          </button>
        </section>
      ) : (
        <form onSubmit={handleSubmit}>
          <section className="transfer-section" aria-labelledby="transfer-to">
            <h2 id="transfer-to">送金先</h2>
            <div className="profile transfer-recipient">
              <span className="avatar" aria-hidden="true"><UserIcon user={recipient} /></span>
              <p>{recipient.name}</p>
            </div>
          </section>

          <section className="transfer-section" aria-labelledby="transfer-limit">
            <h2 id="transfer-limit">送金上限額</h2>
            <p className="transfer-limit">
              {SOKIN_JOGEN.toLocaleString('ja-JP')}<span>円</span>
            </p>
          </section>

          <section className="transfer-section">
            <h2><label htmlFor="transfer-amount">送金金額</label></h2>
            <div className={'transfer-input' + (isOver ? ' error' : '')}>
              <DigitInput
                id="transfer-amount"
                type="text"
                placeholder="金額"
                value={kingaku}
                onValueChange={handleChange}
                aria-describedby="transfer-error"
              />
              <span>円</span>
            </div>
            <p id="transfer-error" className="transfer-error" aria-live="polite">
              {isOver && `送金上限額（${SOKIN_JOGEN.toLocaleString('ja-JP')}円）を超えています。`}
              {!isOver && isShort && '残高が不足しています。'}
              {failed && '送金できませんでした。'}
            </p>
          </section>

          <section className="transfer-section">
            <h2>
              <label htmlFor="transfer-message">
                  メッセージ（任意）
              </label>
            </h2>

            <textarea
              id="transfer-message"
              className="transfer-message"
              placeholder="メッセージを入力してください"
              value={OPTIONAL_MESSAGE}
              onChange={(event) => setOptionalMessage(event.target.value)}
              rows={3}
              maxLength={MESSAGE_LIMIT}
            />

            {/* メッセージの文字数表示 */}
            <p className={`transfer-message-count ${messageCount >= MESSAGE_LIMIT ? 'limit' : ''}`}>
                {messageCount} / {MESSAGE_LIMIT}文字
            </p>

            {/* 文字数上限に達した場合の警告 */}
            {messageCount >= MESSAGE_LIMIT && (
              <p className="transfer-message-warning">
                入力可能な文字数の上限に達しました。
              </p>
        )}


          </section>

          <button type="submit" className="transfer-submit" disabled={!isValid}>
            送金内容を確認する
          </button>
        </form>
      )}
    </main>
  )
}
