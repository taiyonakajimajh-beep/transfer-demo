import { useState } from 'react'
import DigitInput from '../components/DigitInput.jsx'
import { PASSWORD_LENGTH } from '../lib/password.js'
import { useI18n } from '../i18n/useI18n.js'
import './LoginPage.css'
import './PasswordChangePage.css'

// パスワード変更画面（設定メニューの「パスワード変更」から開く）
// onSubmit(current, next) … 変えられたら null、変えられなければエラーの文言を返す
export default function PasswordChangePage({ onSubmit, onBack }) {
  const { t, tText } = useI18n()
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [confirm, setConfirm] = useState('')
  // 入力した数字を表示するか（目のマークで3つまとめて切り替え）
  const [show, setShow] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)

  const isFilled = current !== '' && next !== '' && confirm !== ''

  const handleSubmit = (event) => {
    event.preventDefault()
    if (!isFilled) return
    if (next !== confirm) {
      setError(t('passwordMismatch'))
      return
    }
    const failure = onSubmit(current, next)
    if (failure) {
      setError(failure)
      return
    }
    setDone(true)
  }

  if (done) {
    return (
      <main className="home password-change">
        <section className="password-done" aria-live="polite">
          <h1>{t('passwordChanged')}</h1>
          <p>{t('passwordChangedNote')}</p>
          <button type="button" className="login-submit" onClick={onBack}>{t('backToAccountHome')}</button>
        </section>
      </main>
    )
  }

  // 3つの入力欄（同じ見た目）
  const field = (id, label, value, setValue, autoComplete) => (
    <section className="login-section">
      <h2><label htmlFor={id}>{label}</label></h2>
      <DigitInput
        id={id}
        className="login-input"
        type={show ? 'text' : 'password'}
        autoComplete={autoComplete}
        placeholder={t('passwordDigits', { count: PASSWORD_LENGTH })}
        maxLength={PASSWORD_LENGTH}
        value={value}
        onValueChange={digits => {
          setValue(digits)
          setError('')
        }}
        aria-describedby="password-change-error"
      />
    </section>
  )

  return (
    <main className="home password-change">
      <header className="heading">
        <button type="button" className="password-back" onClick={onBack}>← {t('home')}</button>
      </header>

      <div className="password-title">
        <h1>{t('changePassword')}</h1>
        {/* 入力した数字の表示・非表示（3つまとめて） */}
        <button
          type="button"
          className="login-eye password-eye"
          onClick={() => setShow(!show)}
          aria-label={t(show ? 'hidePassword' : 'showPassword')}
          aria-pressed={show}
          title={t(show ? 'hidePassword' : 'showPassword')}
        >
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"
            fill="none" stroke="currentColor" strokeWidth="2"
            strokeLinecap="round" strokeLinejoin="round">
            <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
            <circle cx="12" cy="12" r="3" />
            {!show && <line x1="3" y1="3" x2="21" y2="21" />}
          </svg>
        </button>
      </div>

      <form onSubmit={handleSubmit}>
        {field('password-current', t('currentPassword'), current, setCurrent, 'current-password')}
        {field('password-new', t('newPassword'), next, setNext, 'new-password')}
        {field('password-confirm', t('confirmPassword'), confirm, setConfirm, 'new-password')}

        <p id="password-change-error" className="login-error" aria-live="polite">{tText(error)}</p>

        <button type="submit" className="login-submit" disabled={!isFilled}>
          {t('changePasswordButton')}
        </button>
      </form>
    </main>
  )
}
