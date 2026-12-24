import { useRef, useState } from 'react'
import './CollectionActions.css'
import { shareOf, shareSum } from '../lib/splitSlot.js'
import { formatAmount, formatDate } from '../lib/format.js'
import { useI18n } from '../i18n/useI18n.js'
import { findUser } from '../lib/users.js'

export default function CollectionActions({ item, users, onCollection }) {
  const { t, tText, money } = useI18n()
  const dialog = useRef(null)
  const [action, setAction] = useState('')
  const [ids, setIds] = useState([])
  const [error, setError] = useState('')
  // 再請求を送った人数（0なら何も出さない）
  const [remindedCount, setRemindedCount] = useState(0)
  const [busy, setBusy] = useState(false)
  const unpaid = item.unpaidIds
  const split = item.group.mode === 'split'
  const closing = action === 'complete'
  const changed = ids.some(id => !unpaid.includes(id)) || (closing && ids.length !== unpaid.length)
  const name = id => findUser(users, id)?.name ?? t('unknownUser')

  function open(mode) {
    setAction(mode)
    setIds([...unpaid])
    setError('')
    setRemindedCount(0)
    dialog.current.showModal()
  }

  async function confirm() {
    if (busy || !ids.length || changed) return
    setBusy(true)
    try {
      const failure = await onCollection(item.requestId, action, ids)
      if (failure) return setError(failure)
      setRemindedCount(closing ? 0 : ids.length)
      dialog.current?.close()
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      {unpaid.length > 0 && (
        <div className="collection-buttons">
          <button type="button" className="remind-open" onClick={() => open('remind')}>{t('remindUnpaid')}</button>
          {split && <button type="button" className="end-open" onClick={() => open('complete')}>{t('endSplit')}</button>}
        </div>
      )}
      {remindedCount > 0 && unpaid.length > 0 && <p role="status" className="collection-notice">{t('reminded', { count: remindedCount })}</p>}

      <dialog className="dismiss-dialog collection-dialog" ref={dialog}
        aria-label={t(closing ? 'endSplitLabel' : 'remindLabel')}
        onCancel={event => { if (busy) event.preventDefault() }}>
        <h3>{t(closing ? 'endSplitQuestion' : 'chooseRemind')}</h3>
        <p>{item.message || t(split ? 'splitBill' : 'groupRequest')}{!item.group.amounts && '　' + t('perPerson', { amount: formatAmount(item.amount) })}</p>
        {closing ? (
          <>
            <p><strong>{t('uncollected', { count: ids.length, amount: formatAmount(shareSum(item, ids)) })}</strong></p>
            <p>{ids.map(id => item.group.amounts ? name(id) + ' ' + money(shareOf(item, id)) : name(id)).join(t('listSeparator'))}</p>
            <p>{t('endSplitNote')}</p>
          </>
        ) : (
          <>
            <p>{t('remindNote')}</p>
            <div className="collection-select">
              <label>
                <input type="checkbox" checked={unpaid.length > 0 && unpaid.every(id => ids.includes(id))}
                  disabled={busy} onChange={e => setIds(e.target.checked ? [...unpaid] : [])} />
                {t('allUnpaid')}
              </label>
              {unpaid.map(id => (
                <label key={id}>
                  <input type="checkbox" checked={ids.includes(id)} disabled={busy}
                    onChange={e => setIds(e.target.checked ? [...ids, id] : ids.filter(other => other !== id))} />
                  <span>{name(id)}{item.group.amounts && '　' + money(shareOf(item, id))}
                    {item.reminders?.[id] && <small>{t('lastReminder', { date: formatDate(item.reminders[id]) })}</small>}
                  </span>
                </label>
              ))}
            </div>
          </>
        )}
        {(error || changed) && <p role="alert">{tText(error) || t('statusChanged')}</p>}
        <div className="dismiss-actions">
          <button type="button" disabled={busy} onClick={() => dialog.current.close()}>{t('back')}</button>
          <button type="button" className="dismiss-ok" disabled={busy || !ids.length || changed}
            onClick={confirm}>
            {busy ? t('saving') : closing ? t('endAll') : t('remindPeople', { count: ids.length })}
          </button>
        </div>
      </dialog>
    </>
  )
}
