import { useCallback, useState } from 'react'
import './TopScreen.css'
import { UserIcon } from '../icons.jsx'
import HistoryList, { sortByNewest } from '../HistoryList.jsx'
import ThemeButton from '../ThemeButton.jsx'
import LogoutConfirm from '../LogoutConfirm.jsx'

// 口座ホームに出す取引履歴の件数
// 口座ホームに出す取引履歴の件数
const RECENT_COUNT = 5

export default function TopScreen({ user, users, history, onGoToSend, onGoToRequest, onGoToRequestStatus, onLogout, onGoToIcon, onGoToHistory, onGoToNotifications, unreadCount = 0 }) {

  const [visible, setVisible] = useState(true)
  // ログアウトの確認を出しているかどうか
  const [confirmingLogout, setConfirmingLogout] = useState(false)
  const closeLogoutConfirm = useCallback(() => setConfirmingLogout(false), [])

  // 新しい順に並べて、最新の5件だけ表示する
  const recentHistory = sortByNewest(history).slice(0, RECENT_COUNT)

  return (
    <main className="home">
      <header className="heading">
        {/* 左側：見出しと、そのすぐ右に通知ボタン */}
        <div className="heading-left">
          <h1>口座ホーム</h1>
          {/* 通知ボタン（ベルのマーク）。未読があれば数を出す */}
          <button
            type="button"
            className="notify-button"
            onClick={onGoToNotifications}
            aria-label={unreadCount > 0 ? `お知らせ（未読${unreadCount}件）` : 'お知らせ'}
            title="お知らせ"
          >
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"
              fill="none" stroke="currentColor" strokeWidth="2"
              strokeLinecap="round" strokeLinejoin="round">
              <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
              <path d="M13.73 21a2 2 0 0 1-3.46 0" />
            </svg>
            {unreadCount > 0 && (
              <span className="notify-badge" aria-hidden="true">
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </button>
        </div>
        {/* 右側：ナイトモードとログアウト */}
        <div className="heading-right">
          <ThemeButton />
          {/* ログアウトボタン（ドアから出る矢印のマーク） */}
          <button
            type="button"
            className="logout-button"
            onClick={() => setConfirmingLogout(true)}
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
        className="send-button"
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

{/* 請求状況の確認画面への遷移ボタン */}
<button
  type="button"
  className="request-status-button"
  onClick={onGoToRequestStatus}
>
  請求状況を確認
</button>

  {/* 取引履歴（最新5件） */}
    <section className="history" aria-labelledby="history-title">
    <h2 id="history-title">取引履歴</h2>
    {recentHistory.length === 0 ? (
      <p className="history-empty">取引履歴はまだありません。</p>
    ) : (
      <>
        <HistoryList
          items={recentHistory}
          users={users}
          user={user}
          onGoToSend={onGoToSend}
          onGoToRequest={onGoToRequest}
        />
        {/* 全件を表示する取引履歴ページへ */}
        <button type="button" className="history-more" onClick={onGoToHistory}>
          すべての取引履歴を見る（全{history.length}件）
        </button>
      </>
    )}
  </section>

      {/* ログアウトのマークを押したときの確認 */}
      {confirmingLogout && (
        <LogoutConfirm
          onConfirm={() => {
            setConfirmingLogout(false)
            onLogout()
          }}
          onCancel={closeLogoutConfirm}
        />
      )}
    </main>

    
  )
}


