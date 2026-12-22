
import { useState } from 'react'
import './RequestPage.css'

export default function RequestPage({ onBack }) {
  const [seikyuKingaku, setSeikyuKingaku] = useState('')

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

        <div className="request-input">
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
      </section>
    </main>
  )
}
