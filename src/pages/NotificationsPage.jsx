import { useRef, useState } from 'react'
import './NotificationsPage.css'
import { requestHash } from '../lib/createRequestLink.js'
import { UserIcon } from '../components/icons.jsx'
import RequestStatusList from './RequestStatusPage.jsx'
import { formatDate, yen } from '../lib/format.js'

function DismissButton({ name, item, onDismiss }) {
  const dialog = useRef(null)
  const [failed, setFailed] = useState(false)
  const amount = yen(item.amount)
  const batch = item.group?.mode === 'each'
  const action = batch ? '一括請求を断る' : '請求を一覧から削除'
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
        aria-label={name + 'さんからの' + amount + 'の' + action}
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
        <h3>{batch ? 'この一括請求を断りますか？' : 'この請求を一覧から削除しますか？'}</h3>
        <p><strong>{name}さんからの請求　{amount}</strong></p>
        {batch
          ? <p>あなたの分だけ請求者に「キャンセル済み」と表示されます。お金は移動せず、この請求には今後支払えません。</p>
          : <p>自分のお知らせからだけ消えます。支払いは行われず、相手の画面には未払いのまま残ります。</p>}
        {failed && <p role="alert">変更を保存できませんでした。最新の請求状況とブラウザの保存設定を確認してください。</p>}
        <div className="dismiss-actions">
          <button type="button" disabled={saving} onClick={() => dialog.current.close()}>
            {batch ? '戻る' : 'キャンセル'}
          </button>
          <button type="button" className="dismiss-ok" disabled={saving} onClick={confirmDismiss}>
            {saving ? '保存中…' : batch ? '請求を断る' : '削除する'}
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
  const isUnread = (item) => !seenIds.includes(item.id)
  const hasUnread = notifications.some(isUnread)
  // 既読のお知らせの数（「既読を削除」で消える数）
  const readCount = notifications.length - notifications.filter(isUnread).length
  // 「既読を削除」を押して、確認を出しているか
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const [deleteFailed, setDeleteFailed] = useState(false)

  return (
    <main className="home notifications" aria-label="お知らせ">
      <header className="heading">
        <button type="button" className="notifications-back" onClick={onBack}>
          ← 口座ホーム
        </button>
      </header>

      {/* 支払い済み・自分が一覧から削除した請求は除く */}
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
                    {item.remindedAt && (
                      <span className="unpaid-message reminder-label">再請求　{formatDate(item.remindedAt)}</span>
                    )}
                    {item.group && <span className="unpaid-message">
                      {item.group.mode === 'split' ? '割り勘' : '一括請求'}
                    </span>}
                    {item.message && <span className="unpaid-message">{item.message}</span>}
                  </span>
                  <span className="unpaid-amount">{yen(item.amount)}</span>
                  {/* 押すと、請求リンクを開いたときと同じ支払い画面へ */}
                  <button
                    type="button"
                    className="unpaid-pay"
                    onClick={() => { window.location.hash = requestHash(item) }}
                  >
                    支払う
                  </button>
                  <DismissButton name={from?.name ?? '不明なユーザー'} item={item} onDismiss={onDismiss} />
                </li>
              )
            })}
          </ul>
        </section>
      )}

      {hiddenBatches.length > 0 && (
        <details className="notifications-requests hidden-batches">
          <summary>以前に非表示にした一括請求（{hiddenBatches.length}件）</summary>
          <p>相手には未払いと表示されています。断る場合はゴミ箱から確定してください。</p>
          <ul>
            {hiddenBatches.map(item => {
              const name = users.find(u => u.id === item.requesterId)?.name ?? '不明なユーザー'
              return (
                <li key={item.requestId} className="unpaid-item">
                  <span className="unpaid-info">
                    <strong>{name}　{yen(item.amount)}</strong>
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
        <h2 className="notifications-subtitle">お知らせ</h2>
        <div className="notifications-heading-actions">
          {hasUnread && (
            <button type="button" className="notifications-read-all" onClick={onReadAll}>
              すべて既読にする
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
              既読を削除
            </button>
          )}
        </div>
      </div>

      {/* 既読を削除の確認 */}
      {confirmingDelete && (
        <div className="notifications-delete-confirm" role="group" aria-label="既読を削除の確認">
          <p>既読のお知らせ {readCount}件を削除しますか？</p>
          <small>未読のお知らせは残ります。取引履歴からは消えません。</small>
          <div>
            <button type="button" className="notifications-delete-cancel" onClick={() => setConfirmingDelete(false)}>
              やめる
            </button>
            <button
              type="button"
              className="notifications-delete-ok"
              onClick={() => {
                setConfirmingDelete(false)
                if (!onDeleteRead()) setDeleteFailed(true)
              }}
            >
              削除する
            </button>
          </div>
        </div>
      )}
      {deleteFailed && <p className="notifications-delete-error" role="alert">削除できませんでした。もう一度お試しください。</p>}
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

      <section className="notifications-my-requests" aria-labelledby="my-requests-title">
        <h2 id="my-requests-title" className="notifications-subtitle">自分が出した請求</h2>
        <RequestStatusList requests={myRequests} users={users} onCollection={onCollection} onHide={onHideRequest} onCancel={onCancelRequest} />
      </section>
    </main>
  )
}
