import { setLanguage, useI18n } from './useI18n.js'
import './LanguageSwitch.css'

const LANGUAGES = [
  { id: 'ja', label: '日本語' },
  { id: 'en', label: 'English' },
]

// 「日本語／English」の切り替えボタン（ログイン画面と設定メニューで使う）
export default function LanguageSwitch() {
  const { language, t } = useI18n()
  return (
    <div className="language-switch" role="group" aria-label={t('language')}>
      {LANGUAGES.map(item => (
        <button
          key={item.id}
          type="button"
          lang={item.id}
          aria-pressed={language === item.id}
          onClick={() => setLanguage(item.id)}
        >
          {item.label}
        </button>
      ))}
    </div>
  )
}
