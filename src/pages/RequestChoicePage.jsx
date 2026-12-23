import { useI18n } from '../i18n/useI18n.js'
import './RequestChoicePage.css'

// 「請求する」を押したあとに、請求のしかたを選ぶ画面
export default function RequestChoicePage({ onDirect, onLink, onGroup, onBack }) {
  const { t } = useI18n()
  return (
    <main className="home request-choice">
      <header className="heading">
        <button type="button" className="request-choice-back" onClick={onBack}>
          ← {t('home')}
        </button>
      </header>

      <h1 className="request-choice-title">{t('requestChoice')}</h1>

      <ul className="request-choice-list">
        <li>
          <button type="button" className="request-choice-item" onClick={onDirect}>
            <span className="request-choice-name">{t('choiceDirect')}</span>
            <span className="request-choice-note">
              {t('choiceDirectNote')}
            </span>
          </button>
        </li>
        <li>
          <button type="button" className="request-choice-item" onClick={onLink}>
            <span className="request-choice-name">{t('choiceLink')}</span>
            <span className="request-choice-note">
              {t('choiceLinkNote')}
            </span>
          </button>
        </li>
        <li>
          <button type="button" className="request-choice-item" onClick={onGroup}>
            <span className="request-choice-name">{t('choiceGroup')}</span>
            <span className="request-choice-note">
              {t('choiceGroupNote')}
            </span>
          </button>
        </li>
      </ul>
    </main>
  )
}
