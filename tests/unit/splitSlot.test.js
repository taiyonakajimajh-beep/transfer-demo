import test from 'node:test'
import assert from 'node:assert/strict'
import { slotPlan, drawIndex, slotShares, shareSum } from '../../src/lib/splitSlot.js'
import { createGroup, groupPayment } from '../../src/lib/groupRequest.js'
import { receivedRequestsFor, transfer, requestStatusFor } from '../../src/lib/payment.js'
import { updateCollection } from '../../src/lib/collection.js'
import { notificationsFor } from '../../src/lib/notifications.js'
import { startSlotSound } from '../../src/lib/slotSound.js'

const ids = ['b','c','d','e']
const data = { userTable: ['a', ...ids].map(id => ({ id, zandaka: 10000 })), history: [] }
const draft = {mode:'split', ids, message:'ごはん', input:'12800', winnerId:'b'}

test('100円単位で基本額をそろえ、余りは1人だけに加算', () => {
  assert.deepEqual(slotPlan(12800,5), {base:2500,remainder:300})
  assert.deepEqual(slotShares(12800,'a',ids,true,'b').amounts, {a:2500,b:2800,c:2500,d:2500,e:2500})
  assert.equal(slotShares(12835,'a',ids,true,'c').amounts.c,2835)
  assert.equal(slotShares(10003,'a',ids,true,'a').mine,2003)
  assert.equal(slotShares(249600,'a',ids,true,'a').mine,50000)
  for (const t of [12500,0,499,249601,250001]) assert.equal(slotPlan(t,5),null)
})

test('人数と金額を変えても合計一致・増額は必ず1人・基本額は最大の100円単位', () => {
  for (let n=2;n<=14;n++) {
    const pool=Array.from({length:n},(_,i)=>String(i))
    for(let t=n*100;t<10000;t+=13) {
      const p=slotPlan(t,n)
      if(!p) continue
      const winner=pool[drawIndex(n)]
      const result=slotShares(t,'0',pool.slice(1),true,winner)
      const amounts=Object.values(result.amounts)
      assert.equal(amounts.filter(v=>v!==p.base).length,1)
      assert.equal(result.amounts[winner],p.base+p.remainder)
      assert.equal(p.base%100,0)
      assert.ok((p.base+100)*n>t)
      assert.equal(result.mine+result.target,t)
      assert.equal(amounts.reduce((a,b)=>a+b),t)
    }
  }
})

test('抽選対象外の人や一括請求への混入を拒否する', () => {
  for(const winnerId of ['x',null,['a','b']]) {
    assert.throws(()=>createGroup(data,'a',{...draft,winnerId}))
  }
  assert.throws(()=>createGroup(data,'a',{...draft,mode:'each'}))
  assert.throws(()=>createGroup(data,'a',{...draft,input:'10300',includeSelf:false,winnerId:'a'}))
  const item = createGroup(data,'a',{...draft,input:'10300',includeSelf:false}).requests[0]
  assert.equal(item.group.mine,0)
  assert.equal(shareSum(item,ids),10300)
})

test('通知・再請求・支払い・手動終了の金額が一致。抽選だけでは送金しない',()=>{
  const start=createGroup(data,'a',draft,100)
  const id=start.requests[0].requestId
  assert.equal(start.history.length,0)
  assert.equal(start.userTable[1].zandaka,10000)
  assert.equal(receivedRequestsFor(start,'d')[0].amount,2500)
  const bill=groupPayment(start,'b',id)
  assert.equal(bill.amount,2800)
  assert.equal(transfer(start,'b','a',2500,{...bill,amount:2500}),null)
  const paid=transfer(start,'c','a',2500,groupPayment(start,'c',id))
  assert.equal(transfer(paid,'c','a',2500,groupPayment(start,'c',id)),null)
  const [status]=requestStatusFor(paid,'a')
  assert.equal(shareSum(status,status.unpaidIds),7800)
  const reminded=updateCollection(paid,'a',id,'remind',['b','e'])
  assert.equal(receivedRequestsFor(reminded,'b')[0].amount,2800)
  assert.equal(receivedRequestsFor(reminded,'e')[0].amount,2500)
  const ended=updateCollection(reminded,'a',id,'complete',status.unpaidIds)
  assert.equal(groupPayment(ended,'b',id),null)
  assert.ok(notificationsFor(ended,'a').some(n=>n.body?.includes('7,800円')))
  assert.equal(transfer(reminded,'b','a',2800,bill).userTable[1].zandaka,7200)
})

test('音声のない環境でも処理を継続できる',()=>{
  assert.equal(startSlotSound(),null)
})
