import { UserIcon } from './icons.jsx'

// 新しい順に並べ替える
export function sortByNewest(history) {
  return [...history].sort((a, b) => Date.parse(b.date) - Date.parse(a.date))
}

// 日時を「12/22 11:40」の形にする
const formatDate = (date) =>
  new Date(date).toLocaleString('ja-JP', {
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })

// 取引履歴の一覧（口座ホームと取引履歴ページで共通）
export default function HistoryList({ items, users }) {
  // 相手のIDから、ユーザー情報（名前・アイコン）を探す
  const findUser = (id) => users.find(person => person.id === id)

  return (
    <ul className="history-list">
      {items.map(item => {
        const partner = findUser(item.partnerId)
        const isSent = item.type === 'sent'
        return (
          <li key={item.id} className="history-item">
            <span className="avatar" aria-hidden="true"><UserIcon user={partner} /></span>
            <div className="history-info">
              <p className="history-name">{partner?.name ?? '不明なユーザー'}</p>
              <p className="history-date">
                {formatDate(item.date)}　{isSent ? '送金' : '受取'}
              </p>
            </div>
            <p className={'history-amount ' + (isSent ? 'sent' : 'received')}>
              {isSent ? '−' : '+'}{item.amount.toLocaleString('ja-JP')}円
            </p>
          </li>
        )
      })}
    </ul>
  )
}
