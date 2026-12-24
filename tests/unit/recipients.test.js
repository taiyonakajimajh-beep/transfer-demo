import test from 'node:test'
import assert from 'node:assert/strict'
import db from '../../src/db.json' with { type: 'json' }
import { restoreAccounts, addRecipient, findRecipient } from '../../src/lib/recipients.js'

test('既存データの残高、請求、履歴を維持して3口座を追加する', () => {
  const old = {
    userTable: db.userTable.slice(0, 4).map(({ recipientIds, ...user }) => ({ ...user, zandaka: 123 })),
    history: [{ id: 42 }],
    requests: [{ requestId: 'saved' }],
  }
  const data = restoreAccounts(old, db.userTable)
  assert.equal(data.userTable.length, 7)
  assert.equal(data.userTable[0].zandaka, 123)
  assert.deepEqual(data.userTable[0].recipientIds, ['2', '3', '4'])
  assert.deepEqual(data.history, old.history)
  assert.deepEqual(data.requests, old.requests)
  assert.deepEqual(restoreAccounts(data, db.userTable), data)
})

test('本人、未知の口座、桁数の誤りを拒否し、登録済みを区別する', () => {
  const lookup = number => findRecipient(db.userTable, db.userTable[0], number)
  for (const number of ['0123456', '0000000', '123456', '12345678']) assert.ok(lookup(number).error)
  assert.equal(lookup('0234567').registered, true)
  assert.equal(lookup('1234567').registered, false)
  assert.equal(addRecipient(db, '1', '1'), null)
  assert.equal(addRecipient(db, '1', '99'), null)
})

test('自分の口座を探したときの文言は、送金か請求かで変わる', () => {
  const own = db.userTable[0].kozaBango
  assert.equal(findRecipient(db.userTable, db.userTable[0], own).error, '自分の口座には送金できません。')
  assert.equal(findRecipient(db.userTable, db.userTable[0], own, 'request').error, '自分の口座には請求できません。')
})

test('送金先はユーザー別に保存し、再登録しても重複しない', () => {
  const data = addRecipient(db, '1', '5')
  assert.deepEqual(data.userTable[0].recipientIds, ['2', '3', '4', '5'])
  assert.equal(addRecipient(data, '1', '5'), data)
  assert.deepEqual(data.userTable.slice(1), db.userTable.slice(1))
  assert.deepEqual(restoreAccounts(data, db.userTable), data)
})
