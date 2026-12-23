import { useEffect, useState } from 'react'
import HistoryList, { sortByNewest } from '../components/HistoryList.jsx'
import './HistoryPage.css'
import { formatAmount } from '../lib/format.js'
import { useI18n } from '../i18n/useI18n.js'

// 絞り込みの選択肢（id は取引の type と同じ。'all' だけは全件。label は対応表の名前）
const FILTERS = [
  { id: 'all', label: 'filterAll' },
  { id: 'sent', label: 'sent' },
  { id: 'received', label: 'received' },
]

// 「2026年12月」「December 2026」の形にする（月ごとの見出し用）
const formatMonth = (date, language) =>
  new Date(date).toLocaleDateString(language === 'en' ? 'en-US' : 'ja-JP', { year: 'numeric', month: 'long' })

export default function HistoryPage({ user, users, history, onGoToSend, onGoToRequest, onBack }) {
  const { t, language } = useI18n()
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
  const filterLabel = t(FILTERS.find(item => item.id === filter).label)

  // 新しい順のまま、月ごとにまとめる
  const groups = []
  for (const item of sorted) {
    const month = formatMonth(item.date, language)
    const last = groups[groups.length - 1]
    if (last && last.month === month) last.items.push(item)
    else groups.push({ month, items: [item] })
  }

  return (
    <main className="home history-page">
      <header className="heading">
        <button type="button" className="history-back" onClick={onBack}>
          ← {t('home')}
        </button>
      </header>

      <h1 className="history-page-title">{t('history')}</h1>

      {/* 「すべて」「送金」「受取」の切り替え */}
      <div className="history-filter" role="group" aria-label={t('filterLabel')}>
        {FILTERS.map(item => (
          <button
            key={item.id}
            type="button"
            aria-pressed={filter === item.id}
            onClick={() => setFilter(item.id)}
          >
            {t(item.label)}
          </button>
        ))}
      </div>

      <p className="history-count" aria-live="polite">
        {filter === 'all'
          ? t('countAll', { count: sorted.length })
          : t('countFiltered', { label: filterLabel, count: sorted.length, amount: formatAmount(total) })}
        {/* 「送金」を選んだときだけ、請求の支払いの内訳を出す（0件なら出さない） */}
        {filter === 'sent' && requestPayments.length > 0 && (
          <>
            <br />
            {t('countRequestPaid', { count: requestPayments.length, amount: formatAmount(requestTotal) })}
          </>
        )}
      </p>

      {sorted.length === 0 ? (
        <p className="history-empty">
          {filter === 'all' ? t('historyEmpty') : t('emptyFiltered', { label: filterLabel })}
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
