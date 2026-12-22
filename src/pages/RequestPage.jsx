
import { useState } from 'react'
import './RequestPage.css'
import { createRequestLink } from '../createRequestLink.js'

export default function RequestPage({ requesterId, onBack }) {
  const [seikyuKingaku, setSeikyuKingaku] = useState('')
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
    try {
      setRequestLink(link)
      await navigator.clipboard.writeText(link)
      setNotice('請求リンクをコピーしました')
    } catch {
      setNotice('コピーできませんでした。下のリンクを利用してください。')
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
            onChange={(event) => {
              setSeikyuKingaku(event.target.value.replace(/[^0-9]/g, ''))
              setRequestLink('')
              setNotice('')
            }}
          />
          <span>円</span>
        </div>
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
      <button type="button" className="request-copy" onClick={handleCopy}>
        請求リンクをコピー
      </button>
      <p className="request-copied" aria-live="polite">
        {notice}
      </p>
      {requestLink && <a className="request-link" href={requestLink}>{requestLink}</a>}
    </main>
  )
}
