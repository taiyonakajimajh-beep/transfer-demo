// 先頭のゼロを保持し、丸数字などは金額に変換しない。
export function normalizeDigits(value) {
  return value.replace(/[０-９]/g, digit => digit.normalize('NFKC')).replace(/[^0-9]/g, '')
}

export function normalizeAmountInput(text) {
  return text.replace(/[０-９，]/g, char => char.normalize('NFKC'))
}

// 金額は入力全体を検証し、符号や小数点を取り除いて別の金額にしない。
export function parseAmount(text) {
  if (!text) return { digits: '', error: '' }
  const normalized = normalizeAmountInput(text)
  if (!/^[0-9]+(?:,[0-9]+)*$/.test(normalized)) {
    return { digits: '', error: '1円以上の整数で入力してください。' }
  }
  const digits = normalized.replace(/,/g, '').replace(/^0+(?=[0-9])/, '')
  if (Number(digits) === 0) return { digits: '', error: '1円以上で入力してください。' }
  return { digits, error: '' }
}

export function formatAmountInput(text) {
  const { digits } = parseAmount(text)
  return digits ? BigInt(digits).toLocaleString('ja-JP') : text
}
