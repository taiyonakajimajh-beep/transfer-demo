
import { useState } from 'react'
import './RequestPage.css'

// 1回あたりの請求上限額（円）
const SEIKYU_JOGEN = 50000
export default function RequestPage({ onBack }) {
  const [seikyuKingaku, setSeikyuKingaku] = useState('')
  const isOver = Number(seikyuKingaku) > SEIKYU_JOGEN
  const [message, setMessage] = useState('')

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
        <span className="demo">デモ</span>
      </header>

      <h1 className="request-title">請求リンクの作成</h1>

      <section className="request-section">
        <h2>
          <label htmlFor="request-amount">請求金額</label>
        </h2>

        <div className={'request-input' + (isOver ? ' error' : '')}>
          <input
            id="request-amount"
            type="text"
            inputMode="numeric"
            placeholder="金額"
            value={seikyuKingaku}
            onChange={(event) =>
              setSeikyuKingaku(event.target.value.replace(/[^0-9]/g, ''))
            }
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
          onChange={(event) => setMessage(event.target.value)}
          rows={3}
          maxLength={100}
        />
      </section>
    </main>
  )
}
