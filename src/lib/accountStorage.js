import { restoreAccounts } from './recipients.js'

export function loadDemoAccounts(storage, key, defaults) {
  const raw = storage.getItem(key)
  if (!raw) return defaults

  let data
  try {
    data = restoreAccounts(JSON.parse(raw), defaults.userTable)
  } catch {
    // 従来どおり、壊れた保存データは初期値で表示する。
    return defaults
  }

  // 旧データのデモ口座だけを一度そろえる。以降の送金・入金は維持する。
  if ((data.demoBalanceVersion ?? 0) >= defaults.demoBalanceVersion) return data
  const balances = new Map(defaults.userTable.map(user => [user.id, user.zandaka]))
  const updated = {
    ...data,
    demoBalanceVersion: defaults.demoBalanceVersion,
    userTable: data.userTable.map(user => balances.has(user.id)
      ? { ...user, zandaka: balances.get(user.id) }
      : user),
  }
  // 残高と適用済みの印を同時に保存し、履歴・請求には手を加えない。
  storage.setItem(key, JSON.stringify(updated))
  return updated
}
