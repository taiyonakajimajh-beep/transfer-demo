import { useEffect, useRef } from 'react'
import './LogoutConfirm.css'

// ログアウトする前の確認
// 「キャンセル」・背景を押す・Esc キーで閉じる。「ログアウトする」で onConfirm を呼ぶ
export default function LogoutConfirm({ onConfirm, onCancel }) {
  const cancelRef = useRef(null)

  useEffect(() => {
    // 間違えてログアウトしないよう、最初は「キャンセル」を選んだ状態にする
    cancelRef.current?.focus()
    const handleKey = (event) => {
      if (event.key === 'Escape') onCancel()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [onCancel])

  return (
    <div className="logout-confirm-backdrop" onClick={onCancel}>
      <div
        className="logout-confirm"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="logout-confirm-title"
        onClick={(event) => event.stopPropagation()}
      >
        <h2 id="logout-confirm-title">ログアウトしますか？</h2>
        <div className="logout-confirm-actions">
          <button type="button" className="logout-confirm-cancel" ref={cancelRef} onClick={onCancel}>
            キャンセル
          </button>
          <button type="button" className="logout-confirm-ok" onClick={onConfirm}>
            ログアウトする
          </button>
        </div>
      </div>
    </div>
  )
}
