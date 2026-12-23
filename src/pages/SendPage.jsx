import { useEffect, useState } from 'react'
import TransferPage from './TransferPage.jsx'
import AddRecipientPage from './AddRecipientPage.jsx'
import './SendPage.css'
import { UserIcon } from '../components/icons.jsx'
import { formatAmount } from '../lib/format.js'
import { useI18n } from '../i18n/useI18n.js'

export default function SendPage({ currentUser, users, onAddRecipient, transactions, onTransfer, onBack }) {
  const { t } = useI18n()
  const [hash, setHash] = useState(window.location.hash)

  useEffect(() => {
    const updateHash = () => setHash(window.location.hash)
    window.addEventListener('hashchange', updateHash)
    return () => window.removeEventListener('hashchange', updateHash)
  }, [])

  if (hash === '#add-recipient') {
    return <AddRecipientPage users={users} owner={currentUser} onAdd={onAddRecipient} />
  }

  // 取引履歴からの送金や一度限りの送金では未登録の相手も選べる。
  const others = users.filter(person => person.id !== currentUser.id)
  const selected = others.find(person => hash === '#send/' + person.id)
  if (selected) {
    return (
      <TransferPage
        recipient={selected}
        balance={currentUser.zandaka}
        onTransfer={onTransfer}
        onBack={() => { window.location.hash = '' }}
        onGoHome={() => {
          window.location.hash = ''
          onBack()
      }}
      />
    )
  }

  const recipients = others.filter(person => currentUser.recipientIds.includes(person.id))
  const latest = new Map()
  for (const transaction of transactions) {
    const previous = latest.get(transaction.partnerId)
    if (!previous || Date.parse(transaction.date) > Date.parse(previous.date)) {
      latest.set(transaction.partnerId, transaction)
    }
  }

  return (
    <main className="home send">
      <header className="heading">
        <button className="send-back" onClick={() => { window.location.hash = ''; onBack() }}>← {t('home')}</button>
      </header>
      <h1>{t('chooseRecipient')}</h1>
      <a className="recipient-add" href="#add-recipient">{t('addRecipient')}</a>
      {!recipients.length && <p className="notice">{t('noRecipients')}</p>}
      <ul className="recipients">
        {recipients.map(person => {
          const entry = latest.get(person.id)
          return (
            <li key={person.id}>
              <a href={'#send/' + person.id}>
                <span className="avatar" aria-hidden="true"><UserIcon user={person} /></span>
                <span>
                  {person.name}
                  {entry && (
                    <small>
                      {t(entry.type === 'sent' ? 'lastSent' : 'lastReceived', { amount: formatAmount(entry.amount) })}
                    </small>
                  )}
                </span>
              </a>
            </li>
          )
        })}
      </ul>
    </main>
  )
}
