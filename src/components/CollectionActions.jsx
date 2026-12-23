import { useRef, useState } from 'react'
import './CollectionActions.css'
import { shareOf, shareSum } from '../lib/splitSlot.js'
import { formatDate, yen } from '../lib/format.js'

export default function CollectionActions({ item, users, onCollection }) {
  const dialog = useRef(null)
  const [action, setAction] = useState('')
  const [ids, setIds] = useState([])
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const unpaid = item.unpaidIds
  const split = item.group.mode === 'split'
  const closing = action === 'complete'
  const changed = ids.some(id => !unpaid.includes(id)) || (closing && ids.length !== unpaid.length)
  const name = id => users.find(user => user.id === id)?.name ?? '不明なユーザー'

  function open(mode) {
    setAction(mode)
    setIds([...unpaid])
    setError('')
    setNotice('')
    dialog.current.showModal()
  }

  async function confirm() {
    if (busy || !ids.length || changed) return
    setBusy(true)
    try {
      const failure = await onCollection(item.requestId, action, ids)
      if (failure) return setError(failure)
      setNotice(closing ? '' : ids.length + '人のお知らせに再請求を表示しました。')
      dialog.current?.close()
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      {unpaid.length > 0 && (
        <div className="collection-buttons">
          <button type="button" className="remind-open" onClick={() => open('remind')}>未払いの人に再請求</button>
          {split && <button type="button" className="end-open" onClick={() => open('complete')}>割り勘を終了</button>}
        </div>
      )}
      {notice && unpaid.length > 0 && <p role="status" className="collection-notice">{notice}</p>}

      <dialog className="dismiss-dialog collection-dialog" ref={dialog}
        aria-label={closing ? '割り勘の終了' : '再請求の確認'}
        onCancel={event => { if (busy) event.preventDefault() }}>
        <h3>{closing ? '割り勘を終了しますか？' : '再請求する人を選択'}</h3>
        <p>{item.message || (split ? '割り勘' : '一括請求')}{!item.group.amounts && '　1人 ' + yen(item.amount)}</p>
        {closing ? (
          <>
            <p><strong>未回収 {ids.length}人分　{yen(shareSum(item, ids))}</strong></p>
            <p>{ids.map(id => item.group.amounts ? name(id) + ' ' + yen(shareOf(item, id)) : name(id)).join('、')}</p>
            <p>未回収のまま全体を終了します。残高や取引履歴は変わりません。終了後は支払いも再請求もできません。</p>
          </>
        ) : (
          <>
            <p>同じ金額とメッセージで、相手のお知らせに再表示します。請求額は増えません。</p>
            <div className="collection-select">
              <label>
                <input type="checkbox" checked={unpaid.length > 0 && unpaid.every(id => ids.includes(id))}
                  disabled={busy} onChange={e => setIds(e.target.checked ? [...unpaid] : [])} />
                未払い全員
              </label>
              {unpaid.map(id => (
                <label key={id}>
                  <input type="checkbox" checked={ids.includes(id)} disabled={busy}
                    onChange={e => setIds(e.target.checked ? [...ids, id] : ids.filter(other => other !== id))} />
                  <span>{name(id)}{item.group.amounts && '　' + yen(shareOf(item, id))}
                    {item.reminders?.[id] && <small>前回の再請求　{formatDate(item.reminders[id])}</small>}
                  </span>
                </label>
              ))}
            </div>
          </>
        )}
        {(error || changed) && <p role="alert">{error || '支払い状況が変わりました。いったん戻って確認してください。'}</p>}
        <div className="dismiss-actions">
          <button type="button" disabled={busy} onClick={() => dialog.current.close()}>戻る</button>
          <button type="button" className="dismiss-ok" disabled={busy || !ids.length || changed}
            onClick={confirm}>
            {busy ? '保存中…' : closing ? '全体を終了する' : ids.length + '人に再請求'}
          </button>
        </div>
      </dialog>
    </>
  )
}
