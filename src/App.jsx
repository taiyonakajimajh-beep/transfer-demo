import { useState } from 'react'
import TopScreen from './pages/TopScreen.jsx'
import SendPage from './pages/SendPage.jsx'
import RequestPage from './pages/RequestPage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import db from './db.json'

// db.json と同じ「+09:00」形式の現在時刻文字列を作る
function getJstIsoString() {
  const jst = new Date(Date.now() + 9 * 60 * 60 * 1000)
  return jst.toISOString().replace(/\.\d{3}Z$/, '+09:00')
}

export default function App() {
  // db.json は初期値として使い、変化する残高・履歴は state で管理します。
  const [userTable, setUserTable] = useState(db.userTable)
  const [history, setHistory] = useState(db.history)
  const [currentPage, setCurrentPage] = useState('home')
  // ログイン中のユーザーのID（未ログインなら null）
  const [loginUserId, setLoginUserId] = useState(null)

  // ログインしたユーザーを自分の口座として使います。
  const currentUser = userTable.find(user => user.id === loginUserId)

  // 送金処理（成功したら true、入力不正・残高不足なら false を返す）
  const handleTransfer = (partnerId, amount) => {
    const numAmount = Number(amount)
    if (!Number.isInteger(numAmount) || numAmount <= 0) return false
    if (!currentUser || !partnerId || partnerId === currentUser.id) return false
    if (!userTable.some(user => user.id === partnerId)) return false
    if (currentUser.zandaka < numAmount) return false

    setUserTable(prev =>
      prev.map(user => {
        if (user.id === currentUser.id) {
          return { ...user, zandaka: user.zandaka - numAmount }
        }
        if (user.id === partnerId) {
          return { ...user, zandaka: user.zandaka + numAmount }
        }
        return user
      })
    )

    setHistory(prev => {
      const nextId = Math.max(0, ...prev.map(item => item.id)) + 1
      const newRecord = {
        id: nextId,
        date: getJstIsoString(),
        type: 'sent',
        amount: numAmount,
        partnerId,
      }
      return [newRecord, ...prev]
    })

    return true
  }

  // 未ログインのときはログイン画面
  if (!currentUser) {
    return (
      <LoginPage
        users={userTable}
        onLogin={(userId) => {
          setLoginUserId(userId)
          setCurrentPage('home')
        }}
      />
    )
  }

  // 請求リンク作成画面
  if (currentPage === 'request') {
    return (
      <RequestPage
        requesterId={currentUser.id}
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
      onGoToSend={() => setCurrentPage('send')}
      onGoToRequest={() => setCurrentPage('request')}
      onLogout={() => {
        // ログアウトしてログイン画面に戻る（送金画面の #send/○ も消す）
        window.location.hash = ''
        setLoginUserId(null)
        setCurrentPage('home')
      }}
    />
  )
}