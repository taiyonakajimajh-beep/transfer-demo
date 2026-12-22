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
// まだ見ていないお知らせ（seenIds に入っていないもの）には「未読」の印を付ける
// 開いただけでは既読にせず、1件ずつ押したら既読にする
export default function NotificationsPage({ notifications, seenIds, onRead, onReadAll, onBack }) {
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

      {notifications.length === 0 ? (
        <p className="notifications-empty">お知らせはまだありません。</p>
      ) : (
        <ul className="notifications-list">
          {notifications.map(item => (
            <li key={item.id}>
              {/* 押すと、このお知らせだけ既読になる（請求のお知らせなら支払い画面も開く） */}
              <button
                type="button"
                className={'notifications-item' + (isUnread(item) ? ' unread' : '')}
                onClick={() => onRead(item)}
              >
                <span className="notifications-item-title">
                  {isUnread(item) && <span className="notifications-new">未読</span>}
                  {item.paid && <span className="notifications-paid">支払い済み</span>}
                  {item.title}
                </span>
                {item.body && <span className="notifications-item-body">{item.body}</span>}
                <span className="notifications-item-date">
                  {formatDate(item.date)}
                  {item.action && !item.paid && <span className="notifications-action">支払い画面へ ›</span>}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </main>
  )
}
