import { useState } from 'react'
import { limitInputLength, normalizeDigits } from './digits.js'

export default function DigitInput({ value, onValueChange, enforceMaxLength = false, ...props }) {
  // 日本語入力中は全角のまま表示し、確定時に半角にする。
  const [draft, setDraft] = useState(null)

  // IMEではブラウザのmaxLengthを超えることがある。桁数超過を独自に検証する欄には適用しない。
  const readText = input => enforceMaxLength
    ? limitInputLength(input.value, input.selectionEnd, props.maxLength)
    : input.value

  return (
    <input
      {...props}
      inputMode="numeric"
      value={draft ?? value}
      onCompositionStart={event => setDraft(readText(event.currentTarget))}
      onCompositionEnd={event => {
        setDraft(null)
        onValueChange(normalizeDigits(readText(event.currentTarget)))
      }}
      onChange={event => {
        const text = readText(event.currentTarget)
        if (event.nativeEvent.isComposing) {
          setDraft(text)
        } else {
          onValueChange(normalizeDigits(text))
        }
      }}
    />
  )
}
