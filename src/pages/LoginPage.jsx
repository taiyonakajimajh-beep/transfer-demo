import DigitInput from '../components/DigitInput.jsx'
import { useEffect, useState } from 'react'
import './LoginPage.css'
import ThemeButton from '../components/ThemeButton.jsx'
import AdBanner from '../components/AdBanner.jsx'
import { useI18n } from '../i18n/useI18n.js'
import LanguageSwitch from '../i18n/LanguageSwitch.jsx'

// この回数パスワードを間違えると、その口座をロックする
const LOCK_LIMIT = 5
// ロックしてから再挑戦できるまでの時間（1時間）
const LOCK_MS = 60 * 60 * 1000
// 口座番号ごとの失敗記録を保存するキー（再読み込みしてもロックが残るように保存）
const failuresKey = 'transfer-demo.loginFailures'
const ACCOUNT_LENGTH = 7

function AccountNumberInput({ value, onChange }) {
  const { t } = useI18n()
  const [hasSelection, setHasSelection] = useState(false)
  // 7桁そろったらIMEの新しい変換を開始させない。選択範囲は上書きできる。
  const full = value.length === ACCOUNT_LENGTH && !hasSelection

  function handleKeyDown(event) {
    if (!full || (event.key !== 'Backspace' && event.key !== 'Delete')) return
    event.preventDefault()
    const input = event.currentTarget
    const index = input.selectionStart - (event.key === 'Backspace' ? 1 : 0)
    if (index < 0 || index >= value.length) return
    input.setRangeText('', index, index + 1, 'start')
    onChange(input.value)
  }

  return (
    <DigitInput
      id="login-account"
      className="login-input"
      type="text"
      autoComplete="username"
      placeholder={t('accountPlaceholder')}
      maxLength={ACCOUNT_LENGTH}
      commitAtMaxLength
      readOnly={full}
      value={value}
      onSelect={({ currentTarget }) => setHasSelection(currentTarget.selectionStart !== currentTarget.selectionEnd)}
      onKeyDown={handleKeyDown}
      onValueChange={digits => {
        setHasSelection(false)
        onChange(digits.slice(0, ACCOUNT_LENGTH))
      }}
    />
  )
}

function readFailures() {
  try {
    const saved = JSON.parse(localStorage.getItem(failuresKey)) ?? {}
    // 形式が違う記録（古い保存データなど）は読み飛ばす
    return Object.fromEntries(
      Object.entries(saved).filter(([, entry]) => typeof entry?.count === 'number')
    )
  } catch {
    return {}
  }
}

function saveFailures(failures) {
  try {
    localStorage.setItem(failuresKey, JSON.stringify(failures))
  } catch {
    // 保存できなくても、この画面を開いている間は数え続ける
  }
}

