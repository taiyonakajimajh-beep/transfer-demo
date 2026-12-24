import { useRef, useState } from 'react'
import './NotificationsPage.css'
import { requestHash } from '../lib/createRequestLink.js'
import { UserIcon } from '../components/icons.jsx'
import RequestStatusList from '../components/RequestStatusList.jsx'
import { formatAmount, formatDate } from '../lib/format.js'
import { useI18n } from '../i18n/useI18n.js'
import { findUser } from '../lib/users.js'

function DismissButton({ name, item, onDismiss }) {
  const { t } = useI18n()
  const dialog = useRef(null)
  const [failed, setFailed] = useState(false)
  const amount = formatAmount(item.amount)
  const batch = item.group?.mode === 'each'
  const action = t(batch ? 'declineGroup' : 'removeRequest')
  const [saving, setSaving] = useState(false)

  async function confirmDismiss() {
    if (saving) return
    setSaving(true)
    try {
      if (await onDismiss(item)) dialog.current?.close()
      else setFailed(true)
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <button
        type="button" className="unpaid-trash" title={action}
        aria-label={t('dismissLabel', { name, amount, action })}
        aria-haspopup="dialog"
        onClick={() => {
          setFailed(false)
          dialog.current.showModal()
        }}
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
          strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 6h18M9 6V3h6v3M5 6l1 14a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1l1-14M10 10v7m4-7v7" />
        </svg>
      </button>
      <dialog ref={dialog} className="dismiss-dialog" aria-label={action}
        onCancel={event => { if (saving) event.preventDefault() }}>
        <h3>{t(batch ? 'declineQuestion' : 'removeQuestion')}</h3>
        <p><strong>{t('requestFrom', { name, amount })}</strong></p>
        <p>{t(batch ? 'declineExplain' : 'removeExplain')}</p>
        {failed && <p role="alert">{t('dismissFailed')}</p>}
        <div className="dismiss-actions">
          <button type="button" disabled={saving} onClick={() => dialog.current.close()}>
            {t(batch ? 'back' : 'cancel')}
          </button>
          <button type="button" className="dismiss-ok" disabled={saving} onClick={confirmDismiss}>
            {t(saving ? 'saving' : batch ? 'decline' : 'delete')}
          </button>
        </div>
      </dialog>
    </>
  )
}

// お知らせ画面
// まだ見ていないお知らせ（seenIds に入っていないもの）には「未読」の印を付ける
// 開いただけでは既読にせず、1件ずつ押したら既読にする
export default function NotificationsPage({ requests = [], hiddenBatches = [], myRequests = [], users = [], notifications, seenIds, onRead, onReadAll, onDismiss, onCollection, onHideRequest, onCancelRequest, onDeleteRead, onBack }) {
  const { t, tNotification, money } = useI18n()
  const isUnread = (item) => !seenIds.includes(item.id)
  const hasUnread = notifications.some(isUnread)
  // 既読のお知らせの数（「既読を削除」で消える数）
  const readCount = notifications.length - notifications.filter(isUnread).length
  // 「既読を削除」を押して、確認を出しているか
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const [deleteFailed, setDeleteFailed] = useState(false)

  return (
    <main className="home notifications" aria-label={t('notifications')}>
      <header className="heading">
        <button type="button" className="notifications-back" onClick={onBack}>
          ← {t('home')}
        </button>
      </header>

      {/* 支払い済み・自分が一覧から削除した請求は除く */}
      {requests.length > 0 && (
        <section className="notifications-requests" aria-labelledby="unpaid-title">
          <h2 id="unpaid-title">{t('unpaidRequests', { count: requests.length })}</h2>
          <ul>
            {requests.map(item => {
              const from = findUser(users, item.requesterId)
              return (
                <li key={item.requestId} className="unpaid-item">
                  <span className="avatar" aria-hidden="true"><UserIcon user={from} /></span>
                  <span className="unpaid-info">
                    <span className="unpaid-name">{from?.name ?? t('unknownUser')}</span>
                    {item.remindedAt && (
                      <span className="unpaid-message reminder-label">{t('requestedAgain')}{'　'}{formatDate(item.remindedAt)}</span>
                    )}
                    {item.group && <span className="unpaid-message">
                      {t(item.group.mode === 'split' ? 'splitBill' : 'groupRequest')}
                    </span>}
                    {item.message && <span className="unpaid-message">{item.message}</span>}
                  </span>
                  <span className="unpaid-amount">{money(item.amount)}</span>
                  {/* 押すと、請求リンクを開いたときと同じ支払い画面へ */}
                  <button
                    type="button"
                    className="unpaid-pay"
                    onClick={() => { window.location.hash = requestHash(item) }}
                  >
                    {t('pay')}
                  </button>
                  <DismissButton name={from?.name ?? t('unknownUser')} item={item} onDismiss={onDismiss} />
                </li>
              )
            })}
          </ul>
        </section>
      )}

      {hiddenBatches.length > 0 && (
        <details className="notifications-requests hidden-batches">
          <summary>{t('hiddenRequests', { count: hiddenBatches.length })}</summary>
          <p>{t('hiddenRequestsNote')}</p>
          <ul>
            {hiddenBatches.map(item => {
              const name = findUser(users, item.requesterId)?.name ?? t('unknownUser')
              return (
                <li key={item.requestId} className="unpaid-item">
                  <span className="unpaid-info">
                    <strong>{name}　{money(item.amount)}</strong>
                    <span className="unpaid-message">{formatDate(item.createdAt)}　{item.message}</span>
                  </span>
                  <DismissButton name={name} item={item} onDismiss={onDismiss} />
                </li>
              )
            })}
          </ul>
        </details>
      )}

      <div className="notifications-heading">
        <h2 className="notifications-subtitle">{t('notifications')}</h2>
        <div className="notifications-heading-actions">
          {hasUnread && (
            <button type="button" className="notifications-read-all" onClick={onReadAll}>
              {t('readAll')}
            </button>
          )}
          {/* 既読のお知らせがあるときだけ、まとめて削除できる（押すと確認を出す） */}
          {onDeleteRead && readCount > 0 && !confirmingDelete && (
            <button
              type="button"
              className="notifications-read-all notifications-delete-read"
              onClick={() => {
                setDeleteFailed(false)
                setConfirmingDelete(true)
              }}
            >
              {t('deleteRead')}
            </button>
          )}
        </div>
      </div>

      {/* 既読を削除の確認 */}
      {confirmingDelete && (
        <div className="notifications-delete-confirm" role="group" aria-label={t('deleteReadConfirm')}>
          <p>{t('deleteReadQuestion', { count: readCount })}</p>
          <small>{t('deleteReadNote')}</small>
          <div>
            <button type="button" className="notifications-delete-cancel" onClick={() => setConfirmingDelete(false)}>
              {t('stop')}
            </button>
            <button
              type="button"
              className="notifications-delete-ok"
              onClick={() => {
                setConfirmingDelete(false)
                if (!onDeleteRead()) setDeleteFailed(true)
              }}
            >
              {t('delete')}
            </button>
          </div>
        </div>
      )}
      {deleteFailed && <p className="notifications-delete-error" role="alert">{t('deleteReadFailed')}</p>}
      {notifications.length === 0 ? (
        <p className="notifications-empty">{t('noNotifications')}</p>
      ) : (
        <ul className="notifications-list">
          {notifications.map(item => {
            const { title, body } = tNotification(item)
            return (
            <li key={item.id}>
              {/* 押すと、このお知らせだけ既読になる */}
              <button
                type="button"
                className={'notifications-item' + (isUnread(item) ? ' unread' : '')}
                onClick={() => onRead(item.id)}
              >
                <span className="notifications-item-title">
                  {isUnread(item) && <span className="notifications-new">{t('unread')}</span>}
                  {title}
                </span>
                {body && <span className="notifications-item-body">{body}</span>}
                <span className="notifications-item-date">{formatDate(item.date)}</span>
              </button>
            </li>
            )
          })}
        </ul>
      )}

      <section className="notifications-my-requests" aria-labelledby="my-requests-title">
        <h2 id="my-requests-title" className="notifications-subtitle">{t('myRequests')}</h2>
        <RequestStatusList requests={myRequests} users={users} onCollection={onCollection} onHide={onHideRequest} onCancel={onCancelRequest} />
      </section>
    </main>
  )
}
