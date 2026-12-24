import { useState } from 'react'
import './RequestStatusList.css'
import CollectionActions from './CollectionActions.jsx'
import { UserIcon } from './icons.jsx'
import { requestStatus } from '../lib/requestStatus.js'
import { requestUrl } from '../lib/createRequestLink.js'
import { findUser } from '../lib/users.js'
import { shareOf, shareSum } from '../lib/splitSlot.js'
import { formatAmount, formatDate } from '../lib/format.js'
import { useI18n } from '../i18n/useI18n.js'

// 最初に表示する件数。これより多いときは「もっと見る」で開く
const FIRST_COUNT = 3

// リンクで送る請求か（宛先 toId がなく、割り勘・一括請求でもないもの）
const isLinkRequest = item => !item.toId && !item.group

// 人の横に付ける印（支払済み・未払い・キャンセル・手動終了）
const MARKS = { paid: '✓', unpaid: '!', cancelled: '−', manual: '−' }

// アイコン＋名前を並べる（支払済み・未払いなどで共通）。割り勘スロットのときは1人ずつの金額も出す
function PersonList({ ids, kind, item, users }) {
  const { t, money } = useI18n()
  return (
    <ul className={'status-people ' + kind}>
      {ids.map(id => {
        const person = findUser(users, id)
        return (
          <li key={id}>
            <span className="status-person-icon">
              <span className="avatar" aria-hidden="true"><UserIcon user={person} /></span>
              <span className="status-mark" aria-hidden="true">{MARKS[kind]}</span>
            </span>
            <span>
              {person?.name ?? t('unknownUser')}
              {item.group?.amounts && <small className="status-person-share">{money(shareOf(item, id))}</small>}
            </span>
          </li>
        )
      })}
    </ul>
  )
}

