import { findUser } from './users.js'

// デモ口座の氏名と頭文字は最新の定義を使い、残高や選択した画像は維持する。
export function restoreAccounts(saved, defaults) {
  const users = saved.userTable.map(user => {
    const initial = defaults.find(item => item.id === user.id)
    return {
      ...user,
      name: initial?.name ?? user.name,
      icon: initial?.icon ?? user.icon,
      recipientIds: user.recipientIds ?? initial?.recipientIds ?? [],
    }
  })
  const missing = defaults.filter(item => !users.some(user => user.id === item.id))
  return { ...saved, userTable: [...users, ...missing] }
}

// 口座番号（7桁）から相手を探す。見つかれば { person, registered }、見つからなければ { error }
// purpose … 'send'（送金先を探す）か 'request'（請求する相手を探す）。自分の口座を入れたときの文言が変わる
export function findRecipient(users, owner, number, purpose = 'send') {
  if (!/^[0-9]{7}$/.test(number)) return { error: '口座番号を7桁で入力してください。' }
  const person = users.find(user => user.kozaBango === number)
  if (!person) return { error: '該当する口座がありません。' }
  if (person.id === owner.id) {
    return { error: purpose === 'request' ? '自分の口座には請求できません。' : '自分の口座には送金できません。' }
  }
  return { person, registered: owner.recipientIds.includes(person.id) }
}

export function addRecipient(data, ownerId, recipientId) {
  const owner = findUser(data.userTable, ownerId)
  if (!owner || ownerId === recipientId || !data.userTable.some(user => user.id === recipientId)) return null
  if (owner.recipientIds.includes(recipientId)) return data
  const userTable = data.userTable.map(user => user === owner
    ? { ...user, recipientIds: [...user.recipientIds, recipientId] }
    : user)
  return { ...data, userTable }
}
