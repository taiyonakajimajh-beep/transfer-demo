import { QRCodeSVG } from 'qrcode.react'
import { AmountInput } from '../components/DigitInput.jsx'
import { parseAmount } from '../lib/digits.js'
import { useState } from 'react'
import './RequestPage.css'
import { createRequestLink } from '../lib/createRequestLink.js'
import { REQUEST_LIMIT, MESSAGE_LIMIT } from '../lib/limits.js'
import { formatAmount } from '../lib/format.js'
import { useI18n } from '../i18n/useI18n.js'

export default function RequestPage({ requesterId, partner, onCreateRequest, onBack, onHome }) {
  const { t, money, tText } = useI18n()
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
        setNotice(t('linkSaveFailed'))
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
    setNotice(t('linkCopied'))
  } catch {
    setNotice(t('linkCopyFailed'))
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
          ← {t('requestChoice')}
        </button>
      </header>

     <h1 className="request-title">{t('linkTitle')}</h1> 
      {partner && (
  <p className="notice">
    {t('linkFor', { name: partner.name })}
  </p>
)}

      <section className="request-section">
        <h2>
          <label htmlFor="request-amount">{t('requestAmount')}</label>
        </h2>

        <div className={'request-input' + (amountError || isOver ? ' error' : '')}>
          <AmountInput
            aria-invalid={!!amountError || isOver}
            id="request-amount"
            type="text"
            placeholder={t('amountPlaceholder')}
            value={amountInput}
            onValueChange={text => {
              setAmountInput(text)
              setRequestLink('')
              setShowQR(false)
              setNotice('')
            }}
          />
          <span>{t('yenUnit')}</span>
        </div>

        <p className="request-error" aria-live="polite">
          {tText(amountError)}
          {isOver && t('overRequestLimit', { amount: formatAmount(REQUEST_LIMIT) })}
        </p>

      </section>

      <section className="request-section">
        <h2>
          <label htmlFor="request-message">{t('messageOptional')}</label>
        </h2>
        <textarea
          id="request-message"
          className="request-message"
          placeholder={t('requestMessageExample')}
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
  <h2>{t('shareTitle')}</h2>

  <div className="share-buttons">
    <button
      type="button"
      className="request-copy"
      disabled={!isValid}
      onClick={() => handleShare('copy')}
    >
      {t('linkCopy')}
    </button>

    <button
      type="button"
      className="request-copy"
      disabled={!isValid}
      aria-expanded={showQR}
      onClick={() => handleShare('qr')}
    >
      {t(showQR ? 'qrHide' : 'qrShow')}
    </button>
  </div>
</section>

{showQR && requestLink && (
  <div className="qr-area">
    <p className="qr-amount">
      {money(Number(digits))}
    </p>

    <QRCodeSVG
      value={requestLink}
      size={200}
      marginSize={4}
      bgColor="#ffffff"
      fgColor="#000000"
      title={t('qrName')}
    />

    <p>{t('qrScan')}</p>
    <small>{t('qrOnePerson')}</small>
  </div>
)}

<p className="request-copied" aria-live="polite">
  {tText(notice)}
</p>

      {/* リンクを作ってコピーしたあとは、口座ホームへ戻れるようにする */}
      {requestLink && onHome && (
        <button type="button" className="request-home" onClick={onHome}>
          {t('backToAccountHome')}
        </button>
      )}
    </main>
  )
}
