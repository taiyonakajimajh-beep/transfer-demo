import { useEffect, useState } from 'react'
import HistoryList, { sortByNewest } from '../components/HistoryList.jsx'
import './HistoryPage.css'
import { yen } from '../lib/format.js'

// 絞り込みの選択肢（id は取引の type と同じ。'all' だけは全件）
const FILTERS = [
  { id: 'all', label: 'すべて' },
  { id: 'sent', label: '送金' },
  { id: 'received', label: '受取' },
]

// 「2026年12月」の形にする（月ごとの見出し用）
const formatMonth = (date) =>
  new Date(date).toLocaleDateString('ja-JP', { year: 'numeric', month: 'long' })

export default function HistoryPage({ user, users, history, onGoToSend, onGoToRequest, onBack }) {
  // 選んでいる絞り込み（最初は「すべて」）
  const [filter, setFilter] = useState('all')

  // 開いたときは、一番上から表示する（前の画面のスクロール位置を引き継がない）
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  const sorted = sortByNewest(history)
    .filter(item => filter === 'all' || item.type === filter)
  const total = sorted.reduce((sum, item) => sum + item.amount, 0)
  // 「送金」のうち、請求されて支払ったもの
  const requestPayments = sorted.filter(item => item.type === 'sent' && item.requestId)
  const requestTotal = requestPayments.reduce((sum, item) => sum + item.amount, 0)
  const filterLabel = FILTERS.find(item => item.id === filter).label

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

      {/* 「すべて」「送金」「受取」の切り替え */}
      <div className="history-filter" role="group" aria-label="取引の種類で絞り込む">
        {FILTERS.map(item => (
          <button
            key={item.id}
            type="button"
            aria-pressed={filter === item.id}
            onClick={() => setFilter(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>

      <p className="history-count" aria-live="polite">
        {filter === 'all'
          ? `全${sorted.length}件`
          : `${filterLabel} ${sorted.length}件　合計 ${yen(total)}`}
        {/* 「送金」を選んだときだけ、請求の支払いの内訳を出す（0件なら出さない） */}
        {filter === 'sent' && requestPayments.length > 0 && (
          <>
            <br />
            うち請求の支払い {requestPayments.length}件　{yen(requestTotal)}
          </>
        )}
      </p>

      {sorted.length === 0 ? (
        <p className="history-empty">
          {filter === 'all' ? '取引履歴はまだありません。' : `${filterLabel}の履歴はまだありません。`}
        </p>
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
