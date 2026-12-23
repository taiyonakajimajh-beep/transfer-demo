import { useState } from 'react'
import DigitInput from '../components/DigitInput.jsx'
import { UserIcon } from '../components/icons.jsx'
import { findRecipient } from '../lib/recipients.js'
import { useI18n } from '../i18n/useI18n.js'

export default function AddRecipientPage({ users, owner, onAdd }) {
  const { t, tText } = useI18n()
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
      <button className="send-back" onClick={() => { window.location.hash = '' }}>← {t('chooseRecipient')}</button>
      <h1>{t('addRecipientTitle')}</h1>
      <form onSubmit={event => {
        event.preventDefault()
        setSearched(true)
      }}>
        <label htmlFor="recipient-number">{t('accountNumber7')}</label>
        <div className="recipient-search">
          <DigitInput id="recipient-number" autoComplete="off" placeholder={t('accountExample')}
            value={number} onValueChange={digits => {
              setNumber(digits)
              setSearched(false)
              setFailed(false)
            }} />
          <button>{t('search')}</button>
        </div>
      </form>
      <div aria-live="polite">
        {error && <p className="notice">{tText(error)}</p>}
        {person && (
          <>
            <div className="profile">
              <span className="avatar" aria-hidden="true"><UserIcon user={person} /></span>
              <div><h2>{person.name}</h2><p>{t('accountNumber')}{'　'}{person.kozaBango}</p></div>
            </div>
            {registered ? <p>{t('alreadyRecipient')}</p> : (
              <label className="recipient-remember">
                <input type="checkbox" checked={remember} onChange={event => {
                  setRemember(event.target.checked)
                  setFailed(false)
                }} />
                {t('showInRecipients')}
              </label>
            )}
            {failed && <p role="alert">{t('saveRecipientFailed')}</p>}
            <button className="recipient-next" onClick={proceed}>
              {t(remember && !registered ? 'addAndSend' : 'goToSend')}
            </button>
          </>
        )}
      </div>
    </main>
  )
}
