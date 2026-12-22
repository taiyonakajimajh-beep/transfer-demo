import { useState } from 'react'
import './PaymentPage.css'
import { UserIcon } from '../icons.jsx'

const yen = amount => amount.toLocaleString('ja-JP') + '円'

export default function PaymentPage({ request, payer, requester, paid, onPay, onHome }) {
  const [failed, setFailed] = useState(false)
  const bill = paid || request
  const self = requester?.id === payer.id
  const short = bill && payer.zandaka < bill.amount
  const canPay = bill && !paid && !self

  return (
    <main className="home payment">
      <header className="heading">
        <h1>{!bill ? '無効な請求リンク' : paid ? '支払いが完了しました' : 'お支払い'}</h1>
      </header>
      {!bill ? (
        <p className="notice" role="alert">請求内容を確認できません。リンクを確認してください。</p>
      ) : (
        <>
          <div className="profile">
            <span className="avatar" aria-hidden="true"><UserIcon user={payer} /></span>
            <div><h2>{payer.name}</h2><p>口座残高　{yen(payer.zandaka)}</p></div>
          </div>
          <section className="balance">
            <h2>{requester.name}さんへの{paid ? '支払い額' : 'お支払い'}</h2>
            <p className="amount">{yen(bill.amount)}</p>
            {bill.message && <p className="payment-message">{bill.message}</p>}
          </section>
          {canPay ? (
            <form onSubmit={event => {
              event.preventDefault()
              if (!short) setFailed(!onPay(requester.id, bill.amount, bill))
            }}>
              <p className="notice" aria-live="polite">
                {failed ? '支払いに失敗しました。画面を再読み込みしてください。'
                  : short ? '残高が不足しています。'
                  : '支払い後の残高　' + yen(payer.zandaka - bill.amount)}
              </p>
              <button className="pay" disabled={short}>{yen(bill.amount)}を支払う</button>
            </form>
          ) : (
            <p className="notice" role="status">
              {paid ? 'この請求は支払い済みです。' : '自分の請求には支払えません。'}
            </p>
          )}
        </>
      )}
      <button type="button" onClick={onHome}>{canPay ? 'キャンセル' : 'ホームに戻る'}</button>
    </main>
  )
}
