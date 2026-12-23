// 先頭のゼロを保持し、丸数字などは金額に変換しない。
export function normalizeDigits(value) {
  return value.replace(/[０-９]/g, digit => digit.normalize('NFKC')).replace(/[^0-9]/g, '')
}
