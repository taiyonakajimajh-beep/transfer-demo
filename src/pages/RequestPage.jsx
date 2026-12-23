import { AmountInput } from '../components/DigitInput.jsx'
import { parseAmount } from '../lib/digits.js'
import { useState } from 'react'
import './RequestPage.css'
import { createRequestLink } from '../lib/createRequestLink.js'
import { REQUEST_LIMIT, MESSAGE_LIMIT } from '../lib/limits.js'
import { yen } from '../lib/format.js'

export default function RequestPage({ requesterId, partner, onCreateRequest, onBack, onHome }) {
  const [amountInput, setAmountInput] = useState('')
  const { digits, error: amountError } = parseAmount(amountInput)
  const isOver = Number(digits) > REQUEST_LIMIT
  const isValid = digits !== '' && !isOver
  const [message, setMessage] = useState('')
  // ボタンの下に出すお知らせ（コピー完了・エラー）
  const [requestLink, setRequestLink] = useState('')
  const [notice, setNotice] = useState('')

  // 請求リンクを作ってクリップボードにコピーする
  const handleCopy = async () => {
    if (!isValid) return
    let link = requestLink
    // 新しく作るときだけ、請求として記録する。
    // 相手に送るリンクは、記録した請求の合言葉だけが入ったもの（金額やメッセージは載せない）
    if (!link) {
      let draft
      try {
        draft = createRequestLink({ amount: digits, message, requesterId })
      } catch (error) {
        setNotice(error.message)
        return
      }
      link = onCreateRequest(draft)
      if (!link) {
        setNotice('請求を記録できませんでした。もう一度お試しください。')
        return
      }
    }
    try {
      setRequestLink(link)
      await navigator.clipboard.writeText(link)
      setNotice('請求リンクをコピーしました。このリンクで支払えるのは1人だけです。')
    } catch {
      setNotice('コピーできませんでした。ブラウザのクリップボードの権限を確認して、もう一度お試しください。')
    }
  }

  return (
    <main className="home request">
      <header className="heading">
        <button
          type="button"
          className="request-back"
          onClick={onBack}
        >
          ← 請求方法を選ぶ
        </button>
      </header>

      <h1 className="request-title">請求リンクの作成</h1>
      {partner && (
  <p className="notice">
    {partner.name}さんに共有するリンクです。
  </p>
)}

      <section className="request-section">
        <h2>
          <label htmlFor="request-amount">請求金額</label>
        </h2>

        <div className={'request-input' + (amountError || isOver ? ' error' : '')}>
          <AmountInput
            aria-invalid={!!amountError || isOver}
            id="request-amount"
            type="text"
            placeholder="金額"
            value={amountInput}
            onValueChange={text => {
              setAmountInput(text)
              setRequestLink('')
              setNotice('')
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
        <h2>
          <label htmlFor="request-message">メッセージ（任意）</label>
        </h2>
        <textarea
          id="request-message"
          className="request-message"
          placeholder="例：飲み会代お願いします！"
          value={message}
          onChange={(event) => {
            setMessage(event.target.value)
            setRequestLink('')
            setNotice('')
          }}
          rows={3}
          maxLength={MESSAGE_LIMIT}
        />
      </section>

      {/* 請求リンクをコピーするボタン */}
      <button
  type="button"
  className="request-copy"
  onClick={handleCopy}
  disabled={!isValid}
>
        請求リンクをコピー
      </button>
      <p className="request-copied" aria-live="polite">
        {notice}
      </p>

      {/* リンクを作ってコピーしたあとは、口座ホームへ戻れるようにする */}
      {requestLink && onHome && (
        <button type="button" className="request-home" onClick={onHome}>
          口座ホームへ戻る
        </button>
      )}
    </main>
  )
}
