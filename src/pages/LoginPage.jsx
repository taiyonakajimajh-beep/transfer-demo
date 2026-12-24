import DigitInput from '../components/DigitInput.jsx'
import { useEffect, useState } from 'react'
import './LoginPage.css'
import ThemeButton from '../components/ThemeButton.jsx'
import AdBanner from '../components/AdBanner.jsx'

// この回数パスワードを間違えると、その口座をロックする
const LOCK_LIMIT = 5
// ロックしてから再挑戦できるまでの時間（1時間）
const LOCK_MS = 60 * 60 * 1000
// 口座番号ごとの失敗記録を保存するキー（再読み込みしてもロックが残るように保存）
const failuresKey = 'transfer-demo.loginFailures'
const ACCOUNT_LENGTH = 7

function AccountNumberInput({ value, onChange }) {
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
      placeholder="7桁の口座番号"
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
  const [accountNumber, setAccountNumber] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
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
      setError('口座番号またはパスワードが違います。')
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
        ? ''
        : `口座番号またはパスワードが違います。あと${LOCK_LIMIT - count}回間違えるとロックされます。`
    )
  }

  return (
    <main className="home login">
      <header className="heading">
        <h1>ログイン</h1>
      <ThemeButton /></header>

      <form onSubmit={handleSubmit}>
        <section className="login-section">
          <h2><label htmlFor="login-account">口座番号</label></h2>
          <AccountNumberInput
            value={accountNumber}
            onChange={digits => {
              setAccountNumber(digits)
              setError('')
            }}
          />
        </section>

        <section className="login-section">
          <h2><label htmlFor="login-password">パスワード</label></h2>
          <div className="login-password">
            <DigitInput
              id="login-password"
              className="login-input"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="数字1桁"
              maxLength={1}
              value={password}
              disabled={isLocked}
              onValueChange={digits => {
                setPassword(digits)
                setError('')
              }}
              aria-describedby="login-error"
            />
            {/* パスワードの表示・非表示を切り替える目のマーク */}
            <button
              type="button"
              className="login-eye"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? 'パスワードを隠す' : 'パスワードを表示'}
              aria-pressed={showPassword}
              title={showPassword ? 'パスワードを隠す' : 'パスワードを表示'}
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
            ? `パスワードを${LOCK_LIMIT}回間違えたため、この口座はロックされています。あと約${remainingMinutes}分で再挑戦できます。`
            : error}
        </p>

        <button type="submit" className="login-submit" disabled={!isFilled || isLocked}>
          ログイン
        </button>
      </form>

      <p className="notice">練習用の架空の口座です。</p>

      {/* 広告バナー（ログイン情報一覧はこの下。スクロールで見る） */}
        <AdBanner
        tag="お知らせ"
        title={'御社が第一志望です。v1.0\nをリリースしました'}
        text={'送金・請求・割り勘・QRコードに対応。\n次のアップデートは、御社で配信予定です。'}
      />

      {/* TODO: 後で消す（動作確認用に、各メンバーのログイン情報を表示） */}
      <section className="login-hint" aria-labelledby="login-hint-title">
        <h2 id="login-hint-title">
          ログイン情報一覧 <span className="login-hint-tag">後で消す</span>
        </h2>
        <table>
          <thead>
            <tr>
              <th scope="col">名前</th>
              <th scope="col">口座番号</th>
              <th scope="col">パスワード</th>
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
            setError('')
          }}
        >
          すべてのロックを解除
        </button>
      </section>
    </main>
  )
}
