import { useState } from 'react'
import './LoginPage.css'

export default function LoginPage({ users, onLogin }) {
  const [kozaBango, setKozaBango] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  const isFilled = kozaBango !== '' && password !== ''

  const handleSubmit = (event) => {
    event.preventDefault()
    const user = users.find(
      person => person.kozaBango === kozaBango && person.password === password
    )
    if (user) {
      onLogin(user.id)
    } else {
      setError('口座番号またはパスワードが違います。')
    }
  }

  return (
    <main className="home login">
      <header className="heading">
        <h1>ログイン</h1>
      </header>

      <form onSubmit={handleSubmit}>
        <section className="login-section">
          <h2><label htmlFor="login-koza">口座番号</label></h2>
          <input
            id="login-koza"
            className="login-input"
            type="text"
            inputMode="numeric"
            autoComplete="username"
            placeholder="7桁の口座番号"
            maxLength={7}
            value={kozaBango}
            onChange={(event) => {
              // 半角数字だけを受け付けます。
              setKozaBango(event.target.value.replace(/[^0-9]/g, ''))
              setError('')
            }}
          />
        </section>

        <section className="login-section">
          <h2><label htmlFor="login-password">パスワード</label></h2>
          <input
            id="login-password"
            className="login-input"
            type="password"
            inputMode="numeric"
            autoComplete="current-password"
            placeholder="数字1桁"
            maxLength={1}
            value={password}
            onChange={(event) => {
              setPassword(event.target.value.replace(/[^0-9]/g, ''))
              setError('')
            }}
            aria-describedby="login-error"
          />
        </section>

        <p id="login-error" className="login-error" aria-live="polite">
          {error}
        </p>

        <button type="submit" className="login-submit" disabled={!isFilled}>
          ログイン
        </button>
      </form>

      <p className="notice">練習用の架空の口座です。</p>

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
      </section>
    </main>
  )
}
