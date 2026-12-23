import { AmountInput } from '../components/DigitInput.jsx'
import { parseAmount } from '../lib/digits.js'
import { useState } from 'react'
import './TransferPage.css'
import { UserIcon } from '../components/icons.jsx'
import SantaConfirm from '../components/SantaConfirm.jsx'
import PaymentDoneMark from '../components/PaymentDoneMark.jsx'
import { TRANSFER_LIMIT, MESSAGE_LIMIT } from '../lib/limits.js'
import { yen } from '../lib/format.js'

export default function TransferPage({ recipient, balance, onTransfer, onBack, onGoHome }) {
  const [amountInput, setAmountInput] = useState('')
  const { digits, error: amountError } = parseAmount(amountInput)
  const [sent, setSent] = useState(false)
  const [reviewing, setReviewing] = useState(false)
  const [failed, setFailed] = useState(false)
  //送金時に入力できる任意のメッセージに関する変数↓
  const [message, setMessage] = useState('')
  // 現在のメッセージの文字数
  const messageCount = message.length

  const amount = Number(digits)
  const isOver = amount > TRANSFER_LIMIT
  const isShort = amount > balance
  const isValid = digits !== '' && amount >= 1 && !isOver && !isShort

  const handleChange = (text) => {
    setAmountInput(text)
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
    const success = isValid && onTransfer(recipient.id, amount, undefined, message)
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
        message={message}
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
          {/* 送金が完了したら、大きなチェックマークを描く（支払い完了の画面と同じ） */}
          <PaymentDoneMark label="送金完了" />
          <p>
            {recipient.name}さんに
            {yen(amount)}を送金しました。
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

          <section className="transfer-section">
            {/* 上限額は残高の計算に見えないよう、見出しの右に離して出す */}
            <div className="transfer-amount-heading">
              <h2><label htmlFor="transfer-amount">送金金額</label></h2>
              <span id="transfer-limit">1回 {yen(TRANSFER_LIMIT)}まで</span>
            </div>
            <div className={'transfer-input' + (amountError || isOver ? ' error' : '')}>
              <AmountInput
                aria-invalid={!!amountError || isOver}
                id="transfer-amount"
                type="text"
                placeholder="金額"
                value={amountInput}
                onValueChange={handleChange}
                aria-describedby="transfer-limit transfer-error"
              />
              <span>円</span>
            </div>
            {/* 今の残高と、送れる金額を入れたときだけ送金後の残高 */}
            <dl className="transfer-balance">
              <div>
                <dt>今の残高</dt>
                <dd>{yen(balance)}</dd>
              </div>
              {isValid && (
                <div className="transfer-balance-after">
                  <dt>送金後の残高</dt>
                  <dd>{yen(balance - amount)}</dd>
                </div>
              )}
            </dl>
            <p id="transfer-error" className="transfer-error" aria-live="polite">
              {amountError}
              {isOver && `送金上限額（${yen(TRANSFER_LIMIT)}）を超えています。`}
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
              value={message}
              onChange={(event) => setMessage(event.target.value)}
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
