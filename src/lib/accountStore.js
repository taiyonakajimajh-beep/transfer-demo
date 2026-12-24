// 口座データ（userTable・取引・請求）の保存と読み込みをまとめたもの。
// 画面（App.jsx）はここを通してだけ localStorage に触る。
// キーの名前は保存済みのデータと共通なので変えないこと。
import db from '../db.json'
import { restoreAccounts } from './recipients.js'

export const STORAGE_KEY = 'transfer-demo.accounts.v1'

// ログイン中のユーザーIDを、タブごとに保存するキー
export const SESSION_KEY = 'transfer-demo.activeUser'

// 保存データを読む。
// - 保存の機能そのものが使えない（ブラウザの設定など）ときは null（読み込めない画面を出す）
// - 何も保存されていないとき、または中身が壊れているときは db.json の初期データ
export function readAccounts() {
  let saved
  try {
    saved = localStorage.getItem(STORAGE_KEY)
  } catch {
    return null
  }
  if (!saved) return db
  try {
    return restoreAccounts(JSON.parse(saved), db.userTable)
  } catch {
    return db
  }
}

// 保存データを書く（保存領域がいっぱいなどで失敗したときは例外がそのまま投げられる）
export function writeAccounts(next) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
}

// 同じブラウザの複数タブで請求を開いたり確定したりする処理を順番に行う。
// ロックを取得してから最新データを読み直す。
export async function withRequestLock(action) {
  if (!navigator.locks) return action()
  return navigator.locks.request(STORAGE_KEY, action)
}
