import { useState,useEffect, useRef } from 'react'
import { UserIcon } from './icons.jsx'
import { formatDate } from '../lib/format.js'
import { useI18n } from '../i18n/useI18n.js'

// 新しい順に並べ替える
export function sortByNewest(history) {
  return [...history].sort((a, b) => Date.parse(b.date) - Date.parse(a.date))
}



// 取引履歴のメッセージ表示・開閉機能
function HistoryMessage({ message }) {
  const { t } = useI18n()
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
            {t(expanded ? 'showLess' : 'showMore')}
          </button>
        )}
      </div>
    </div>
  )
}



// 取引履歴の一覧（口座ホームと取引履歴ページで共通）
// 名前・アイコンを押すと、その相手への「送金」「請求」を選べる
export default function HistoryList({ items, users, user, onGoToSend, onGoToRequest }) {
  const { t, money } = useI18n()
  // 送金・請求の選択欄を開いている取引のID
  const [openId, setOpenId] = useState(null)

  // 相手のIDから、ユーザー情報（名前・アイコン）を探す
  const findUser = (id) => users.find(person => person.id === id)

  return (
    <ul className="history-list">
      {items.map(item => {
        const partner = findUser(item.partnerId)
        const isSent = item.type === 'sent'
        // 請求されて支払ったお金は「請求の支払い」と書いて、普通の送金と見分ける
        // （送金・受取と同じ文字だけの表示にそろえる）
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
                <span className="history-name">{partner?.name ?? t('unknownUser')}</span>
                <span className="history-date">
                  {formatDate(item.date)}{'　'}
                  <span className="history-type">{t(isRequestPayment ? 'requestPayment' : isSent ? 'sent' : 'received')}</span>
                </span>
              </span>
            </button>

            <p className={'history-amount ' + (isSent ? 'sent' : 'received')}>
              {isSent ? '−' : '+'}{money(item.amount)}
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
                  {t('send')}
                </button>
                <button type="button" onClick={() => onGoToRequest(partner)}>
                  {t('request')}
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
