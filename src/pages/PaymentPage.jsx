import { useState } from 'react'
import './PaymentPage.css'

const yen = amount => amount.toLocaleString('ja-JP') + '円'

export default function PaymentPage({ request, users, history, onPay, onHome }) {
  const [payerId, setPayerId] = useState('')
  const [failed, setFailed] = useState(false)
  const [owner, ...payers] = users
  const paid = request && history.find(item => item.requestId === request.requestId)
  const payer = payers.find(user => user.id === (paid ? paid.partnerId : payerId))
  const bill = paid || request
  const short = payer && payer.zandaka < bill.amount

  return (
    <main className="home payment">
      <header className="heading">
        <h1>{!bill ? '無効な請求リンク' : paid ? '支払いが完了しました' : 'お支払い'}</h1>
        <span className="demo">デモ</span>
      </header>
      {!bill ? (
        <p className="notice" role="alert">請求内容を確認できません。リンクを確認してください。</p>
      ) : (
        <>
          <div className="profile">
            <span className="avatar" aria-hidden="true">{owner.icon}</span>
            <div><p>支払い先</p><h2>{owner.name}さん</h2></div>
          </div>
          <section className="balance">
            <h2>{paid ? '支払い済み' : '請求金額'}</h2>
            <p className="amount">{yen(bill.amount)}</p>
            {bill.message && <p className="payment-message">{bill.message}</p>}
          </section>
          {paid ? (
            <p className="notice" role="status">{payer.name}さんの口座から支払いました。</p>
          ) : (
            <form onSubmit={event => {
              event.preventDefault()
              if (payer && !short) setFailed(!onPay(payer.id, bill.amount, bill))
            }}>
              <label htmlFor="payer">支払う人（デモ用口座）</label>
              <select id="payer" required value={payerId} onChange={event => {
                setPayerId(event.target.value)
                setFailed(false)
              }}>
                <option value="">口座を選択してください</option>
                {payers.map(user => (
                  <option key={user.id} value={user.id}>{user.name}　残高 {yen(user.zandaka)}</option>
                ))}
              </select>
              <p className="notice" aria-live="polite">
                {failed ? '支払いに失敗しました。画面を再読み込みしてください。'
                  : short ? '残高が不足しています。別の口座を選択してください。'
                  : payer && '支払い後の残高　' + yen(payer.zandaka - bill.amount)}
              </p>
              <button className="pay" disabled={!payer || short}>{yen(bill.amount)}を支払う</button>
            </form>
          )}
        </>
      )}
      <button type="button" onClick={onHome}>ホームに戻る</button>
    </main>
  )
}
