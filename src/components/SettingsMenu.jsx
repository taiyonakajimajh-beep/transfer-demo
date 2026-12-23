import { useEffect, useRef, useState } from 'react'
import { useTheme } from '../lib/theme.js'
import { setSeasonal, useSeasonal } from '../lib/seasonal.js'
import { snowSeason } from '../lib/snowSeason.js'
import { useI18n } from '../i18n/useI18n.js'
import LanguageSwitch from '../i18n/LanguageSwitch.jsx'
import './SettingsMenu.css'

// 口座ホーム右上の設定ボタン（歯車）と、押すと開くメニュー
// メニューには「テーマ」（ナイトモード・冬の演出）、「パスワード変更」、「ログアウト」がある
// メニューの外を押す・Esc キーで閉じる
export default function SettingsMenu({ onLogout, onChangePassword }) {
  const { t } = useI18n()
  const [open, setOpen] = useState(false)
  const [dark, toggleTheme] = useTheme()
  const seasonal = useSeasonal()
  // メニューを開いたときに12月か（日本時間）
  const isDecember = open && snowSeason().active
  const wrapRef = useRef(null)
  const buttonRef = useRef(null)

  useEffect(() => {
    if (!open) return
    const handleClick = (event) => {
      if (!wrapRef.current?.contains(event.target)) setOpen(false)
    }
    const handleKey = (event) => {
      if (event.key === 'Escape') {
        setOpen(false)
        buttonRef.current?.focus()
      }
    }
    document.addEventListener('mousedown', handleClick)
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('mousedown', handleClick)
      document.removeEventListener('keydown', handleKey)
    }
  }, [open])

  return (
    <div className="settings" ref={wrapRef}>
      <button
        type="button"
        ref={buttonRef}
        className="settings-button"
        onClick={() => setOpen(!open)}
        aria-label={t('settings')}
        aria-haspopup="menu"
        aria-expanded={open}
        title={t('settings')}
      >
        {/* 歯車のマーク */}
        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"
          fill="none" stroke="currentColor" strokeWidth="2"
          strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
        </svg>
      </button>

      {open && (
        <div className="settings-menu" role="menu" aria-label={t('settings')}>
          {/* テーマ：見た目の切り替え（ナイトモード・冬の演出） */}
          <p className="settings-section" aria-hidden="true">{t('theme')}</p>

          {/* ナイトモード：押すたびにオン・オフ（メニューは開いたまま） */}
          <button
            type="button"
            className="settings-item"
            role="menuitemcheckbox"
            aria-checked={dark}
            onClick={toggleTheme}
          >
            <span className="settings-item-icon" aria-hidden="true">☾</span>
            <span className="settings-item-label">{t('nightMode')}</span>
            <span className={'settings-switch' + (dark ? ' on' : '')} aria-hidden="true">
              <span className="settings-switch-knob" />
            </span>
          </button>

          {/* 冬の演出：12月の雪とサンタを出すか（メニューは開いたまま）。
              12月以外は演出がないので、スイッチも出さない（雪と同じ日本時間で判定） */}
          {isDecember && (
          <button
            type="button"
            className="settings-item"
            role="menuitemcheckbox"
            aria-checked={seasonal}
            onClick={() => setSeasonal(!seasonal)}
          >
            <span className="settings-item-icon" aria-hidden="true">❄</span>
            <span className="settings-item-label">
              {t('winterEffects')}
              <small className="settings-item-note">{t('winterNote')}</small>
            </span>
            <span className={'settings-switch' + (seasonal ? ' on' : '')} aria-hidden="true">
              <span className="settings-switch-knob" />
            </span>
          </button>
          )}

          {/* 言語：日本語と英語の切り替え（メニューは開いたまま） */}
          <div className="settings-item settings-divider settings-language">
            <span className="settings-item-icon" aria-hidden="true">
              {/* 地球のマーク */}
              <svg viewBox="0 0 24 24" width="18" height="18"
                fill="none" stroke="currentColor" strokeWidth="2"
                strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <path d="M2 12h20M12 2a15 15 0 0 1 0 20 15 15 0 0 1 0-20z" />
              </svg>
            </span>
            <span className="settings-item-label">{t('language')}</span>
            <LanguageSwitch />
          </div>

          {/* パスワード変更：メニューを閉じて、パスワード変更画面へ */}
          {onChangePassword && (
            <button
              type="button"
              className="settings-item settings-divider"
              role="menuitem"
              onClick={() => {
                setOpen(false)
                onChangePassword()
              }}
            >
              <span className="settings-item-icon" aria-hidden="true">
                {/* 鍵のマーク */}
                <svg viewBox="0 0 24 24" width="18" height="18"
                  fill="none" stroke="currentColor" strokeWidth="2"
                  strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="7.5" cy="15.5" r="4.5" />
                  <path d="M10.7 12.3 21 2" />
                  <path d="m17 6 3 3" />
                  <path d="m15 8 2 2" />
                </svg>
              </span>
              <span className="settings-item-label">{t('changePassword')}</span>
            </button>
          )}

          {/* ログアウト：メニューを閉じて「ログアウトしますか？」を出す */}
          <button
            type="button"
            className="settings-item settings-logout"
            role="menuitem"
            onClick={() => {
              setOpen(false)
              onLogout()
            }}
          >
            <span className="settings-item-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="18" height="18"
                fill="none" stroke="currentColor" strokeWidth="2"
                strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <polyline points="16 17 21 12 16 7" />
                <line x1="21" y1="12" x2="9" y2="12" />
              </svg>
            </span>
            <span className="settings-item-label">{t('logout')}</span>
          </button>
        </div>
      )}
    </div>
  )
}
