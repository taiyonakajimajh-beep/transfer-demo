import test from 'node:test'
import assert from 'node:assert/strict'
import { TRANSFER_LIMIT, MESSAGE_LIMIT } from '../../src/lib/limits.js'
import { transfer } from '../../src/lib/payment.js'
import { sendRequest } from '../../src/lib/directRequest.js'
import { createRequestLink } from '../../src/lib/createRequestLink.js'

const base = 'http://localhost:5173/'

// 送る人（1）の残高は上限より十分多くしておく。
// こうすると、止まったときに「残高不足」ではなく「上限」で止まったとわかる
const data = () => ({
  userTable: [
    { id: '1', name: '青山 そら', zandaka: TRANSFER_LIMIT * 10 },
    { id: '2', name: '桜井 花', zandaka: 0 },
  ],
  history: [],
  requests: [],
})

// ちょうど上限の長さのメッセージと、1文字だけ多いメッセージ
const messageAtLimit = 'あ'.repeat(MESSAGE_LIMIT)
const messageOverLimit = 'あ'.repeat(MESSAGE_LIMIT + 1)

test('送金は上限額ちょうどなら送れて、1円でも超えると止まる', () => {
  const sent = transfer(data(), '1', '2', TRANSFER_LIMIT)
  assert.notEqual(sent, null)
  assert.equal(sent.userTable.find(user => user.id === '1').zandaka, TRANSFER_LIMIT * 10 - TRANSFER_LIMIT)
  assert.equal(sent.userTable.find(user => user.id === '2').zandaka, TRANSFER_LIMIT)

  assert.equal(transfer(data(), '1', '2', TRANSFER_LIMIT + 1), null)
})

test('送金のメッセージは上限の文字数ちょうどなら送れて、1文字でも超えると止まる', () => {
  assert.notEqual(transfer(data(), '1', '2', 1000, null, messageAtLimit), null)
  assert.equal(transfer(data(), '1', '2', 1000, null, messageOverLimit), null)
})

test('相手を指定した請求は、メッセージが上限の文字数を超えると止まる', () => {
  // 比べるため、上限ちょうどなら送れることも確かめる
  assert.notEqual(sendRequest(data(), { requesterId: '1', toId: '2', amount: '1000', message: messageAtLimit }, base), null)
  // 金額やメッセージが正しくないときは、null ではなくエラーで止まる（directRequest.js の説明どおり）
  assert.throws(() => sendRequest(data(), { requesterId: '1', toId: '2', amount: '1000', message: messageOverLimit }, base))
})

test('請求リンクは、メッセージが上限の文字数を超えると作れない', () => {
  // 比べるため、上限ちょうどなら作れることも確かめる
  assert.doesNotThrow(() => createRequestLink({ amount: '1000', message: messageAtLimit, requesterId: '1' }, base))
  assert.throws(() => createRequestLink({ amount: '1000', message: messageOverLimit, requesterId: '1' }, base))
})