export default function LoginPage({ users, onLogin }) {
  const { t } = useI18n()
  const [accountNumber, setAccountNumber] = useState('')
  const [password, setPassword] = useState('')
  // 出すエラー { id: 対応表の名前, values: 回数など }（なければ null）
  const [error, setError] = useState(null)
  // パスワードを表示するかどうか（目のマークで切り替え）
  const [showPassword, setShowPassword] = useState(false)
  // 口座番号ごとの失敗記録 { "0123456": { count: 5, lockedUntil: 1766…(ミリ秒) }, ... }
  const [failures, setFailures] = useState(readFailures)
  // 現在時刻（ロックの残り時間の表示と、時間切れでの自動解除に使う）
  const [now, setNow] = useState(Date.now)

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])

  // 入力中の口座のロック状態と、いまの失敗回数
  const entry = failures[accountNumber]
  const lockedUntil = entry?.lockedUntil ?? 0
  const isLocked = lockedUntil > now
  // ロックの時間が過ぎていれば、失敗回数は0から数え直す
  const failCount = entry && !(lockedUntil && lockedUntil <= now) ? entry.count : 0
  const remainingMinutes = Math.ceil((lockedUntil - now) / 60000)

  const isFilled = accountNumber !== '' && password !== ''

  const updateFailures = (next) => {
    setFailures(next)
    saveFailures(next)
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    if (isLocked) return

    const account = users.find(person => person.kozaBango === accountNumber)
    if (account && account.password === password) {
      // 成功したら、その口座の失敗回数をリセットする
      const { [accountNumber]: _, ...rest } = failures
      updateFailures(rest)
      onLogin(account.id)
      return
    }

    setPassword('')
    if (!account) {
      setError({ id: 'loginError' })
      return
    }

    const count = failCount + 1
    updateFailures({
      ...failures,
      [accountNumber]: count >= LOCK_LIMIT
        ? { count, lockedUntil: Date.now() + LOCK_MS }
        : { count },
    })
    setError(
      count >= LOCK_LIMIT
        ? null
        : { id: 'loginErrorCount', values: { count: LOCK_LIMIT - count } }
    )
  }

  return (
    <main className="home login">
      <header className="heading">
        <h1>{t('login')}</h1>
        <div className="login-tools"><LanguageSwitch /><ThemeButton /></div>
      </header>

      <form onSubmit={handleSubmit}>
        <section className="login-section">
          <h2><label htmlFor="login-account">{t('accountNumber')}</label></h2>
          <AccountNumberInput
            value={accountNumber}
            onChange={digits => {
              setAccountNumber(digits)
              setError(null)
            }}
          />
        </section>

        <section className="login-section">
          <h2><label htmlFor="login-password">{t('password')}</label></h2>
          <div className="login-password">
            <DigitInput
              id="login-password"
              className="login-input"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder={t('passwordPlaceholder')}
              maxLength={1}
              value={password}
              disabled={isLocked}
              onValueChange={digits => {
                setPassword(digits)
                setError(null)
              }}
              aria-describedby="login-error"
            />
            {/* パスワードの表示・非表示を切り替える目のマーク */}
            <button
              type="button"
              className="login-eye"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={t(showPassword ? 'hidePassword' : 'showPassword')}
              aria-pressed={showPassword}
              title={t(showPassword ? 'hidePassword' : 'showPassword')}
            >
              <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"
                fill="none" stroke="currentColor" strokeWidth="2"
                strokeLinecap="round" strokeLinejoin="round">
                <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
                <circle cx="12" cy="12" r="3" />
                {/* 表示中でないときは斜線を引いて「隠している」ことを示す */}
                {!showPassword && <line x1="3" y1="3" x2="21" y2="21" />}
              </svg>
            </button>
          </div>
        </section>

        <p id="login-error" className="login-error" aria-live="polite">
          {isLocked
            ? t('loginLocked', { limit: LOCK_LIMIT, minutes: remainingMinutes })
            : error && t(error.id, error.values)}
        </p>

        <button type="submit" className="login-submit" disabled={!isFilled || isLocked}>
          {t('login')}
        </button>
      </form>

      <p className="notice">{t('practiceNotice')}</p>

      {/* 広告バナー（ログイン情報一覧はこの下。スクロールで見る） */}
      <AdBanner />

      {/* TODO: 後で消す（動作確認用に、各メンバーのログイン情報を表示） */}
      <section className="login-hint" aria-labelledby="login-hint-title">
        <h2 id="login-hint-title">
          {t('loginList')} <span className="login-hint-tag">{t('removeLater')}</span>
        </h2>
        <table>
          <thead>
            <tr>
              <th scope="col">{t('name')}</th>
              <th scope="col">{t('accountNumber')}</th>
              <th scope="col">{t('password')}</th>
            </tr>
          </thead>
          <tbody>
            {users.map(person => (
              <tr key={person.id}>
                <td>{person.name}</td>
                <td>{person.kozaBango}</td>
                <td>{person.password}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <button
          type="button"
          className="login-hint-reset"
          onClick={() => {
            updateFailures({})
            setError(null)
          }}
        >
          {t('unlockAll')}
        </button>
      </section>
    </main>
  )
}
