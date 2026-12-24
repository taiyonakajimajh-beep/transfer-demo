// ユーザー一覧（userTable）から、id が一致する人を探す（いなければ undefined）
export function findUser(users, id) {
  return users.find(user => user.id === id)
}
