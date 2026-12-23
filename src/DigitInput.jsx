import { useState } from 'react'
import { normalizeDigits } from './digits.js'

export default function DigitInput({ value, onValueChange, ...props }) {
  // 日本語入力中の文字列は変換確定までそのまま表示する。
  const [draft, setDraft] = useState(null)

  return (
    <input
      {...props}
      inputMode="numeric"
      value={draft ?? value}
      onCompositionStart={event => setDraft(event.currentTarget.value)}
      onCompositionEnd={event => {
        setDraft(null)
        onValueChange(normalizeDigits(event.currentTarget.value))
      }}
      onChange={event => {
        const text = event.currentTarget.value
        if (event.nativeEvent.isComposing) {
          setDraft(text)
        } else {
          onValueChange(normalizeDigits(text))
        }
      }}
    />
  )
}
