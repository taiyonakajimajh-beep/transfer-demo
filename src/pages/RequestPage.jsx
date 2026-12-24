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
  // 作った請求リンク（まだ作っていなければ空）と、ボタンの下に出すお知らせ（コピー完了・エラー）
  const [requestLink, setRequestLink] = useState('')
  const [notice, setNotice] = useState('')
  const [showQR, setShowQR] = useState(false)

  // 金額やメッセージを変えたら、作ったリンクとQRコードは使わない（次に押したときに作り直す）
  const resetShare = () => {
    setRequestLink('')
    setShowQR(false)
    setNotice('')
  }

  // リンクコピーとQRコード表示の共通処理
  // まだ請求を作っていなければ作成して記録し、そのリンクをコピーする（またはQRコードを開閉する）
  const handleShare = async (mode) => {
    if (!isValid) return

    let link = requestLink
    if (!link) {
      try {
        link = onCreateRequest(createRequestLink({ amount: digits, message, requesterId }))
      } catch (error) {
        setNotice(error.message)
        return
      }
      if (!link) {
        setNotice(t('linkSaveFailed'))
        return
      }
      setRequestLink(link)
    }

    if (mode === 'qr') {
      setShowQR(!showQR)
      setNotice('')
      return
    }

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
        <button type="button" className="request-back" onClick={onBack}>
          ← {t('requestChoice')}
        </button>
      </header>

      <h1 className="request-title">{t('linkTitle')}</h1>
      {partner && <p className="notice">{t('linkFor', { name: partner.name })}</p>}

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
              resetShare()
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
            resetShare()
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
          <p className="qr-amount">{money(Number(digits))}</p>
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

      <p className="request-copied" aria-live="polite">{tText(notice)}</p>

      {/* リンクを作ってコピーしたあとは、口座ホームへ戻れるようにする */}
      {requestLink && onHome && (
        <button type="button" className="request-home" onClick={onHome}>
          {t('backToAccountHome')}
        </button>
      )}
    </main>
  )
}
