// アプリ全体を画面として動かし、利用者と同じ操作で確かめる結合テスト
// ボタンや入力欄は、クラス名や id ではなく「画面に出る文字やラベル」で探す
import './browserStubs.js'
import { afterEach, beforeEach, expect, test } from 'vitest'
import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from '../../src/App.jsx'
import db from '../../src/db.json'
import { formatAmount } from '../../src/lib/format.js'

// 待ちがあるテストのタイムアウト（ミリ秒）
const SLOW_TEST = 15000

const firstUser = db.userTable[0]

// 各テストの前に、保存データと画面の場所（#...）を空にする
beforeEach(() => {
  localStorage.clear()
  sessionStorage.clear()
  window.location.hash = ''
})

// 各テストの後に、表示した画面を片付ける
afterEach(() => {
  cleanup()
})

// アプリを表示して、操作する準備をする
function openApp() {
  const user = userEvent.setup()
  render(<App />)
  return user
}

// 口座番号とパスワードを入れて「ログイン」を押す
async function login(user, accountNumber, password) {
  await user.type(screen.getByLabelText('口座番号'), accountNumber)
  await user.type(screen.getByLabelText('パスワード'), password)
  await user.click(screen.getByRole('button', { name: 'ログイン' }))
}

test('ログインして送金すると、残高が送金した分だけ減る', async () => {
  const user = openApp()
  const recipient = db.userTable.find(person => person.id === firstUser.recipientIds[0])
  const amount = 1200

  await login(user, firstUser.kozaBango, firstUser.password)

  // トップ画面 →「送金する」→ 送金相手を選ぶ
  await user.click(await screen.findByRole('button', { name: '送金する' }))
  await user.click(await screen.findByRole('link', { name: new RegExp(recipient.name) }))

  // 金額を入れて「送金内容を確認する」
  await user.type(await screen.findByLabelText('送金金額'), String(amount))
  await user.click(screen.getByRole('button', { name: '送金内容を確認する' }))

  // 確認画面で「送金する」。確定まで5秒の取り消し待ちがあるので、最大8秒待つ
  await user.click(await screen.findByRole('button', { name: '送金する' }))
  await screen.findByRole('heading', { name: '送金しました' }, { timeout: 8000 })

  // トップ画面へ戻り、残高が（もとの残高 − 送金額）になっていることを確かめる
  await user.click(screen.getByRole('button', { name: 'トップ画面へ戻る' }))
  const balance = await screen.findByRole('region', { name: '預金残高' })
  expect(within(balance).getByText(formatAmount(firstUser.zandaka - amount))).toBeTruthy()
}, SLOW_TEST)

test('設定メニューからログアウトすると、ログイン画面に戻る', async () => {
  const user = openApp()
  await login(user, firstUser.kozaBango, firstUser.password)

  // 歯車（設定）→「ログアウト」
  await user.click(await screen.findByRole('button', { name: '設定' }))
  await user.click(screen.getByRole('menuitem', { name: 'ログアウト' }))

  // 確認で「ログアウトする」
  const dialog = await screen.findByRole('alertdialog', { name: 'ログアウトしますか？' })
  await user.click(within(dialog).getByRole('button', { name: 'ログアウトする' }))

  expect(await screen.findByRole('heading', { name: 'ログイン' })).toBeTruthy()
  expect(screen.getByLabelText('口座番号')).toBeTruthy()
})

test('パスワードを5回間違えると、その口座がロックされたことが画面に出る', async () => {
  const user = openApp()
  // 正しいパスワード以外の数字1桁
  const wrongPassword = firstUser.password === '9' ? '8' : '9'

  await user.type(screen.getByLabelText('口座番号'), firstUser.kozaBango)
  for (let i = 0; i < 5; i++) {
    // 間違えるたびにパスワード欄は空に戻るので、毎回入れ直す
    await user.type(screen.getByLabelText('パスワード'), wrongPassword)
    await user.click(screen.getByRole('button', { name: 'ログイン' }))
  }

  expect(await screen.findByText(/この口座はロックされています/)).toBeTruthy()
})

test('保存された口座データが壊れていても、アプリが開いてログインできる', async () => {
  localStorage.setItem('transfer-demo.accounts.v1', 'でたらめ{{{not json')
  const user = openApp()

  await login(user, firstUser.kozaBango, firstUser.password)

  // ログインできれば、トップ画面に預金残高が出る
  expect(await screen.findByRole('region', { name: '預金残高' })).toBeTruthy()
})
