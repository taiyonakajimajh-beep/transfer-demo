// アイコン用に、選んだ写真を正方形に切り抜いて小さくする

// 保存する写真の大きさ（縦横のピクセル数）。アイコンは最大でもこれより小さく表示される
export const PHOTO_SIZE = 256
// 選べる画像ファイルの大きさの上限（10MB）
export const MAX_FILE_BYTES = 10 * 1024 * 1024

// 画像ファイルを、真ん中で正方形に切り抜いて PHOTO_SIZE に縮め、
// 保存できる文字列（data URL の JPEG）にして返す。使えないファイルならエラーを投げる
export async function toSquarePhoto(file, size = PHOTO_SIZE) {
  if (!file || !file.type.startsWith('image/')) {
    throw new Error('画像ファイルを選んでください。')
  }
  if (file.size > MAX_FILE_BYTES) {
    throw new Error('10MB以下の画像を選んでください。')
  }

  let bitmap
  try {
    // 写真の向き（スマホで縦に撮った写真など）も考えて読み込む
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  } catch {
    // ブラウザが読めない形式（iPhone の HEIC など）
    throw new Error('この画像は読み込めませんでした。JPEG や PNG の画像を選んでください。')
  }

  const side = Math.min(bitmap.width, bitmap.height)
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const context = canvas.getContext('2d')
  // 透明な部分がある画像（PNG など）は、白い背景の上に描く
  context.fillStyle = '#ffffff'
  context.fillRect(0, 0, size, size)
  context.drawImage(
    bitmap,
    (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side,
    0, 0, size, size,
  )
  bitmap.close?.()
  return canvas.toDataURL('image/jpeg', 0.85)
}
