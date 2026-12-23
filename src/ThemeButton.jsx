import { useState } from 'react'
import './night.css'

const key = 'transfer-demo.theme'
const root = document.documentElement

// 保存した設定を優先。初回は端末の配色を使う
function initialTheme() {
  try {
    const saved = localStorage.getItem(key)
    if (saved === 'dark' || saved === 'light') return saved
  } catch {
    // 保存できないブラウザでも切り替えは使える
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light'
}

// 画面を移動しても、ページ全体の配色を維持する
root.dataset.theme = initialTheme()

// ナイトモードかどうかと、切り替える関数を返す（設定メニューなどからも使う）
export function useTheme() {
  const [dark, setDark] = useState(root.dataset.theme === 'dark')

  function toggleTheme() {
    const next = dark ? 'light' : 'dark'
    root.dataset.theme = next
    setDark(next === 'dark')
    try {
      localStorage.setItem(key, next)
    } catch {
      // このタブを開いている間だけ設定を維持する
    }
  }

  return [dark, toggleTheme]
}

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