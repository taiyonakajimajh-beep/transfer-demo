import { useState } from 'react'
import SantaConfirm from '../components/SantaConfirm.jsx'
import './PaymentPage.css'
import { UserIcon } from '../components/icons.jsx'
import { yen } from '../lib/format.js'
import PaymentDoneMark from '../components/PaymentDoneMark.jsx'

export default function PaymentPage({ request, payer, requester, paid, cancelled = false, declined = false, completed, onPay, onHome }) {
  const [failed, setFailed] = useState(false)
  const [reviewing, setReviewing] = useState(false)
  const [processing, setProcessing] = useState(false)
  // App.jsx の key={hash} により、リンクが変わるとこの画面も作り直される。
  const [linkHash] = useState(() => window.location.hash)
  const bill = paid || request
  const self = requester?.id === payer.id
  const short = bill && payer.zandaka < bill.amount
  const canPay = bill && !paid && !self

  if (completed) {
    return (
      <main className="home payment">
        <header className="heading"><h1>終了した割り勘</h1></header>
        <p className="notice" role="status">請求者が割り勘を終了しました。この請求からは支払えません。</p>
        <button type="button" onClick={onHome}>ホームに戻る</button>
      </main>
    )
  }

  if (declined) {
    return (
      <main className="home payment">
        <header className="heading"><h1>キャンセル済み</h1></header>
        <p className="notice" role="status">この一括請求はお知らせから断ったため、支払えません。</p>
        <button type="button" onClick={onHome}>ホームに戻る</button>
      </main>
    )
  }

  // 請求した人が取り消した請求（自分がまだ支払っていないもの）は、支払えないことだけを伝える
  if (cancelled && !paid) {
    return (
      <main className="home payment">
        <header className="heading"><h1>取り消された請求</h1></header>
        <p className="notice" role="status">
          この請求は、請求した人によって取り消されました。このリンクからは支払えません。
        </p>
        <button type="button" onClick={onHome}>ホームに戻る</button>
      </main>
    )
  }

  // 別の人の氏名・金額・メッセージや、本人向けの完了表示は出さない。
  if (paid && paid.ownerId !== payer.id) {
    return (
      <main className="home payment">
        <header className="heading"><h1>支払い済みの請求</h1></header>
        <p className="notice" role="status">
          この請求はすでに支払い済みです。このリンクからは支払えません。
        </p>
        <button type="button" onClick={onHome}>ホームに戻る</button>
      </main>
    )
  }

  if (processing && !paid) {
    return <main className="home payment" role="status">支払い状況を確認しています…</main>
  }

  // 5秒の猶予が終わったときだけ、請求情報を付けて支払う。
  if (reviewing && canPay && !short) {
    return (
      <SantaConfirm
        recipient={requester}
        amount={bill.amount}
        balance={payer.zandaka}
        message={bill.message}
        requestHash={linkHash}
        payerName={payer.name}
        onEdit={() => setReviewing(false)}
        onConfirm={async () => {
          setReviewing(false)
          if (window.location.hash !== linkHash) return
          setProcessing(true)
          try {
            setFailed(!(await onPay(requester.id, bill.amount, bill)))
          } finally {
            setProcessing(false)
          }
        }}
      />
    )
  }

  return (
    <main className="home payment">
      <header className="heading">
        <h1>{!bill ? '無効な請求リンク' : paid ? '支払いが完了しました' : 'お支払い'}</h1>
      </header>
      {/* 支払いが完了したら、大きなチェックマークを描く（円 → チェックの順に描かれる） */}
      {bill && paid && <PaymentDoneMark label="支払い完了" />}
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
              if (short || window.location.hash !== linkHash) return
              setFailed(false)
              setReviewing(true)
            }}>
              <p className="notice" aria-live="polite">
                {failed ? '支払いに失敗しました。画面を再読み込みしてください。'
                  : short ? '残高が不足しています。'
                  : '支払い後の残高　' + yen(payer.zandaka - bill.amount)}
              </p>
              <button className="pay" disabled={short}>支払い内容を確認する</button>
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
