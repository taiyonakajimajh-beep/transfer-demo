import { createRequestLink } from './createRequestLink.js'
import { parseRequest, recordRequest } from './payment.js'

// 相手を指定して請求を送る
// 請求リンクと同じ形で請求を作って記録し、宛先（toId）を付ける。
// 宛先 toId は、通知の仕組み（別担当）で「誰に届いた請求か」を調べるのに使える。
// 宛先の人は「リンクを開いた人（receivedBy）」にも入れて、請求状況の画面で未払いとして見えるようにする。
// 金額やメッセージが正しくないときは createRequestLink がエラーを投げる。相手が不正なら null を返す。
export function sendRequest(data, { requesterId, toId, amount, message = '' }, baseUrl) {
  if (!toId || toId === requesterId || !data.userTable.some(user => user.id === toId)) return null

  const link = createRequestLink({ amount, message, requesterId }, baseUrl)
  const request = parseRequest(new URL(link).hash, data.userTable)
  if (!request) return null

  const recorded = recordRequest(data, request, requesterId)
  return {
    ...recorded,
    requests: recorded.requests.map(item =>
      item.requestId === request.requestId
        ? { ...item, toId, receivedBy: [...new Set([...item.receivedBy, toId])] }
        : item
    ),
  }
}
