import { useState } from 'react'
import './TopScreen.css'
import { UserIcon } from '../icons.jsx'

export default function TopScreen({ user, users, history, onGoToSend, onGoToRequest, onLogout, onGoToIcon }) {
  const [visible, setVisible] = useState(true)
  const [openId, setOpenId] = useState(null)

  // 新しい順に並べて、最新の5件だけ表示する
  const recentHistory = [...history]
    .sort((a, b) => Date.parse(b.date) - Date.parse(a.date))
    .slice(0, 5)

  // 相手のIDから、ユーザー情報（名前・アイコン）を探す
  const findUser = (id) => users.find(person => person.id === id)

  // 日時を「12/22 11:40」の形にする
  const formatDate = (date) =>
    new Date(date).toLocaleString('ja-JP', {
      month: 'numeric',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })

  return (
    <main className="home">
      <header className="heading">
        <h1>口座ホーム</h1>
        <div className="heading-right">
          {/* ログアウトボタン（ドアから出る矢印のマーク） */}
          <button
            type="button"
            className="logout-button"
            onClick={onLogout}
            aria-label="ログアウト"
            title="ログアウト"
          >
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"
              fill="none" stroke="currentColor" strokeWidth="2"
              strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
          </button>
        </div>
      </header>

      <section className="profile" aria-label="ユーザー情報">
        {/* アイコンを押すとアイコン選択画面へ */}
        <button
          type="button"
          className="avatar avatar-button"
          onClick={onGoToIcon}
          aria-label="アイコンを変更"
          title="アイコンを変更"
        >
          <UserIcon user={user} />
        </button>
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
  onClick={() => onGoToRequest()}
>
  請求する
</button>
  {/* 取引履歴（最新5件） */}
    <section className="history" aria-labelledby="history-title">
    <h2 id="history-title">取引履歴</h2>
    {recentHistory.length === 0 ? (
      <p className="history-empty">取引履歴はまだありません。</p>
    ) : (
      <ul className="history-list">
      {recentHistory.map(item => {
        const partner = findUser(item.partnerId)
        const isSent = item.type === 'sent'
        return (
          <li key={item.id} className="history-item">
  <button
    type="button"
    className="history-person"
    disabled={!partner || partner.id === user.id}
    aria-expanded={openId === item.id}
    onClick={() => setOpenId(
      openId === item.id ? null : item.id
    )}
  >
    <span className="avatar" aria-hidden="true">
      {partner?.icon ?? '?'}
    </span>

    <span className="history-info">
      <span className="history-name">
        {partner?.name ?? '不明なユーザー'}
      </span>

      <span className="history-date">
        {formatDate(item.date)}　{isSent ? '送金' : '受取'}
      </span>
    </span>
  </button>

  <p className={'history-amount ' + (isSent ? 'sent' : 'received')}>
    {isSent ? '−' : '+'}
    {item.amount.toLocaleString('ja-JP')}円
  </p>

  {openId === item.id && partner && partner.id !== user.id && (
    <div className="history-actions">

      <button
        type="button"
        onClick={() => {
          window.location.hash = '#send/' + partner.id
          onGoToSend()
        }}
      >
        送金
      </button>

      <button
        type="button"
        onClick={() => onGoToRequest(partner)}
      >
        請求
      </button>

    </div>
  )}
</li>
        )
      })}
    </ul>
  )}
  </section>

    </main>

    
  )
}
