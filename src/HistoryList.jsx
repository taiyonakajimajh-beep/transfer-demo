import { useState } from 'react'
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
// 名前・アイコンを押すと、その相手への「送金」「請求」を選べる
export default function HistoryList({ items, users, user, onGoToSend, onGoToRequest }) {
  // 送金・請求の選択欄を開いている取引のID
  const [openId, setOpenId] = useState(null)

  // 相手のIDから、ユーザー情報（名前・アイコン）を探す
  const findUser = (id) => users.find(person => person.id === id)

  return (
    <ul className="history-list">
      {items.map(item => {
        const partner = findUser(item.partnerId)
        const isSent = item.type === 'sent'
        const canAct = partner && partner.id !== user.id
        return (
          <li key={item.id} className="history-item">
            <button
              type="button"
              className="history-person"
              disabled={!canAct}
              aria-expanded={openId === item.id}
              onClick={() => setOpenId(openId === item.id ? null : item.id)}
            >
              <span className="avatar" aria-hidden="true"><UserIcon user={partner} /></span>
              <span className="history-info">
                <span className="history-name">{partner?.name ?? '不明なユーザー'}</span>
                <span className="history-date">
                  {formatDate(item.date)}　{isSent ? '送金' : '受取'}
                </span>
              </span>
            </button>

            <p className={'history-amount ' + (isSent ? 'sent' : 'received')}>
              {isSent ? '−' : '+'}{item.amount.toLocaleString('ja-JP')}円
            </p>

            {openId === item.id && canAct && (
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
                <button type="button" onClick={() => onGoToRequest(partner)}>
                  請求
                </button>
              </div>
            )}
          </li>
        )
      })}
    </ul>
  )
}
