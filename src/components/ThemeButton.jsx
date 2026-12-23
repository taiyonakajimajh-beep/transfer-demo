import { useTheme } from '../lib/theme.js'

export default function ThemeButton() {
  const [dark, toggleTheme] = useTheme()

  return (
    <button
      type="button"
      className="theme-button"
      onClick={toggleTheme}
      aria-label="ナイトモード"
      aria-pressed={dark}
      title={dark ? 'ライトモードに戻す' : 'ナイトモードにする'}
    >
      <span aria-hidden="true">{dark ? '☀︎' : '☾'}</span>
    </button>
  )
}