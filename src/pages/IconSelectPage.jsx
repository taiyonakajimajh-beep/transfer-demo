import { useRef, useState } from 'react'
import { ICONS, UPLOAD_ID, UserIcon, hasProfilePhoto } from '../icons.jsx'
import { toSquarePhoto } from '../photo.js'
import './IconSelectPage.css'

export default function IconSelectPage({ user, onSelect, onBack }) {
  // 自分で追加した写真（まだ確定していないものも含む）。前に追加した写真があれば最初から並べる
  const [photo, setPhoto] = useState(user.iconPhoto ?? null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const fileRef = useRef(null)

  const choices = [
    { id: null, label: hasProfilePhoto(user) ? '顔写真' : '文字のアイコン' },
    ...(photo ? [{ id: UPLOAD_ID, label: '追加した写真' }] : []),
    ...ICONS,
  ]
  const currentId = user.iconImage ?? null
  // 選んでいるだけで、まだ確定していないアイコン
  const [selectedId, setSelectedId] = useState(currentId)
  // 写真を選び直した場合も「変更あり」にする
  const isChanged = selectedId !== currentId || (selectedId === UPLOAD_ID && photo !== user.iconPhoto)

  // 画像ファイルを選んだら、正方形に切り抜いて「追加した写真」として選ぶ
  const handleFile = async (event) => {
    const file = event.target.files?.[0]
    // 同じファイルをもう一度選んでも反応するように、選んだ内容を空に戻す
    event.target.value = ''
    if (!file) return
    setError('')
    setLoading(true)
    try {
      setPhoto(await toSquarePhoto(file))
      setSelectedId(UPLOAD_ID)
    } catch (failure) {
      setError(failure.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="home icon-select">
      <header className="heading">
        <button type="button" className="icon-select-back" onClick={onBack}>
          ← 口座ホーム
        </button>
      </header>

      <h1 className="icon-select-title">アイコンを選択</h1>

      <div className="profile icon-select-current">
        <span className="avatar" aria-hidden="true">
          <UserIcon user={{ ...user, iconImage: selectedId, iconPhoto: photo }} />
        </span>
        <div>
          <h2>{user.name}</h2>
          <p>{isChanged ? '変更後のアイコン' : '現在のアイコン'}</p>
        </div>
      </div>

      <ul className="icon-select-list">
        {choices.map((choice, index) => {
          const isSelected = choice.id === selectedId
          return (
            <li key={choice.id ?? 'text'}>
              <button
                type="button"
                className={'icon-select-item' + (isSelected ? ' selected' : '')}
                onClick={() => setSelectedId(choice.id)}
                aria-pressed={isSelected}
                aria-label={choice.label ?? `アイコン${index}`}
              >
                <span className="avatar" aria-hidden="true">
                  <UserIcon user={{ ...user, iconImage: choice.id, iconPhoto: photo }} />
                </span>
              </button>
            </li>
          )
        })}

        {/* 写真を追加する（押すとファイルを選ぶ画面が開く） */}
        <li>
          <button
            type="button"
            className="icon-select-item icon-select-add"
            onClick={() => fileRef.current?.click()}
            disabled={loading}
          >
            <span className="icon-select-add-plus" aria-hidden="true">＋</span>
            <span className="icon-select-add-text">
              {loading ? '読み込み中…' : photo ? '写真を変える' : '写真を追加'}
            </span>
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            hidden
            onChange={handleFile}
          />
        </li>
      </ul>

      <p className="icon-select-error" aria-live="polite">{error}</p>

      {/* 選んだアイコンを確定して口座ホームに戻る */}
      <button
        type="button"
        className="icon-select-submit"
        disabled={!isChanged || loading}
        onClick={() => {
          // 保存できなかったとき（ブラウザの保存領域がいっぱいなど）は、この画面に残る
          if (onSelect(selectedId, photo) === false) {
            setError('アイコンを保存できませんでした。もう一度お試しください。')
            return
          }
          onBack()
        }}
      >
        このアイコンに変更する
      </button>
    </main>
  )
}
