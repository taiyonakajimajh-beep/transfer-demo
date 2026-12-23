import { useState } from 'react'
import DigitInput from '../components/DigitInput.jsx'
import { UserIcon } from '../components/icons.jsx'
import { findRecipient } from '../lib/recipients.js'

export default function AddRecipientPage({ users, owner, onAdd }) {
  const [number, setNumber] = useState('')
  const [searched, setSearched] = useState(false)
  const [remember, setRemember] = useState(true)
  const [failed, setFailed] = useState(false)
  const { person, registered, error } = searched ? findRecipient(users, owner, number) : {}

  function proceed() {
    if (remember && !registered && !onAdd(person.id)) {
      setFailed(true)
      return
    }
    window.location.hash = '#send/' + person.id
  }

  return (
    <main className="home send">
      <button className="send-back" onClick={() => { window.location.hash = '' }}>← 送金相手を選択</button>
      <h1>新しい送金相手を追加</h1>
      <form onSubmit={event => {
        event.preventDefault()
        setSearched(true)
      }}>
        <label htmlFor="recipient-number">口座番号（7桁）</label>
        <div className="recipient-search">
          <DigitInput id="recipient-number" autoComplete="off" placeholder="例：1234567"
            value={number} onValueChange={digits => {
              setNumber(digits)
              setSearched(false)
              setFailed(false)
            }} />
          <button>検索する</button>
        </div>
      </form>
      <div aria-live="polite">
        {error && <p className="notice">{error}</p>}
        {person && (
          <>
            <div className="profile">
              <span className="avatar" aria-hidden="true"><UserIcon user={person} /></span>
              <div><h2>{person.name}</h2><p>口座番号　{person.kozaBango}</p></div>
            </div>
            {registered ? <p>すでに登録されている送金相手です。</p> : (
              <label className="recipient-remember">
                <input type="checkbox" checked={remember} onChange={event => {
                  setRemember(event.target.checked)
                  setFailed(false)
                }} />
                「送金相手を選択」に表示しますか？
              </label>
            )}
            {failed && <p role="alert">登録できませんでした。もう一度お試しください。</p>}
            <button className="recipient-next" onClick={proceed}>
              {remember && !registered ? '追加して送金画面へ' : '送金画面へ'}
            </button>
          </>
        )}
      </div>
    </main>
  )
}
