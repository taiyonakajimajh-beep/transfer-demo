import './RequestStatusPage.css'
import { UserIcon } from '../icons.jsx'

const yen = amount => amount.toLocaleString('ja-JP') + '円'

// 日時を「12/22 13:40」の形にする
const formatDate = date =>
  new Date(date).toLocaleString('ja-JP', {
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })

// 自分が出した請求の一覧（お知らせ画面の中で使う）
// 請求ごとに、支払った人と、まだ払っていない人を表示する
export default function RequestStatusList({ requests, users }) {
  // ユーザーIDから名前・アイコンを探す
  const findUser = id => users.find(user => user.id === id)

  // アイコン＋名前を並べる（支払済み・未払いで共通）
  const PersonList = ({ ids }) => (
    <ul className="status-people">
      {ids.map(id => {
        const person = findUser(id)
        return (
          <li key={id}>
            <span className="avatar" aria-hidden="true"><UserIcon user={person} /></span>
            <span>{person?.name ?? '不明なユーザー'}</span>
          </li>
        )
      })}
    </ul>
  )

  if (requests.length === 0) {
    return <p className="status-empty">まだ請求を送っていません。</p>
  }

  return (
    <ul className="status-list">
      {requests.map(item => {
        const paidIds = item.payments.map(payment => payment.ownerId)
        const total = item.payments.reduce((sum, payment) => sum + payment.amount, 0)
        return (
          <li key={item.requestId} className="status-card">
            {/* ① 請求の情報 */}
            <div className="status-summary">
              <p className="status-amount">{yen(item.amount)}</p>
              <p className="status-date">{formatDate(item.createdAt)}</p>
            </div>
            {item.message && <p className="status-message">{item.message}</p>}

            {/* ② 支払済みアカウント */}
            <h3>
              支払済み {paidIds.length}人
              {paidIds.length > 0 && <span>（合計 {yen(total)}）</span>}
            </h3>
            {paidIds.length === 0
              ? <p className="status-none">まだ支払いはありません。</p>
              : <PersonList ids={paidIds} />}

            {/* 請求が届いているが、まだ払っていない人 */}
            {item.unpaidIds.length > 0 && (
              <>
                <h3>未払い {item.unpaidIds.length}人</h3>
                <PersonList ids={item.unpaidIds} />
              </>
            )}
          </li>
        )
      })}
    </ul>
  )
}