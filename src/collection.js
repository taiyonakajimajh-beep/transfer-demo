import { requestStatusFor } from './payment.js'

// 保存直前に請求者と対象者の状態を照合。更新は元の請求1件だけに限定する。
export function updateCollection(data, ownerId, requestId, action, ids, now = Date.now()) {
  if (!Array.isArray(ids) || !ids.length || new Set(ids).size !== ids.length) return null
  const status = requestStatusFor(data, ownerId).find(r => r.requestId === requestId)
  if (!status || !['split', 'each'].includes(status.group?.mode) ||
      !ids.every(id => status.unpaidIds.includes(id))) return null

  let changes
  if (action === 'complete' && status.group.mode === 'split') {
    // 手動終了は残り全員が対象。確認中に誰かが支払っていた場合も再確認を求める。
    if (ids.length !== status.unpaidIds.length) return null
    changes = { completedIds: [...ids], endedAt: new Date(now).toISOString() }
  } else if (action === 'remind') {
    const reminders = { ...status.reminders }
    for (const id of ids) reminders[id] = new Date(now).toISOString()
    changes = { reminders }
  } else return null

  return {
    ...data,
    requests: data.requests.map(item => item.requestId === requestId ? { ...item, ...changes } : item),
  }
}
