import { useTheme } from '../lib/theme.js'
import { useI18n } from '../i18n/useI18n.js'

export default function ThemeButton() {
  const [dark, toggleTheme] = useTheme()
  const { t } = useI18n()

  return (
    <button
      type="button"
      className="theme-button"
      onClick={toggleTheme}
      aria-label={t('nightMode')}
      aria-pressed={dark}
      title={t(dark ? 'turnOffNight' : 'turnOnNight')}
    >
      <span aria-hidden="true">{dark ? '☀︎' : '☾'}</span>
    </button>
  )
}