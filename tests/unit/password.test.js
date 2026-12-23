import test from 'node:test'
import assert from 'node:assert/strict'
import { changePassword, usersWithPasswords } from '../../src/lib/password.js'

const defaults = [{ id: '1', password: '1' }, { id: '2', password: '2' }]
const data = () => ({ userTable: [{ id: '1', zandaka: 100 }, { id: '2', zandaka: 100 }], history: [] })

test('今のパスワードが合っていれば変えられ、ログイン用の一覧も新しいパスワードになる', () => {
  const { data: next, error } = changePassword(data(), defaults, '1', '1', '7')
  assert.equal(error, undefined)
  assert.equal(next.userTable[0].customPassword, '7')
  const users = usersWithPasswords(defaults, next)
  assert.equal(users[0].password, '7')
  // ほかの人はそのまま
  assert.equal(users[1].password, '2')
})

test('変えたあとは、新しいパスワードが「今のパスワード」になる', () => {
  const once = changePassword(data(), defaults, '1', '1', '7').data
  assert.equal(changePassword(once, defaults, '1', '1', '8').error, '今のパスワードが違います。')
  assert.equal(changePassword(once, defaults, '1', '7', '8').data.userTable[0].customPassword, '8')
})

test('今のパスワードの間違い・形の違い・同じパスワードは変えられない', () => {
  assert.equal(changePassword(data(), defaults, '1', '9', '7').error, '今のパスワードが違います。')
  assert.equal(changePassword(data(), defaults, '1', '1', '').error, '新しいパスワードは数字1桁で入力してください。')
  assert.equal(changePassword(data(), defaults, '1', '1', '12').error, '新しいパスワードは数字1桁で入力してください。')
  assert.equal(changePassword(data(), defaults, '1', '1', 'a').error, '新しいパスワードは数字1桁で入力してください。')
  assert.equal(changePassword(data(), defaults, '1', '1', '1').error, '今のパスワードと違うものにしてください。')
})

test('保存データがまだないときは、db.json のパスワードのまま', () => {
  assert.deepEqual(usersWithPasswords(defaults, null), defaults)
})
