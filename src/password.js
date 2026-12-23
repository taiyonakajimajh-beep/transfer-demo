// パスワードの変更
// 最初のパスワードは db.json の password。変更したパスワードは保存データの customPassword に入れる
// （db.json の既存キーは変えない）

// パスワードの形（今のログイン画面に合わせて、数字1桁）
export const PASSWORD_LENGTH = 1
const PASSWORD_PATTERN = /^[0-9]$/

// ログインに使うユーザーの一覧。変更したパスワードがあれば、そちらに置き換える
export function usersWithPasswords(defaults, saved) {
  return defaults.map(user => {
    const changed = saved?.userTable?.find(item => item.id === user.id)?.customPassword
    return changed ? { ...user, password: changed } : user
  })
}

// パスワードを変える。変えられたら { data }、変えられなければ { error } を返す
export function changePassword(data, defaults, userId, currentInput, nextInput) {
  const user = data.userTable.find(item => item.id === userId)
  const current = usersWithPasswords(defaults, data).find(item => item.id === userId)?.password
  if (!user || current === undefined) return { error: '口座が見つかりませんでした。' }
  if (currentInput !== current) return { error: '今のパスワードが違います。' }
  if (!PASSWORD_PATTERN.test(nextInput)) {
    return { error: `新しいパスワードは数字${PASSWORD_LENGTH}桁で入力してください。` }
  }
  if (nextInput === current) return { error: '今のパスワードと違うものにしてください。' }
  return {
    data: {
      ...data,
      userTable: data.userTable.map(item => (item === user ? { ...item, customPassword: nextInput } : item)),
    },
  }
}
