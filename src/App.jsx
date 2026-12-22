import { useEffect, useState } from 'react'
import TopScreen from './pages/TopScreen.jsx'
import SendPage from './pages/SendPage.jsx'
import RequestPage from './pages/RequestPage.jsx'
import PaymentPage from './pages/PaymentPage.jsx'
import { parseRequest, transfer } from './payment.js'
import db from './db.json'

const storageKey = 'transfer-demo.accounts.v1'

function readAccounts() {
  try {
    const saved = localStorage.getItem(storageKey)
    return saved ? JSON.parse(saved) : db
  } catch {
    return null
  }
}

export default function App() {
  const [accounts, setAccounts] = useState(readAccounts)
  const [currentPage, setCurrentPage] = useState('home')
  const [hash, setHash] = useState(window.location.hash)

  useEffect(() => {
    const navigate = () => setHash(window.location.hash)
    const refresh = () => setAccounts(readAccounts())
    window.addEventListener('hashchange', navigate)
    window.addEventListener('storage', refresh)
    return () => {
      window.removeEventListener('hashchange', navigate)
      window.removeEventListener('storage', refresh)
    }
  }, [])

  if (!accounts) {
    return <main className="home" role="alert">保存したデモ口座を読み込めません。ブラウザの保存設定を確認してください。</main>
  }
  const { userTable, history } = accounts
  const currentUser = userTable[0]

  function handleTransfer(partnerId, amount, request) {
    try {
      const next = transfer(readAccounts(), partnerId, amount, request)
      if (!next) return false
      localStorage.setItem(storageKey, JSON.stringify(next))
      setAccounts(next)
      return true
    } catch {
      return false
    }
  }

  if (hash.startsWith('#request')) {
    return (
      <PaymentPage
        key={hash}
        request={parseRequest(hash, currentUser.id)}
        users={userTable}
        history={history}
        onPay={handleTransfer}
        onHome={() => {
          window.location.hash = ''
          setCurrentPage('home')
        }}
      />
    )
  }

  if (currentPage === 'request') {
    return <RequestPage requesterId={currentUser.id} onBack={() => setCurrentPage('home')} />
  }

  if (currentPage === 'send') {
    const recipients = userTable.filter(user => user.id !== currentUser.id)
    return (
      <SendPage
        currentUser={currentUser}
        recipients={recipients}
        transactions={history}
        onTransfer={handleTransfer}
        onBack={() => setCurrentPage('home')}
      />
    )
  }

  return (
    <TopScreen
      user={currentUser}
      onGoToSend={() => setCurrentPage('send')}
      onGoToRequest={() => setCurrentPage('request')}
    />
  )
}
