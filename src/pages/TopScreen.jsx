import { useState } from 'react'
import './TopScreen.css'

export default function TopScreen({ user , onGoToSend,onGoToRequest }) {
  const [visible, setVisible] = useState(true)

  return (
    <main className="home">
      <header className="heading">
        <h1>口座ホーム</h1>
        <span className="demo">デモ</span>
      </header>

      <section className="profile" aria-label="ユーザー情報">
        <span className="avatar" role="img" aria-label="ユーザーアイコン">
          {user.icon}
        </span>
        <div>
          <h2>{user.name}</h2>
          <p>口座番号　{user.kozaBango}</p>
        </div>
      </section>

      <section className="balance" aria-labelledby="balance-title">
        <div className="heading">
          <h2 id="balance-title">預金残高</h2>
          <button type="button" onClick={() => setVisible(!visible)}>
            {visible ? '残高を隠す' : '残高を表示'}
          </button>
        </div>
        <p className="amount" aria-live="polite">
          {visible ? user.zandaka.toLocaleString('ja-JP') : '•••••'}
          <span>円</span>
        </p>
      </section>
      <p className="notice">練習用の架空の口座です。</p>
      <button
        type="button"
        onClick={onGoToSend}
        style={{
          width: "100%",
          marginTop: "20px",
          padding: "14px 16px",
          border: "none",
          borderRadius: "12px",
          background: "linear-gradient(115deg, #960022, #d50930)",
          color: "#ffffff",
          fontSize: "16px",
          fontWeight: "bold",
          cursor: "pointer",
  }}
>
  送金する
</button>


{/* 請求画面への遷移ボタンのコード */}
<button
  type="button"
  className="request-button"
  onClick={onGoToRequest}
>
  請求する
</button>

    </main>

    
  )
}
