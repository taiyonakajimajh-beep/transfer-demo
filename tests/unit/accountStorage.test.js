import test from 'node:test'
import assert from 'node:assert/strict'
import db from '../../src/db.json' with { type: 'json' }
import { loadDemoAccounts } from '../../src/lib/accountStorage.js'
import { transfer } from '../../src/lib/payment.js'

const key = 'transfer-demo.accounts.v1'

function browser(initial) {
  let raw = JSON.stringify(initial)
  let writes = 0
  const storage = {
    getItem(k) { assert.equal(k, key); return raw ?? null },
    setItem(k, value) { assert.equal(k, key); raw = value; writes++ },
  }
  return {
    read: () => loadDemoAccounts(storage, key, db),
    save: data => storage.setItem(key, JSON.stringify(data)),
    stored: () => JSON.parse(raw),
    writes: () => writes,
  }
}

function checkBalances(data) {
  assert.deepEqual(data.userTable.map(user => user.zandaka), Array(7).fill(100000))
}

test('新規ブラウザでは7口座が各10万円で、初回送金後の残高も維持する', () => {
  const tab = browser()
  const initial = tab.read()
  checkBalances(initial)
  assert.equal(tab.writes(), 0)
  const sent = transfer(initial, '1', '2', 125)
  tab.save(sent)
  assert.deepEqual(tab.read(), sent)
  assert.equal(tab.writes(), 1)
})

test('旧データを一度だけ更新し、請求・履歴・パスワード・画像・登録相手と以後の送金を残す', () => {
  const old = {
    userTable: db.userTable.map((user, i) => ({
      ...user, zandaka: i * 30000, iconImage: 'demo', password: '7', recipientIds: [],
    })),
    history: [{ id: 10, amount: 2000 }],
    requests: [{ requestId: 'group:1:100', receivedBy: ['2'], amount: 3500 }],
  }
  const tab = browser(old)
  const updated = tab.read()
  checkBalances(updated)
  assert.deepEqual(tab.stored(), {
    ...old,
    demoBalanceVersion: db.demoBalanceVersion,
    userTable: old.userTable.map(user => ({ ...user, zandaka: 100000 })),
  })
  assert.deepEqual(tab.read(), updated)
  assert.equal(tab.writes(), 1)
  const sent = transfer(updated, '1', '2', 125)
  tab.save(sent)
  const again = tab.read()
  assert.deepEqual(again.userTable.slice(0, 2).map(user => user.zandaka), [99875, 100125])
  assert.deepEqual(again, sent)
  assert.equal(tab.writes(), 2)
})

test('4口座だった環境も7口座になる。保存エラーでは履歴を消さずにエラーを返す', () => {
  const old = { userTable: db.userTable.slice(0, 4), history: [{ id: 9 }] }
  checkBalances(browser(old).read())
  const full = {
    getItem: () => JSON.stringify(old),
    setItem() { throw new Error('容量不足') },
  }
  assert.throws(() => loadDemoAccounts(full, key, db), /容量不足/)
})
