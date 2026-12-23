import DigitInput from '../DigitInput.jsx'
import { useState } from 'react'
import './RequestPage.css'
import { createRequestLink } from '../createRequestLink.js'

// 1回あたりの請求上限額（円）
const SEIKYU_JOGEN = 50000

export default function RequestPage({ requesterId, partner, onCreateRequest, onBack }) {
  const [seikyuKingaku, setSeikyuKingaku] = useState('')
  const isOver = Number(seikyuKingaku) > SEIKYU_JOGEN
  const isValid = seikyuKingaku !== '' &&
  Number(seikyuKingaku) >= 1 &&
  !isOver
  const [message, setMessage] = useState('')
  // ボタンの下に出すお知らせ（コピー完了・エラー）
  const [requestLink, setRequestLink] = useState('')
  const [notice, setNotice] = useState('')

  // 請求リンクを作ってクリップボードにコピーする
  const handleCopy = async () => {
    let link
    try {
      link = requestLink || createRequestLink({ amount: seikyuKingaku, message, requesterId })
    } catch (error) {
      setNotice(error.message)
      return
    }

    // 新しく作ったリンクのときだけ、請求として記録する
    if (!requestLink) onCreateRequest(link)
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
          ← トップ画面に戻る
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

        <div className={'request-input' + (isOver ? ' error' : '')}>
          <DigitInput
            id="request-amount"
            type="text"
            placeholder="金額"
            value={seikyuKingaku}
            onValueChange={digits => {
              setSeikyuKingaku(digits)
              setRequestLink('')
              setNotice('')
            }}
          />
          <span>円</span>
        </div>

        <p className="request-error" aria-live="polite">
           {isOver && `請求上限額（${SEIKYU_JOGEN.toLocaleString('ja-JP')}円）を超えています。`}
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
          maxLength={100}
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
    </main>
  )
}
