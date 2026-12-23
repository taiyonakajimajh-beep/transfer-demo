import { useState } from 'react'
import SantaConfirm from '../components/SantaConfirm.jsx'
import './PaymentPage.css'
import { UserIcon } from '../components/icons.jsx'
import { formatAmount } from '../lib/format.js'
import { useI18n } from '../i18n/useI18n.js'
import PaymentDoneMark from '../components/PaymentDoneMark.jsx'

export default function PaymentPage({ request, payer, requester, paid, cancelled = false, declined = false, completed, onPay, onHome }) {
  const { t, money } = useI18n()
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
        <header className="heading"><h1>{t('splitEndedTitle')}</h1></header>
        <p className="notice" role="status">{t('splitEndedNote')}</p>
        <button type="button" onClick={onHome}>{t('returnHome')}</button>
      </main>
    )
  }

  if (declined) {
    return (
      <main className="home payment">
        <header className="heading"><h1>{t('declinedTitle')}</h1></header>
        <p className="notice" role="status">{t('declinedNote')}</p>
        <button type="button" onClick={onHome}>{t('returnHome')}</button>
      </main>
    )
  }

  // 請求した人が取り消した請求（自分がまだ支払っていないもの）は、支払えないことだけを伝える
  if (cancelled && !paid) {
    return (
      <main className="home payment">
        <header className="heading"><h1>{t('withdrawnTitle')}</h1></header>
        <p className="notice" role="status">
          {t('withdrawnNote')}
        </p>
        <button type="button" onClick={onHome}>{t('returnHome')}</button>
      </main>
    )
  }

  // 別の人の氏名・金額・メッセージや、本人向けの完了表示は出さない。
  if (paid && paid.ownerId !== payer.id) {
    return (
      <main className="home payment">
        <header className="heading"><h1>{t('paidByOtherTitle')}</h1></header>
        <p className="notice" role="status">
          {t('paidByOtherNote')}
        </p>
        <button type="button" onClick={onHome}>{t('returnHome')}</button>
      </main>
    )
  }

  if (processing && !paid) {
    return <main className="home payment" role="status">{t('payChecking')}</main>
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
        <h1>{t(!bill ? 'payInvalid' : paid ? 'payDone' : 'payTitle')}</h1>
      </header>
      {/* 支払いが完了したら、大きなチェックマークを描く（円 → チェックの順に描かれる） */}
      {bill && paid && <PaymentDoneMark label={t('payDoneMark')} />}
      {!bill ? (
        <p className="notice" role="alert">{t('payInvalidNote')}</p>
      ) : (
        <>
          <div className="profile">
            <span className="avatar" aria-hidden="true"><UserIcon user={payer} /></span>
            <div><h2>{payer.name}</h2><p>{t('accountBalance')}{'　'}{money(payer.zandaka)}</p></div>
          </div>
          <section className="balance">
            <h2>{t(paid ? 'paidTo' : 'paymentTo', { name: requester.name })}</h2>
            <p className="amount">{money(bill.amount)}</p>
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
                {failed ? t('payFailed')
                  : short ? t('insufficient')
                  : t('payAfterBalance', { amount: formatAmount(payer.zandaka - bill.amount) })}
              </p>
              <button className="pay" disabled={short}>{t('reviewPayment')}</button>
            </form>
          ) : (
            <p className="notice" role="status">
              {t(paid ? 'alreadyPaid' : 'ownRequest')}
            </p>
          )}
        </>
      )}
      <button type="button" onClick={onHome}>{t(canPay ? 'cancel' : 'returnHome')}</button>
    </main>
  )
}