// 自分が出した請求の一覧（お知らせ画面の中で使う）
// 請求ごとに、支払った人と、まだ払っていない人を表示する
// onHide(requestId)   … 支払い済みの請求を一覧から削除する（渡されたときだけボタンを出す）
// onCancel(requestId) … まだ支払われていない請求を取り消す（渡されたときだけボタンを出す）
export default function RequestStatusList({ requests, users, onCollection, onHide, onCancel }) {
  const { t, tText, money } = useI18n()
  // 「もっと見る」で全部を開いているか
  const [expanded, setExpanded] = useState(false)
  // 確認を出している請求と、その操作（'hide' = 一覧から削除、'cancel' = 取り消す）
  const [confirming, setConfirming] = useState(null)
  // 「リンクをもう一度コピー」でコピーできた請求の ID
  const [copiedId, setCopiedId] = useState(null)

  // 記録した請求から、元と同じ請求リンクを作り直してコピーする
  const copyLink = async (item) => {
    const link = requestUrl(item)
    try {
      await navigator.clipboard.writeText(link)
      setCopiedId(item.requestId)
    } catch {
      // クリップボードが使えないときは、リンクをそのまま見せてコピーしてもらう
      window.prompt(t('copyThisLink'), link)
    }
  }

  if (requests.length === 0) {
    return <p className="status-empty">{t('noMyRequests')}</p>
  }

  // 閉じているときは新しい順に FIRST_COUNT 件だけ出す
  const shown = expanded ? requests : requests.slice(0, FIRST_COUNT)
  const hiddenCount = requests.length - FIRST_COUNT

  return (
    <>
    <ul className="status-list">
      {shown.map(item => {
        const paidIds = item.payments.map(payment => payment.ownerId)
        const total = item.payments.reduce((sum, payment) => sum + payment.amount, 0)
        // 支払いの状況（支払い済み・一部支払い済み・未払い・支払い待ち）で色分けする
        const status = requestStatus(item)
        const manual = item.completedIds ?? []
        const cancelled = item.cancelledIds ?? []
        const targetCount = item.receivedBy.length - cancelled.length
        return (
          <li key={item.requestId} className={'status-card ' + status.key}>
            {/* ① 請求の情報 */}
            <div className="status-summary">
              <p className="status-amount">
                {item.group && t(item.group.mode === 'split' ? 'splitBill' : 'groupRequest') + ' '}
                {money(item.group?.amounts ? shareSum(item, item.receivedBy) : item.amount * (item.group ? targetCount : 1))}
              </p>
              <span className={'status-badge ' + status.key}>{tText(status.label)}</span>
            </div>
            <p className="status-date">{formatDate(item.createdAt)}</p>
            {item.message && <p className="status-message">{item.message}</p>}

            {item.group && (
              <div className="group-progress">
                <p>{item.group.amounts ? t('slotTargets', { count: targetCount }) : t('perPersonLine', { amount: formatAmount(item.amount), count: targetCount })}</p>
                {cancelled.length > 0 && (
                  <p>{t('originalLine', { total: formatAmount(item.group.total), cancelled: formatAmount(item.amount * cancelled.length) })}</p>
                )}
                {item.group.mode === 'split' && (
                  <p>{t('totalLine', { total: formatAmount(item.group.total), mine: formatAmount(item.group.mine) })}{item.group.includeSelf === false && t('selfNotIncluded')}</p>
                )}
                {manual.length
                  ? <p>{t('collectedUncollected', { total: formatAmount(total), rest: formatAmount(shareSum(item, manual)) })}</p>
                  : <p>{t('collectedRemaining', { total: formatAmount(total), rest: formatAmount(shareSum(item, item.unpaidIds)) })}</p>}
                {targetCount > 0 && !manual.length && (
                  <progress aria-label={t('collectedPeople')} max={targetCount} value={paidIds.length} />
                )}
              </div>
            )}

            {cancelled.length > 0 && (
              <>
                <h3 className="status-heading cancelled">{t('declinedCount', { count: cancelled.length })}</h3>
                <PersonList users={users} item={item} ids={cancelled} kind="cancelled" />
              </>
            )}

            {manual.length > 0 && (
              <>
                <h3 className="status-heading manual">{t('endedCount', { count: manual.length })}</h3>
                <PersonList users={users} item={item} ids={manual} kind="manual" />
                <p className="status-date">{t('splitEndedAt', { date: formatDate(item.endedAt) })}</p>
              </>
            )}

            {/* ② 支払済みアカウント */}
            {/* 支払った人がいるときだけ緑にする（0人のときはふつうの見出しの色） */}
            <h3 className={'status-heading' + (paidIds.length > 0 ? ' paid' : '')}>
              {t('paidCount', { count: paidIds.length })}
              {paidIds.length > 0 && <span>{t('paidSum', { amount: formatAmount(total) })}</span>}
            </h3>
            {paidIds.length === 0
              ? targetCount > 0 && !manual.length && <p className="status-none">{t('nobodyPaid')}</p>
              : <PersonList users={users} item={item} ids={paidIds} kind="paid" />}

            {/* 請求が届いているが、まだ払っていない人 */}
            {item.unpaidIds.length > 0 && (
              <>
                <h3 className="status-heading unpaid">{t('unpaidCount', { count: item.unpaidIds.length })}</h3>
                <PersonList users={users} item={item} ids={item.unpaidIds} kind="unpaid" />
              </>
            )}
            {/* 割り勘・一括請求は専用の操作だけを表示する */}
            {item.group ? (
              <CollectionActions item={item} users={users} onCollection={onCollection} />
            ) : confirming?.id === item.requestId ? (
              <div className="status-hide-confirm" role="group" aria-label={t(confirming.kind === 'cancel' ? 'confirmWithdraw' : 'confirmRemove')}>
                <p>
                  {confirming.kind !== 'cancel'
                    ? t('removeQuestion')
                    // リンクで送った請求と、アプリの中で送った請求で説明を変える
                    : isLinkRequest(item)
                      ? t('withdrawLinkQuestion')
                      : t('withdrawQuestion')}
                </p>
                <div>
                  <button type="button" className="status-hide-cancel" onClick={() => setConfirming(null)}>
                    {t('stop')}
                  </button>
                  <button
                    type="button"
                    className="status-hide-ok"
                    onClick={() => {
                      setConfirming(null)
                      if (confirming.kind === 'cancel') onCancel(item.requestId)
                      else onHide(item.requestId)
                    }}
                  >
                    {t(confirming.kind === 'cancel' ? 'withdraw' : 'delete')}
                  </button>
                </div>
              </div>
            ) : status.key === 'paid' ? (
              onHide && (
                <button type="button" className="status-hide" onClick={() => setConfirming({ id: item.requestId, kind: 'hide' })}>
                  {t('removeFromList')}
                </button>
              )
            ) : (
              <>
                <div className="collection-buttons">
                  {isLinkRequest(item) && (
                    <button type="button" className="status-copy" onClick={() => copyLink(item)}>
                      {t('copyLinkAgain')}
                    </button>
                  )}
                  {onCancel && (
                    <button type="button" onClick={() => setConfirming({ id: item.requestId, kind: 'cancel' })}>
                      {t('withdraw')}
                    </button>
                  )}
                </div>
                {copiedId === item.requestId && (
                  <p className="collection-notice" role="status">{t('copied')}</p>
                )}
              </>
            )}
          </li>
        )
      })}
    </ul>

    {/* 件数が多いときの開く・閉じるボタン */}
    {hiddenCount > 0 && (
      <button type="button" className="status-more" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
        {expanded ? t('showLess') : t('showMoreCount', { count: hiddenCount })}
      </button>
    )}
    </>
  )
}
