import { useRef, useState } from 'react'
import { MAX_PHOTOS, SELECTABLE_ICONS, UserIcon, hasProfilePhoto, newPhotoId } from '../icons.jsx'
import { toSquarePhoto } from '../photo.js'
import './IconSelectPage.css'

export default function IconSelectPage({ user, onSelect, onBack }) {
  // 自分で追加した写真の一覧（新しい順）。追加・削除は「このアイコンに変更する」で確定する
  const [photos, setPhotos] = useState(user.iconPhotos ?? [])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const fileRef = useRef(null)

  const currentId = user.iconImage ?? null
  // 選んでいるだけで、まだ確定していないアイコン
  const [selectedId, setSelectedId] = useState(currentId)
  // 選んだアイコンが変わったか、写真を追加・削除したら「変更あり」
  const photosChanged = photos.map(item => item.id).join() !== (user.iconPhotos ?? []).map(item => item.id).join()
  const isChanged = selectedId !== currentId || photosChanged
  const isFull = photos.length >= MAX_PHOTOS

  // 最初からあるアイコン（文字のアイコン＋用意された画像5枚）。消せない
  const fixedChoices = [
    { id: null, label: hasProfilePhoto(user) ? '顔写真' : '文字のアイコン' },
    ...SELECTABLE_ICONS,
  ]
  // 自分で追加した写真（「＋」の右に並べる）。× で消せる
  const photoChoices = photos.map((item, index) => ({ id: item.id, label: `追加した写真${index + 1}`, isPhoto: true }))
  // 一覧やプレビューで使う、写真の一覧を入れたユーザー
  const preview = (iconImage) => ({ ...user, iconImage, iconPhotos: photos })

  // 画像ファイルを選んだら、正方形に切り抜いて写真の一覧の先頭に追加し、そのまま選ぶ
  const handleFile = async (event) => {
    const file = event.target.files?.[0]
    // 同じファイルをもう一度選んでも反応するように、選んだ内容を空に戻す
    event.target.value = ''
    if (!file) return
    setError('')
    setLoading(true)
    try {
      const photo = { id: newPhotoId(), src: await toSquarePhoto(file) }
      setPhotos(list => [photo, ...list])
      setSelectedId(photo.id)
    } catch (failure) {
      setError(failure.message)
    } finally {
      setLoading(false)
    }
  }

  // 追加した写真を一覧から消す。選んでいた写真なら、今のアイコンに選び直す
  const removePhoto = (id) => {
    setPhotos(list => list.filter(item => item.id !== id))
    setError('')
    if (selectedId === id) setSelectedId(currentId === id ? null : currentId)
  }

  // アイコン1つ分のマス。追加した写真だけ、右上に × の削除ボタンを付ける
  const renderChoice = (choice, index) => {
    const isSelected = choice.id === selectedId
    return (
      <li key={choice.id ?? 'text'} className={choice.isPhoto ? 'icon-select-photo' : undefined}>
        <button
          type="button"
          className={'icon-select-item' + (isSelected ? ' selected' : '')}
          onClick={() => setSelectedId(choice.id)}
          aria-pressed={isSelected}
          aria-label={choice.label ?? `アイコン${index}`}
        >
          <span className="avatar" aria-hidden="true">
            <UserIcon user={preview(choice.id)} />
          </span>
        </button>
        {choice.isPhoto && (
          <button
            type="button"
            className="icon-select-remove"
            onClick={() => removePhoto(choice.id)}
            aria-label={`${choice.label}を削除`}
            title="この写真を削除"
          >
            ×
          </button>
        )}
      </li>
    )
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
          <UserIcon user={preview(selectedId)} />
        </span>
        <div>
          <h2>{user.name}</h2>
          <p>{isChanged ? '変更後のアイコン' : '現在のアイコン'}</p>
        </div>
      </div>

      <ul className="icon-select-list">
        {/* 最初からあるアイコン（消せない） */}
        {fixedChoices.map(renderChoice)}

        {/* 写真を追加する（イラストの下の行の左端）。上限に達したら押せない */}
        <li>
          <button
            type="button"
            className="icon-select-item icon-select-add"
            onClick={() => fileRef.current?.click()}
            disabled={loading || isFull}
          >
            <span className="icon-select-add-plus" aria-hidden="true">＋</span>
            <span className="icon-select-add-text">
              {loading ? '読み込み中…' : isFull ? `${MAX_PHOTOS}枚まで` : '写真を追加'}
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

        {/* 自分で追加した写真（× で消せる） */}
        {photoChoices.map(renderChoice)}
      </ul>

      <p className="icon-select-error" aria-live="polite">
        {error || (isFull ? `写真は${MAX_PHOTOS}枚まで追加できます。追加するときは × で消してください。` : '')}
      </p>

      {/* 選んだアイコン（と写真の追加・削除）を確定して口座ホームに戻る */}
      <button
        type="button"
        className="icon-select-submit"
        disabled={!isChanged || loading}
        onClick={() => {
          // 保存できなかったとき（ブラウザの保存領域がいっぱいなど）は、この画面に残る
          if (onSelect(selectedId, photos) === false) {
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
