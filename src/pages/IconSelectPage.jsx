import { useState } from 'react'
import { ICONS, UserIcon, hasProfilePhoto } from '../icons.jsx'
import './IconSelectPage.css'

export default function IconSelectPage({ user, onSelect, onBack }) {
  const choices = [{ id: null, label: hasProfilePhoto(user) ? '顔写真' : '文字のアイコン' }, ...ICONS]
  const currentId = user.iconImage ?? null
  // 選んでいるだけで、まだ確定していないアイコン
  const [selectedId, setSelectedId] = useState(currentId)
  const isChanged = selectedId !== currentId

  return (
    <main className="home icon-select">
      <header className="heading">
        <button type="button" className="icon-select-back" onClick={onBack}>
          ← 口座ホーム
        </button>
      </header>

      <h1 className="icon-select-title">アイコンを選択</h1>

      <div className="profile icon-select-current">
        <span className="avatar" aria-hidden="true"><UserIcon user={{ ...user, iconImage: selectedId }} /></span>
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
                  <UserIcon user={{ ...user, iconImage: choice.id }} />
                </span>
              </button>
            </li>
          )
        })}
      </ul>

      {/* 選んだアイコンを確定して口座ホームに戻る */}
      <button
        type="button"
        className="icon-select-submit"
        disabled={!isChanged}
        onClick={() => {
          onSelect(selectedId)
          onBack()
        }}
      >
        このアイコンに変更する
      </button>
    </main>
  )
}
