import { useEffect, useState } from 'react'
import TransferPage from './TransferPage.jsx'
import AddRecipientPage from './AddRecipientPage.jsx'
import './SendPage.css'
import { UserIcon } from '../components/icons.jsx'
import { yen } from '../lib/format.js'

export default function SendPage({ currentUser, users, onAddRecipient, transactions, onTransfer, onBack }) {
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
        <button className="send-back" onClick={() => { window.location.hash = ''; onBack() }}>← 口座ホーム</button>
      </header>
      <h1>送金相手を選択</h1>
      <a className="recipient-add" href="#add-recipient">＋ 新しい送金相手を追加</a>
      {!recipients.length && <p className="notice">登録済みの送金相手はいません。</p>}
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
                      {yen(entry.amount)}を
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
