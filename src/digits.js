// 先頭のゼロを保持し、丸数字などは金額に変換しない。
export function normalizeDigits(value) {
  return value.replace(/[０-９]/g, digit => digit.normalize('NFKC')).replace(/[^0-9]/g, '')
}

// 途中に入力したときも、カーソルより後ろの既存の数字を残す。
export function limitInputLength(text, caret, maxLength) {
  if (maxLength == null || text.length <= maxLength) return text
  const excess = text.length - maxLength
  const end = Math.max(excess, caret ?? text.length)
  return text.slice(0, end - excess) + text.slice(end)
}
