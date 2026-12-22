import HistoryList, { sortByNewest } from '../HistoryList.jsx'
import './HistoryPage.css'

// 「2026年12月」の形にする（月ごとの見出し用）
const formatMonth = (date) =>
  new Date(date).toLocaleDateString('ja-JP', { year: 'numeric', month: 'long' })

export default function HistoryPage({ user, users, history, onGoToSend, onGoToRequest, onBack }) {
  const sorted = sortByNewest(history)

  // 新しい順のまま、月ごとにまとめる
  const groups = []
  for (const item of sorted) {
    const month = formatMonth(item.date)
    const last = groups[groups.length - 1]
    if (last && last.month === month) last.items.push(item)
    else groups.push({ month, items: [item] })
  }

  return (
    <main className="home history-page">
      <header className="heading">
        <button type="button" className="history-back" onClick={onBack}>
          ← 口座ホーム
        </button>
      </header>

      <h1 className="history-page-title">取引履歴</h1>
      <p className="history-count">全{sorted.length}件</p>

      {sorted.length === 0 ? (
        <p className="history-empty">取引履歴はまだありません。</p>
      ) : (
        groups.map(group => (
          <section key={group.month} className="history" aria-label={group.month}>
            <h2>{group.month}</h2>
            <HistoryList
              items={group.items}
              users={users}
              user={user}
              onGoToSend={onGoToSend}
              onGoToRequest={onGoToRequest}
            />
          </section>
        ))
      )}
    </main>
  )
}
