import './NotificationsPage.css'

// 日時を「12/22 11:40」の形にする
const formatDate = (date) =>
  new Date(date).toLocaleString('ja-JP', {
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })

// お知らせ画面
// 開く前にまだ見ていなかったお知らせ（seenIds に入っていないもの）には「未読」の印を付ける
export default function NotificationsPage({ notifications, seenIds, onBack }) {
  const isUnread = (item) => !seenIds.includes(item.id)

  return (
    <main className="home notifications">
      <header className="heading">
        <button type="button" className="notifications-back" onClick={onBack}>
          ← 口座ホーム
        </button>
      </header>

      <h1 className="notifications-title">お知らせ</h1>

      {notifications.length === 0 ? (
        <p className="notifications-empty">お知らせはまだありません。</p>
      ) : (
        <ul className="notifications-list">
          {notifications.map(item => (
            <li key={item.id} className={'notifications-item' + (isUnread(item) ? ' unread' : '')}>
              <p className="notifications-item-title">
                {isUnread(item) && <span className="notifications-new">未読</span>}
                {item.title}
              </p>
              {item.body && <p className="notifications-item-body">{item.body}</p>}
              <p className="notifications-item-date">{formatDate(item.date)}</p>
            </li>
          ))}
        </ul>
      )}
    </main>
  )
}
