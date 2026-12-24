import './RequestChoicePage.css'
import { useI18n } from '../i18n/useI18n.js'

// 「請求する」を押したあとに、請求のしかたを選ぶ画面
export default function RequestChoicePage({ onDirect, onLink, onGroup, onBack }) {
  const { t } = useI18n()
  // 選べる請求のしかた（上から順に並べる）
  const choices = [
    { label: 'choiceDirect', onClick: onDirect },
    { label: 'choiceLink', onClick: onLink },
    { label: 'choiceGroup', onClick: onGroup },
  ]
  return (
    <main className="home request-choice">
      <header className="heading">
        <button type="button" className="request-choice-back" onClick={onBack}>
          ← {t('home')}
        </button>
      </header>

      <h1 className="request-choice-title">{t('requestChoice')}</h1>

      <ul className="request-choice-list">
        {choices.map(choice => (
          <li key={choice.label}>
            <button type="button" className="request-choice-item" onClick={choice.onClick}>
              <span className="request-choice-name">{t(choice.label)}</span>
            </button>
          </li>
        ))}
      </ul>
    </main>
  )
}
