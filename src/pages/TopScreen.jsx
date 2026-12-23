import { useCallback, useState } from 'react'
import './TopScreen.css'
import { UserIcon } from '../components/icons.jsx'
import HistoryList, { sortByNewest } from '../components/HistoryList.jsx'
import SettingsMenu from '../components/SettingsMenu.jsx'
import LogoutConfirm from '../components/LogoutConfirm.jsx'
import { formatAmount } from '../lib/format.js'
import { useI18n } from '../i18n/useI18n.js'

// 口座ホームに出す取引履歴の件数
// 口座ホームに出す取引履歴の件数
const RECENT_COUNT = 5

export default function TopScreen({ user, users, history, onGoToSend, onGoToRequest, onLogout, onGoToIcon, onGoToHistory, onGoToNotifications, onGoToPassword, unreadCount = 0 }) {
  const { t } = useI18n()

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
          <h1>{t('home')}</h1>
          {/* 通知ボタン（ベルのマーク）。未読があれば数を出す */}
          <button
            type="button"
            className="notify-button"
            onClick={onGoToNotifications}
            aria-label={unreadCount > 0 ? t('notificationsUnread', { count: unreadCount }) : t('notifications')}
            title={t('notifications')}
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
        {/* 右側：設定ボタン（ナイトモードとログアウトをまとめたメニュー） */}
        <div className="heading-right">
          <SettingsMenu onLogout={() => setConfirmingLogout(true)} onChangePassword={onGoToPassword} />
        </div>
      </header>

      <section className="profile" aria-label={t('userInfo')}>
        {/* アイコンを押すとアイコン選択画面へ */}
        <button
          type="button"
          className="avatar avatar-button"
          onClick={onGoToIcon}
          aria-label={t('changeIcon')}
          title={t('changeIcon')}
        >
          <UserIcon user={user} />
        </button>
        <div>
          <h2>{user.name}</h2>
          <p>{t('accountNumber')}{'　'}{user.kozaBango}</p>
        </div>
      </section>

      <section className="balance" aria-labelledby="balance-title">
        <div className="heading">
          <h2 id="balance-title">{t('balance')}</h2>
          <button type="button" onClick={() => setVisible(!visible)}>
            {t(visible ? 'hideBalance' : 'showBalance')}
          </button>
        </div>
        <p className="amount" aria-live="polite">
          {visible ? formatAmount(user.zandaka) : '•••••'}
          <span>{t('yenUnit')}</span>
        </p>
      </section>
      <p className="notice">{t('practiceNotice')}</p>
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
  {t('sendMoney')}
</button>


{/* 請求画面への遷移ボタンのコード */}
<button
  type="button"
  className="request-button"
  onClick={() => onGoToRequest()}
>
  {t('requestMoney')}
</button>


  {/* 取引履歴（最新5件） */}
    <section className="history" aria-labelledby="history-title">
    <h2 id="history-title">{t('history')}</h2>
    {recentHistory.length === 0 ? (
      <p className="history-empty">{t('historyEmpty')}</p>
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
          {t('viewAllHistory', { count: history.length })}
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


