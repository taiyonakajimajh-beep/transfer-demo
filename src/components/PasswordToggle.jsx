import { useI18n } from '../i18n/useI18n.js'

// パスワードの表示・非表示を切り替える目のマーク（ログイン画面・パスワード変更画面で共通）
// shown … いま数字を表示しているか、onToggle … 押したときの処理
// 表示していないときは斜線を引いて「隠している」ことを示す
export default function PasswordToggle({ shown, onToggle, className = 'login-eye' }) {
  const { t } = useI18n()
  const label = t(shown ? 'hidePassword' : 'showPassword')
  return (
    <button
      type="button"
      className={className}
      onClick={onToggle}
      aria-label={label}
      aria-pressed={shown}
      title={label}
    >
      <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"
        fill="none" stroke="currentColor" strokeWidth="2"
        strokeLinecap="round" strokeLinejoin="round">
        <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
        <circle cx="12" cy="12" r="3" />
        {!shown && <line x1="3" y1="3" x2="21" y2="21" />}
      </svg>
    </button>
  )
}
