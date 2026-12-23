import { useState } from 'react'
import './RequestStatusPage.css'
import CollectionActions from './CollectionActions.jsx'
import { UserIcon } from '../icons.jsx'
import { requestStatus } from '../requestStatus.js'
import { requestHash } from '../createRequestLink.js'

const yen = amount => amount.toLocaleString('ja-JP') + '円'

// 日時を「12/22 13:40」の形にする
const formatDate = date =>
  new Date(date).toLocaleString('ja-JP', {
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })

// 最初に表示する件数。これより多いときは「もっと見る」で開く
const FIRST_COUNT = 3

// リンクで送る請求か（宛先 toId がなく、割り勘・一括請求でもないもの）
const isLinkRequest = item => !item.toId && !item.group

// 自分が出した請求の一覧（お知らせ画面の中で使う）
// 請求ごとに、支払った人と、まだ払っていない人を表示する
// onHide(requestId)   … 支払い済みの請求を一覧から削除する（渡されたときだけボタンを出す）
// onCancel(requestId) … まだ支払われていない請求を取り消す（渡されたときだけボタンを出す）
export default function RequestStatusList({ requests, users, onCollection, onHide, onCancel }) {
  // 「もっと見る」で全部を開いているか
  const [expanded, setExpanded] = useState(false)
  // 確認を出している請求と、その操作（'hide' = 一覧から削除、'cancel' = 取り消す）
  const [confirming, setConfirming] = useState(null)
  // 「リンクをもう一度コピー」でコピーできた請求の ID
  const [copiedId, setCopiedId] = useState(null)

  // 記録した請求から、元と同じ請求リンクを作り直してコピーする
  const copyLink = async (item) => {
    const link = window.location.origin + window.location.pathname + requestHash(item)
    try {
      await navigator.clipboard.writeText(link)
      setCopiedId(item.requestId)
    } catch {
      // クリップボードが使えないときは、リンクをそのまま見せてコピーしてもらう
      window.prompt('このリンクをコピーしてください', link)
    }
  }

  // ユーザーIDから名前・アイコンを探す
  const findUser = id => users.find(user => user.id === id)

  // アイコン＋名前を並べる（支払済み・未払いで共通）
  const marks = { paid: '✓', unpaid: '!', cancelled: '−', manual: '−' }
  const PersonList = ({ ids, kind }) => (
    <ul className={'status-people ' + kind}>
      {ids.map(id => {
        const person = findUser(id)
        return (
          <li key={id}>
            <span className="status-person-icon">
              <span className="avatar" aria-hidden="true"><UserIcon user={person} /></span>
              <span className="status-mark" aria-hidden="true">{marks[kind]}</span>
            </span>
            <span>{person?.name ?? '不明なユーザー'}</span>
          </li>
        )
      })}
    </ul>
  )

  if (requests.length === 0) {
    return <p className="status-empty">まだ請求を送っていません。</p>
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
                {item.group && (item.group.mode === 'split' ? '割り勘 ' : '一括請求 ')}
                {yen(item.amount * (item.group ? targetCount : 1))}
              </p>
              <span className={'status-badge ' + status.key}>{status.label}</span>
            </div>
            <p className="status-date">{formatDate(item.createdAt)}</p>
            {item.message && <p className="status-message">{item.message}</p>}

            {item.group && (
              <div className="group-progress">
                <p>1人 {yen(item.amount)} × {targetCount}人</p>
                {cancelled.length > 0 && (
                  <p>当初 {yen(item.group.total)} ／ キャンセル分 {yen(item.amount * cancelled.length)}</p>
                )}
                {item.group.mode === 'split' && (
                  <p>合計金額 {yen(item.group.total)} ／ 自分の負担 {yen(item.group.mine)}{item.group.includeSelf === false && '（自分は割り勘に含めない）'}</p>
                )}
                {manual.length
                  ? <p>回収済み {yen(total)} ／ 未回収 {yen(item.amount * manual.length)}</p>
                  : <p>回収済み {yen(total)} ／ 残り {yen(item.amount * item.unpaidIds.length)}</p>}
                {targetCount > 0 && !manual.length && (
                  <progress aria-label="回収済みの人数" max={targetCount} value={paidIds.length} />
                )}
              </div>
            )}

            {cancelled.length > 0 && (
              <>
                <h3 className="status-heading cancelled">キャンセル済み {cancelled.length}人</h3>
                <PersonList ids={cancelled} kind="cancelled" />
              </>
            )}

            {manual.length > 0 && (
              <>
                <h3 className="status-heading manual">未回収で終了 {manual.length}人</h3>
                <PersonList ids={manual} kind="manual" />
                <p className="status-date">{formatDate(item.endedAt)} に割り勘を終了しました</p>
              </>
            )}

            {/* ② 支払済みアカウント */}
            {/* 支払った人がいるときだけ緑にする（0人のときはふつうの見出しの色） */}
            <h3 className={'status-heading' + (paidIds.length > 0 ? ' paid' : '')}>
              支払済み {paidIds.length}人
              {paidIds.length > 0 && <span>（合計 {yen(total)}）</span>}
            </h3>
            {paidIds.length === 0
              ? targetCount > 0 && !manual.length && <p className="status-none">まだ支払いはありません。</p>
              : <PersonList ids={paidIds} kind="paid" />}

            {/* 請求が届いているが、まだ払っていない人 */}
            {item.unpaidIds.length > 0 && (
              <>
                <h3 className="status-heading unpaid">未払い {item.unpaidIds.length}人</h3>
                <PersonList ids={item.unpaidIds} kind="unpaid" />
              </>
            )}
            {item.group && (
              <CollectionActions item={item} users={users} onCollection={onCollection} />
            )}

            {/* ③ カードの下の操作
                  支払い済み … 一覧から削除
                  それ以外   … リンクをもう一度コピー ／ 取り消す */}
            {confirming?.id === item.requestId ? (
              <div className="status-hide-confirm" role="group" aria-label={confirming.kind === 'cancel' ? '取り消しの確認' : '一覧から削除の確認'}>
                <p>
                  {confirming.kind !== 'cancel'
                    ? 'この請求を一覧から削除しますか？'
                    // リンクで送った請求と、アプリの中で送った請求で説明を変える
                    : isLinkRequest(item)
                      ? 'この請求を取り消しますか？取り消すと、リンクからは支払えなくなります。'
                      : 'この請求を取り消しますか？取り消すと、相手はこの請求に支払えなくなります。'}
                </p>
                <div>
                  <button type="button" className="status-hide-cancel" onClick={() => setConfirming(null)}>
                    やめる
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
                    {confirming.kind === 'cancel' ? '取り消す' : '削除する'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="status-actions">
                {status.key === 'paid' ? (
                  onHide && (
                    <button type="button" className="status-hide" onClick={() => setConfirming({ id: item.requestId, kind: 'hide' })}>
                      一覧から削除
                    </button>
                  )
                ) : (
                  <>
                    {/* リンクで送る請求（「請求リンクを作成する」で作ったもの）だけ、リンクをコピーし直せる。
                        アプリの中で送った請求（相手を指定・割り勘・一括請求）はリンクを使わないので出さない */}
                    {isLinkRequest(item) && (
                      <>
                        {copiedId === item.requestId && <span className="status-copied" role="status">コピーしました</span>}
                        <button type="button" className="status-hide" onClick={() => copyLink(item)}>
                          リンクをもう一度コピー
                        </button>
                      </>
                    )}
                    {onCancel && (
                      <button type="button" className="status-hide" onClick={() => setConfirming({ id: item.requestId, kind: 'cancel' })}>
                        取り消す
                      </button>
                    )}
                  </>
                )}
              </div>
            )}
          </li>
        )
      })}
    </ul>

    {/* 件数が多いときの開く・閉じるボタン */}
    {hiddenCount > 0 && (
      <button type="button" className="status-more" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
        {expanded ? '閉じる ↑' : `もっと見る（あと${hiddenCount}件） ↓`}
      </button>
    )}
    </>
  )
}
