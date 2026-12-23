import { useState } from 'react'
import { normalizeDigits } from '../lib/digits.js'

export default function DigitInput({ value, onValueChange, commitAtMaxLength = false, ...props }) {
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
        // 桁数で入力を止める欄では、変換中でも上限に達した時点で親に渡す。
        if (event.nativeEvent.isComposing && !(commitAtMaxLength && text.length >= props.maxLength)) {
          setDraft(text)
        } else {
          setDraft(null)
          onValueChange(normalizeDigits(text))
        }
      }}
    />
  )
}
