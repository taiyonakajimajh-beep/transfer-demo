import './NotificationsPage.css'
import { requestHash } from '../createRequestLink.js'
import { UserIcon } from '../icons.jsx'
import RequestStatusList from './RequestStatusPage.jsx'

// 日時を「12/22 11:40」の形にする
const formatDate = (date) =>
  new Date(date).toLocaleString('ja-JP', {
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })

// お知らせ画面
// まだ見ていないお知らせ（seenIds に入っていないもの）には「未読」の印を付ける
// 開いただけでは既読にせず、1件ずつ押したら既読にする
export default function NotificationsPage({ requests = [], myRequests = [], users = [], notifications, seenIds, onRead, onReadAll, onBack }) {
  const isUnread = (item) => !seenIds.includes(item.id)
  const hasUnread = notifications.some(isUnread)

  return (
    <main className="home notifications">
      <header className="heading">
        <button type="button" className="notifications-back" onClick={onBack}>
          ← 口座ホーム
        </button>
      </header>

      <div className="notifications-heading">
        <h1 className="notifications-title">お知らせ</h1>
        {hasUnread && (
          <button type="button" className="notifications-read-all" onClick={onReadAll}>
            すべて既読にする
          </button>
        )}
      </div>

      {/* 支払いが必要な請求（既読とは関係なく、支払うまで表示する） */}
      {requests.length > 0 && (
        <section className="notifications-requests" aria-labelledby="unpaid-title">
          <h2 id="unpaid-title">支払いが必要な請求（{requests.length}件）</h2>
          <ul>
            {requests.map(item => {
              const from = users.find(user => user.id === item.requesterId)
              return (
                <li key={item.requestId} className="unpaid-item">
                  <span className="avatar" aria-hidden="true"><UserIcon user={from} /></span>
                  <span className="unpaid-info">
                    <span className="unpaid-name">{from?.name ?? '不明なユーザー'}</span>
                    {item.message && <span className="unpaid-message">{item.message}</span>}
                  </span>
                  <span className="unpaid-amount">{item.amount.toLocaleString('ja-JP')}円</span>
                  {/* 押すと、請求リンクを開いたときと同じ支払い画面へ */}
                  <button
                    type="button"
                    className="unpaid-pay"
                    onClick={() => { window.location.hash = requestHash(item) }}
                  >
                    支払う
                  </button>
                </li>
              )
            })}
          </ul>
        </section>
      )}

      <h2 className="notifications-subtitle">お知らせ</h2>
      {notifications.length === 0 ? (
        <p className="notifications-empty">お知らせはまだありません。</p>
      ) : (
        <ul className="notifications-list">
          {notifications.map(item => (
            <li key={item.id}>
              {/* 押すと、このお知らせだけ既読になる */}
              <button
                type="button"
                className={'notifications-item' + (isUnread(item) ? ' unread' : '')}
                onClick={() => onRead(item.id)}
              >
                <span className="notifications-item-title">
                  {isUnread(item) && <span className="notifications-new">未読</span>}
                  {item.title}
                </span>
                {item.body && <span className="notifications-item-body">{item.body}</span>}
                <span className="notifications-item-date">{formatDate(item.date)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {/* 自分が出した請求（以前の「請求状況を確認」） */}
    <section className="notifications-my-requests" aria-labelledby="my-requests-title">
      <h2 id="my-requests-title" className="notifications-subtitle">自分が出した請求</h2>
      <RequestStatusList requests={myRequests} users={users} />
    </section>
    </main>
  )
}