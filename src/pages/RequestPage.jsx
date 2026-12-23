import { AmountInput } from '../components/DigitInput.jsx'
import { parseAmount } from '../lib/digits.js'
import { useState } from 'react'
import './RequestPage.css'
import { createRequestLink } from '../lib/createRequestLink.js'
import { REQUEST_LIMIT, MESSAGE_LIMIT } from '../lib/limits.js'
import { formatAmount } from '../lib/format.js'
import { useI18n } from '../i18n/useI18n.js'

export default function RequestPage({ requesterId, partner, onCreateRequest, onBack, onHome }) {
  const { t, tText } = useI18n()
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
        setNotice(t('linkSaveFailed'))
        return
      }
    }
    try {
      setRequestLink(link)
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
        {t('linkCopy')}
      </button>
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
