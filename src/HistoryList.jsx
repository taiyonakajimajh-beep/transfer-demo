import { useState,useEffect, useRef } from 'react'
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



// 取引履歴のメッセージ表示・開閉機能
function HistoryMessage({ message }) {
  const [expanded, setExpanded] = useState(false)
  const [isLong, setIsLong] = useState(false)
  const messageRef = useRef(null)

  useEffect(() => {
    const element = messageRef.current
    if (!element) return

    const checkLength = () => {
      const lineHeight = parseFloat(
        window.getComputedStyle(element).lineHeight
      )

      setIsLong(element.scrollHeight > lineHeight * 2 + 1)
    }

    checkLength()

    const observer = new ResizeObserver(checkLength)
    observer.observe(element)

    return () => observer.disconnect()
  }, [message, expanded])

  return (
    <div className="history-message">
      <span className="history-message-icon" aria-hidden="true">
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinejoin="round"
        >
          <path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5H3l2.5-4A8.5 8.5 0 1 1 21 11.5Z" />
        </svg>
      </span>

      <div className="history-message-content">
        <p
          ref={messageRef}
          className={
            'history-message-text' + (expanded ? ' expanded' : '')
          }
        >
          {message}
        </p>

        {isLong && (
          <button
            type="button"
            className="history-message-toggle"
            aria-expanded={expanded}
            onClick={() => setExpanded(!expanded)}
          >
            {expanded ? '閉じる ↑' : 'もっと見る ↓'}
          </button>
        )}
      </div>
    </div>
  )
}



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
        // 請求されて支払ったお金（普通の送金と見分けるため、ラベルを付ける）
        const isRequestPayment = isSent && Boolean(item.requestId)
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
                  {formatDate(item.date)}{'　'}
                  {isRequestPayment
                    ? <span className="history-label">請求の支払い</span>
                    : isSent ? '送金' : '受取'}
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

            {/* 取引メッセージの表示 */}
            {item.message?.trim() && (
               <HistoryMessage message={item.message} />
           )}


          </li>
        )
      })}
    </ul>
  )
}
