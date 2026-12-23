import { useState } from 'react'
import DigitInput from '../components/DigitInput.jsx'
import { PASSWORD_LENGTH } from '../lib/password.js'
import './LoginPage.css'
import './PasswordChangePage.css'

// パスワード変更画面（設定メニューの「パスワード変更」から開く）
// onSubmit(current, next) … 変えられたら null、変えられなければエラーの文言を返す
export default function PasswordChangePage({ onSubmit, onBack }) {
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
      setError('新しいパスワードと確認用のパスワードが一致しません。')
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
          <h1>パスワードを変更しました</h1>
          <p>次にログインするときから、新しいパスワードを使ってください。</p>
          <button type="button" className="login-submit" onClick={onBack}>口座ホームへ戻る</button>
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
        placeholder={`数字${PASSWORD_LENGTH}桁`}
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
        <button type="button" className="password-back" onClick={onBack}>← 口座ホーム</button>
      </header>

      <div className="password-title">
        <h1>パスワード変更</h1>
        {/* 入力した数字の表示・非表示（3つまとめて） */}
        <button
          type="button"
          className="login-eye password-eye"
          onClick={() => setShow(!show)}
          aria-label={show ? 'パスワードを隠す' : 'パスワードを表示'}
          aria-pressed={show}
          title={show ? 'パスワードを隠す' : 'パスワードを表示'}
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
        {field('password-current', '今のパスワード', current, setCurrent, 'current-password')}
        {field('password-new', '新しいパスワード', next, setNext, 'new-password')}
        {field('password-confirm', '新しいパスワード（確認）', confirm, setConfirm, 'new-password')}

        <p id="password-change-error" className="login-error" aria-live="polite">{error}</p>

        <button type="submit" className="login-submit" disabled={!isFilled}>
          パスワードを変更する
        </button>
      </form>
    </main>
  )
}
