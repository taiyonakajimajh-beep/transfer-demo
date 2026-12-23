import icon1 from '../assets/icons/icon-1.png'
import icon2 from '../assets/icons/icon-2.png'
import icon3 from '../assets/icons/icon-3.png'
import icon4 from '../assets/icons/icon-4.png'
import icon5 from '../assets/icons/icon-5.png'
import icon6 from '../assets/icons/icon-6.png'
import alexPhoto from '../assets/icons/alex-smith.jpg'

// 最初から用意されている画像の一覧（表示に使う）
export const ICONS = [
  { id: 'icon-1', src: icon1 },
  { id: 'icon-2', src: icon2 },
  { id: 'icon-3', src: icon3 },
  { id: 'icon-4', src: icon4 },
  { id: 'icon-5', src: icon5 },
  { id: 'icon-6', src: icon6 },
]

// アイコン選択画面で選べる、最初から用意されている画像（5枚。消すことはできない）
// icon-6 は選択肢から外したが、すでに選んでいる人の表示が崩れないよう、ICONS には残している
export const SELECTABLE_ICONS = ICONS.filter(icon => icon.id !== 'icon-6')

// 自分で追加した写真は user.iconPhotos に [{ id, src }] の形で保存する（追加した順）
//   id  … 'photo-' で始まる文字列。選んでいるときは iconImage にこの id が入る
//   src … 写真そのもの（data URL の JPEG）
// 追加できる写真の枚数の上限
export const MAX_PHOTOS = 3

// 新しく追加する写真の id を作る
export function newPhotoId() {
  return 'photo-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
}

export function hasProfilePhoto(user) {
  return user?.id === '7'
}

export function UserIcon({ user }) {
  const photo = user?.iconPhotos?.find(item => item.id === user.iconImage)
  if (photo) return <img src={photo.src} alt="" />
  const image = ICONS.find(icon => icon.id === user?.iconImage)
  if (image) return <img src={image.src} alt="" />
  if (hasProfilePhoto(user)) return <img className="alex-photo" src={alexPhoto} alt="" />
  return user?.icon ?? '?'
}
