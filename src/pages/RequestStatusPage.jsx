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

export default function RequestStatusPage({ requests, users, onBack }) {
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

  return (
    <main className="home request-status">
      <header className="heading">
        <button type="button" className="request-back" onClick={onBack}>
          ← トップ画面に戻る
        </button>
      </header>

      <h1 className="request-title">請求状況の確認</h1>

      {requests.length === 0 ? (
        <p className="status-empty">まだ請求リンクを作成していません。</p>
      ) : (
        <ul className="status-list">
          {requests.map(item => {
            const paidIds = item.payments.map(payment => payment.ownerId)
            const total = item.payments.reduce((sum, payment) => sum + payment.amount, 0)
            return (
              <li key={item.requestId} className="status-card">
                {/* ① 請求リンクの情報 */}
                <div className="status-summary">
                  <p className="status-amount">{yen(item.amount)}</p>
                  <p className="status-date">{formatDate(item.createdAt)}</p>
                </div>
                {item.message && <p className="status-message">{item.message}</p>}

                {/* ② 支払済みアカウント */}
                <h2>
                  支払済み {paidIds.length}人
                  {paidIds.length > 0 && <span>（合計 {yen(total)}）</span>}
                </h2>
                {paidIds.length === 0
                  ? <p className="status-none">まだ支払いはありません。</p>
                  : <PersonList ids={paidIds} />}

                {/* リンクを開いたが、まだ払っていない人 */}
                {item.unpaidIds.length > 0 && (
                  <>
                    <h2>未払い {item.unpaidIds.length}人</h2>
                    <PersonList ids={item.unpaidIds} />
                  </>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </main>
  )
}