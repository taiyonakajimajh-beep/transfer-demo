import { useState } from 'react'
import { normalizeDigits, normalizeAmountInput, formatAmountInput } from '../lib/digits.js'

export function AmountInput({ value, onValueChange, ...props }) {
  return (
    <DigitInput
      {...props}
      value={value}
      onValueChange={onValueChange}
      normalize={normalizeAmountInput}
      onBlur={event => {
        const formatted = formatAmountInput(event.currentTarget.value)
        if (formatted !== value) onValueChange(formatted)
      }}
    />
  )
}

export default function DigitInput({ normalize = normalizeDigits, value, onValueChange, commitAtMaxLength = false, ...props }) {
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
        onValueChange(normalize(event.currentTarget.value))
      }}
      onChange={event => {
        const text = event.currentTarget.value
        // 桁数で入力を止める欄では、変換中でも上限に達した時点で親に渡す。
        if (event.nativeEvent.isComposing && !(commitAtMaxLength && text.length >= props.maxLength)) {
          setDraft(text)
        } else {
          setDraft(null)
          onValueChange(normalize(text))
        }
      }}
    />
  )
}
