import { useState } from 'react'
import TopScreen from './pages/TopScreen.jsx'
import SendPage from './pages/SendPage.jsx'
import db from './db.json'

export default function App() {
  // 最初は一覧の先頭を自分の口座として使います。
  const currentUser = db.userTable[0]
  const [currentPage, setCurrentPage] = useState('home')

  if (currentPage === 'send') {
    return <SendPage onBack={() => setCurrentPage('home')} />
  }

  return (
    <TopScreen
      user={currentUser}
      onGoToSend={() => setCurrentPage('send')}
    />
  )
}