import { useEffect, useState } from 'react'
import TopScreen from './pages/TopScreen.jsx'
import SendPage from './pages/SendPage.jsx'
import RequestPage from './pages/RequestPage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import PaymentPage from './pages/PaymentPage.jsx'

import IconSelectPage from './pages/IconSelectPage.jsx'
import HistoryPage from './pages/HistoryPage.jsx'
import NotificationsPage from './pages/NotificationsPage.jsx'
import { countUnread, notificationsFor, readSeenIds, saveSeenIds } from './notifications.js'
import db from './db.json'
import RequestStatusPage from './pages/RequestStatusPage.jsx'
import { historyFor, parseRequest, recordRequest, requestStatusFor, transfer } from './payment.js'

const storageKey = 'transfer-demo.accounts.v1'

// ログイン中のユーザーIDを、タブごとに保存するキー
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
  const [requestPartner, setRequestPartner] = useState(null)
  const [hash, setHash] = useState(window.location.hash)
  // ログイン中のユーザーのID（未ログインなら null）
  const [activeId, setActiveId] = useState(() => sessionStorage.getItem(sessionKey))
  // お知らせ画面を開く直前に既読だったお知らせの id（それ以外を未読として表示する）
  const [shownSeenIds, setShownSeenIds] = useState([])

  const request = accounts && parseRequest(hash, accounts.userTable)

    // 保存データを localStorage と画面の両方に反映する
  function save(next) {
    localStorage.setItem(storageKey, JSON.stringify(next))
    setAccounts(next)
  }

  useEffect(() => {                                                     
    if (!request || !activeId) return                                   
    const data = readAccounts()                                         
    if (!data || !data.userTable.some(user => user.id === activeId)) return 
    const next = recordRequest(data, request, activeId)                 
    if (next !== data) save(next)                                       
    // eslint-disable-next-line react-hooks/exhaustive-deps             
  }, [request?.requestId, activeId]) 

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
  const currentUser = userTable.find(user => user.id === activeId)

  // 未ログインのときはログイン画面（請求リンクから来た場合も、ログイン後に支払い画面へ進む）
  if (!currentUser) {
    return (
      <LoginPage
        // パスワードは保存データではなく db.json のものと照らし合わせる
        users={db.userTable}
        onLogin={(userId) => {
          sessionStorage.setItem(sessionKey, userId)
          setActiveId(userId)
          setCurrentPage('home')
        }}
      />
    )
  }

  const history = historyFor(accounts, currentUser.id)

  function handleTransfer(partnerId, amount, request) {
    try {
      const next = transfer(readAccounts(), currentUser.id, partnerId, amount, request)
      
      if (!next) return false
      save(next)
      return true
    } catch {
      return false
    }
  }
    // 請求リンクを作成したら、その請求を記録する
  function handleCreateRequest(link) {
    const created = parseRequest(new URL(link).hash, userTable)
    const data = readAccounts()
    if (!created || !data) return
    const next = recordRequest(data, created, currentUser.id)
    if (next !== data) save(next)
  }

  // ログイン中のユーザーのアイコン画像を変更して保存する（iconId が null なら文字のアイコンに戻す）
  function handleChangeIcon(iconId) {
    try {
      const saved = readAccounts()
      const next = {
        ...saved,
        userTable: saved.userTable.map(user => {
          if (user.id !== currentUser.id) return user
          const { iconImage: _, ...rest } = user
          return iconId ? { ...rest, iconImage: iconId } : rest
        }),
      }
      localStorage.setItem(storageKey, JSON.stringify(next))
      setAccounts(next)
    } catch {
      // 保存できなかった場合は何もしない
    }
  }

  if (hash.startsWith('#request')) {
    return (
      <PaymentPage
        key={hash}
        request={request}
        payer={currentUser}
        requester={userTable.find(user => user.id === request?.requesterId)}
        paid={request && accounts.history.find(item => item.requestId === request.requestId && item.ownerId === currentUser.id)}
        onPay={handleTransfer}
        onHome={() => {
          window.location.hash = ''
          setCurrentPage('home')
        }}
      />
    )
  }

  // 送金画面・請求画面へ移る（請求は相手を指定できる。指定なしなら null）
  const goToSend = () => setCurrentPage('send')
  const goToRequest = (partner = null) => {
    setRequestPartner(partner)
    setCurrentPage('request')
  }

  // お知らせ（請求が届いたときなど）と未読の数
  const notifications = notificationsFor(accounts, currentUser.id)
  const unreadCount = countUnread(notifications, readSeenIds(currentUser.id))

  if (currentPage === 'notifications') {
    return (
      <NotificationsPage
        notifications={notifications}
        seenIds={shownSeenIds}
        onBack={() => setCurrentPage('home')}
      />
    )
  }

  if (currentPage === 'history') {
    return (
      <HistoryPage
        user={currentUser}
        users={userTable}
        history={history}
        onGoToSend={goToSend}
        onGoToRequest={goToRequest}
        onBack={() => setCurrentPage('home')}
      />
    )
  }

  if (currentPage === 'icon') {
    return (
      <IconSelectPage
        user={currentUser}
        onSelect={handleChangeIcon}
        onBack={() => setCurrentPage('home')}
      />
    )
  }

  if (currentPage === 'request') {
    return (
      <RequestPage
        requesterId={currentUser.id}
        partner={requestPartner}
        onCreateRequest={handleCreateRequest}
        onBack={() => setCurrentPage('home')}
      />
    )
  }

  if (currentPage === 'requestStatus') {
    return (
      <RequestStatusPage
        requests={requestStatusFor(accounts, currentUser.id)}
        users={userTable}
        onBack={() => setCurrentPage('home')}
      />
    )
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

      onGoToSend={goToSend}
      onGoToRequest={goToRequest}
      onGoToRequestStatus={() => setCurrentPage('requestStatus')}

      onGoToIcon={() => setCurrentPage('icon')}
      onGoToHistory={() => setCurrentPage('history')}
      unreadCount={unreadCount}
      onGoToNotifications={() => {
        // 開く前の既読の一覧を覚えてから、今あるお知らせをすべて既読にする（未読の数は0になる）
        setShownSeenIds(readSeenIds(currentUser.id))
        saveSeenIds(currentUser.id, notifications)
        setCurrentPage('notifications')
      }}
      onLogout={() => {
        // ログアウトしてログイン画面に戻る（送金画面の #send/○ も消す）
        window.location.hash = ''
        sessionStorage.removeItem(sessionKey)
        setActiveId(null)
        setCurrentPage('home')
      }}
    />
  )
}
