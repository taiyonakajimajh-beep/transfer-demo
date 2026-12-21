import TopScreen from './pages/TopScreen.jsx'
import db from './db.json'

export default function App() {
  // 最初は一覧の先頭を自分の口座として使います。
  const currentUser = db.userTable[0]
  return <TopScreen user={currentUser} />
}
