import { QRCodeSVG } from 'qrcode.react'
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
  const [showQR, setShowQR] = useState(false)

  // 請求リンクを作ってクリップボードにコピーする
  // リンクコピーとQRコード表示の共通処理
const handleShare = async (mode) => {
  if (!isValid) return

  let link = requestLink

  // まだ請求を作成していない場合だけ新規作成
  if (!link) {
    try {
      const draft = createRequestLink({
        amount: digits,
        message,
        requesterId,
      })

      link = onCreateRequest(draft)

      if (!link) {
        setNotice('請求を記録できませんでした。')
        return
      }

      setRequestLink(link)
    } catch (error) {
      setNotice(error.message)
      return
    }
  }

  // QRコードを表示・非表示
  if (mode === 'qr') {
    setShowQR(!showQR)
    setNotice('')
    return
  }

  // リンクをコピー
  setShowQR(false)

  try {
    await navigator.clipboard.writeText(link)
    setNotice('請求リンクをコピーしました。')
  } catch {
    setNotice('コピーに失敗しました。')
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

     <h1 className="request-title">リンク・QRコードで請求</h1> 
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
              setShowQR(false)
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
            setShowQR(false)
            setNotice('')
          }}
          rows={3}
          maxLength={MESSAGE_LIMIT}
        />
      </section>

     <section className="request-section">
  <h2>共有方法を選択</h2>

  <div className="share-buttons">
    <button
      type="button"
      className="request-copy"
      disabled={!isValid}
      onClick={() => handleShare('copy')}
    >
      リンクをコピー
    </button>

    <button
      type="button"
      className="request-copy"
      disabled={!isValid}
      aria-expanded={showQR}
      onClick={() => handleShare('qr')}
    >
      {showQR ? 'QRコードを閉じる' : 'QRコードを表示'}
    </button>
  </div>
</section>

{showQR && requestLink && (
  <div className="qr-area">
    <p className="qr-amount">
      {yen(Number(digits))}
    </p>

    <QRCodeSVG
      value={requestLink}
      size={200}
      marginSize={4}
      bgColor="#ffffff"
      fgColor="#000000"
      title="請求用QRコード"
    />

    <p>QRコードを読み取ってください</p>
    <small>この請求で支払えるのは1人だけです。</small>
  </div>
)}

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
