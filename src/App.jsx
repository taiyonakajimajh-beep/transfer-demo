import { useEffect, useState } from 'react'
import TopScreen from './pages/TopScreen.jsx'
import SendPage from './pages/SendPage.jsx'
import RequestPage from './pages/RequestPage.jsx'
import PaymentPage from './pages/PaymentPage.jsx'
import { historyFor, parseRequest, transfer } from './payment.js'
import db from './db.json'

const storageKey = 'transfer-demo.accounts.v1'

// ログイン実装までは、請求リンクを開いたタブで桜井花として操作する。
const demoPayerId = '2'
const sessionKey = 'transfer-demo.activeUser'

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

  const request = accounts && parseRequest(hash, accounts.userTable)
  const [activeId, setActiveId] = useState(() => accounts && sessionStorage.getItem(sessionKey))

  useEffect(() => {
    if (!request) return
    sessionStorage.setItem(sessionKey, demoPayerId)
    setActiveId(demoPayerId)
    setCurrentPage('home')
  }, [request?.requestId])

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
  const { userTable } = accounts
  const currentId = request ? demoPayerId : activeId
  const currentUser = userTable.find(user => user.id === currentId) ?? userTable[0]
  const history = historyFor(accounts, currentUser.id)

  function handleTransfer(partnerId, amount, request) {
    try {
      const next = transfer(readAccounts(), currentUser.id, partnerId, amount, request)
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
        request={request}
        payer={currentUser}
        requester={userTable.find(user => user.id === request?.requesterId)}
        paid={request && accounts.history.find(item => item.requestId === request.requestId)}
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
      users={userTable}
      history={history}
      onGoToSend={() => setCurrentPage('send')}
      onGoToRequest={() => setCurrentPage('request')}
    />
  )
}
