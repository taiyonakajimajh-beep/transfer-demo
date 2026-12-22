import { useEffect, useState } from 'react'
import TransferPage from './TransferPage.jsx'
import './SendPage.css'
import { UserIcon } from '../icons.jsx'

export default function SendPage({ currentUser, recipients, transactions, onTransfer, onBack }) {
  const [hash, setHash] = useState(window.location.hash)

  useEffect(() => {
    const updateHash = () => setHash(window.location.hash)
    window.addEventListener('hashchange', updateHash)
    return () => window.removeEventListener('hashchange', updateHash)
  }, [])

  const selected = recipients.find(person => hash === '#send/' + person.id)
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
        <button className="send-back" onClick={() => { window.location.hash = ''; onBack() }}>← 口座ホーム</button>
      </header>
      <h1>送金相手を選択</h1>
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
                      {entry.amount.toLocaleString('ja-JP')}円を
                      {entry.type === 'sent' ? '送金しました。' : '受け取りました。'}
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