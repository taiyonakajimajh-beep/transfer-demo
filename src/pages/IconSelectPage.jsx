import { useRef, useState } from 'react'
import { MAX_PHOTOS, SELECTABLE_ICONS, UserIcon, hasProfilePhoto, newPhotoId } from '../components/icons.jsx'
import { toSquarePhoto } from '../lib/photo.js'
import { useI18n } from '../i18n/useI18n.js'
import './IconSelectPage.css'

export default function IconSelectPage({ user, onSelect, onBack }) {
  const { t, tText } = useI18n()
  // 自分で追加した写真の一覧（追加した順。古いものが先）。追加・削除は「このアイコンに変更する」で確定する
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
    { id: null, label: t(hasProfilePhoto(user) ? 'facePhoto' : 'letterIcon') },
    ...SELECTABLE_ICONS,
  ]
  // 自分で追加した写真（「＋」の左に並べる）。× で消せる
  const photoChoices = photos.map((item, index) => ({ id: item.id, label: t('addedPhoto', { number: index + 1 }), isPhoto: true }))
  // 一覧やプレビューで使う、写真の一覧を入れたユーザー
  const preview = (iconImage) => ({ ...user, iconImage, iconPhotos: photos })

  // 画像ファイルを選んだら、正方形に切り抜いて写真の一覧の最後（「＋」があった場所）に追加し、そのまま選ぶ
  const handleFile = async (event) => {
    const file = event.target.files?.[0]
    // 同じファイルをもう一度選んでも反応するように、選んだ内容を空に戻す
    event.target.value = ''
    if (!file) return
    setError('')
    setLoading(true)
    try {
      const photo = { id: newPhotoId(), src: await toSquarePhoto(file) }
      setPhotos(list => [...list, photo])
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
          aria-label={choice.label ?? t('iconNumber', { number: index })}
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
            aria-label={t('deletePhotoNamed', { label: choice.label })}
            title={t('deletePhoto')}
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
          ← {t('home')}
        </button>
      </header>

      <h1 className="icon-select-title">{t('chooseIcon')}</h1>

      <div className="profile icon-select-current">
        <span className="avatar" aria-hidden="true">
          <UserIcon user={preview(selectedId)} />
        </span>
        <div>
          <h2>{user.name}</h2>
          <p>{t(isChanged ? 'newIcon' : 'currentIcon')}</p>
        </div>
      </div>

      <ul className="icon-select-list">
        {/* 最初からあるアイコン（消せない） */}
        {fixedChoices.map(renderChoice)}

        {/* 自分で追加した写真（追加した順に左から並ぶ。× で消せる） */}
        {photoChoices.map(renderChoice)}

        {/* 写真を追加する。写真の右どなりに置くので、写真が増えるたびに右へずれる。
            上限（3枚）に達したら表示しない */}
        {!isFull && (
          <li>
            <button
              type="button"
              className="icon-select-item icon-select-add"
              onClick={() => fileRef.current?.click()}
              disabled={loading}
            >
              <span className="icon-select-add-plus" aria-hidden="true">＋</span>
              <span className="icon-select-add-text">
                {t(loading ? 'loading' : 'addPhoto')}
              </span>
            </button>
          </li>
        )}
      </ul>

      {/* ファイルを選ぶ欄（画面には出さない）。「＋」が消えても動くように一覧の外に置く */}
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        hidden
        onChange={handleFile}
      />

      <p className="icon-select-error" aria-live="polite">
        {tText(error) || (isFull ? t('photoLimit', { count: MAX_PHOTOS }) : '')}
      </p>

      {/* 選んだアイコン（と写真の追加・削除）を確定して口座ホームに戻る */}
      <button
        type="button"
        className="icon-select-submit"
        disabled={!isChanged || loading}
        onClick={() => {
          // 保存できなかったとき（ブラウザの保存領域がいっぱいなど）は、この画面に残る
          if (onSelect(selectedId, photos) === false) {
            setError(t('iconSaveFailed'))
            return
          }
          onBack()
        }}
      >
        {t('useIcon')}
      </button>
    </main>
  )
}
