import { useEffect, useState } from 'react'
import TopScreen from './pages/TopScreen.jsx'
import SendPage from './pages/SendPage.jsx'
import RequestPage from './pages/RequestPage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import PaymentPage from './pages/PaymentPage.jsx'

import IconSelectPage from './pages/IconSelectPage.jsx'
import HistoryPage from './pages/HistoryPage.jsx'
import NotificationsPage from './pages/NotificationsPage.jsx'
import RequestChoicePage from './pages/RequestChoicePage.jsx'
import DirectRequestPage from './pages/DirectRequestPage.jsx'
import { sendRequest } from './lib/directRequest.js'
import GroupRequestPage from './pages/GroupRequestPage.jsx'
import { updateCollection } from './lib/collection.js'
import { createGroup, groupPayment, cancelBatchRequest, batchCancelled, manuallyClosed } from './lib/groupRequest.js'
import { countUnread, notificationsFor, readSeenIds, saveSeenIds, visibleUnpaidRequests, hiddenBatchRequests, dismissRequest, inboxKey, readDeletedIds, saveDeletedIds, withoutDeleted } from './lib/notifications.js'
import db from './db.json'
import { useI18n } from './i18n/useI18n.js'
import { addRecipient, restoreAccounts } from './lib/recipients.js'
import { changePassword, usersWithPasswords } from './lib/password.js'
import PasswordChangePage from './pages/PasswordChangePage.jsx'
import { historyFor, parseRequest, paymentFor, recordRequest, requestStatusFor, transfer } from './lib/payment.js'
import { requestHash } from './lib/createRequestLink.js'
import { cancelRequest, hideRequest, isCancelled, requestCompletion } from './lib/requestStatus.js'

const storageKey = 'transfer-demo.accounts.v1'

// ログイン中のユーザーIDを、タブごとに保存するキー
const sessionKey = 'transfer-demo.activeUser'

function readAccounts() {
  let saved
  try {
    saved = localStorage.getItem(storageKey)
  } catch {
    // 保存の機能そのものが使えない（ブラウザの設定など）ときは、読み込めない画面を出す
    return null
  }
  if (!saved) return db
  try {
    return restoreAccounts(JSON.parse(saved), db.userTable)
  } catch {
    // 保存はできるが中身が壊れているときは、db.json の初期データから始める
    return db
  }
}

// 同じブラウザの複数タブで請求を開いたり確定したりする処理を順番に行う。
// ロックを取得してから最新データを読み直す。保存形式は従来と共通。
async function withRequestLock(action) {
  if (!navigator.locks) return action()
  return navigator.locks.request(storageKey, action)
}

export default function App() {
  const { t } = useI18n()
  const [accounts, setAccounts] = useState(readAccounts)
  const [currentPage, setCurrentPage] = useState('home')
  const [requestPartner, setRequestPartner] = useState(null)
  const [hash, setHash] = useState(window.location.hash)
  // ログイン中のユーザーのID（未ログインなら null）
  const [activeId, setActiveId] = useState(() => sessionStorage.getItem(sessionKey))
  // 既読・削除の状態はブラウザに保存し、変更時に一覧とベルを更新する。
  const [, setInboxVersion] = useState(0)

  const groupId = hash.startsWith('#request?group=')
    ? new URLSearchParams(hash.slice(9)).get('group') : null
  const request = accounts && (groupId !== null
    ? groupPayment(accounts, activeId, groupId)
    // 請求リンクは、保存してある請求の記録と照らし合わせて読む（書き換えたリンクでは支払えない）
    : parseRequest(hash, accounts.userTable, accounts.requests ?? []))

  // 保存データを localStorage と画面の両方に反映する
  function save(next) {
    localStorage.setItem(storageKey, JSON.stringify(next))
    setAccounts(next)
  }

  useEffect(() => {
    if (!request || !activeId || groupId !== null) return
    let active = true
    withRequestLock(() => {
      if (!active || window.location.hash !== hash) return
      const data = readAccounts()
      if (!data?.userTable.some(user => user.id === activeId)) return
      const next = recordRequest(data, request, activeId)
      if (next !== data) save(next)
      else setAccounts(data)
    }).catch(() => {
      if (active) setAccounts(null)
    })
    return () => { active = false }
  }, [hash, request?.requestId, activeId, groupId])

  useEffect(() => {
    const navigate = () => setHash(window.location.hash)
    const refresh = () => setAccounts(readAccounts())
    window.addEventListener('hashchange', navigate)
    window.addEventListener('storage', refresh)
    window.addEventListener('pageshow', refresh)
    return () => {
      window.removeEventListener('hashchange', navigate)
      window.removeEventListener('storage', refresh)
      window.removeEventListener('pageshow', refresh)
    }
  }, [])

  if (!accounts) {
    return <main className="home" role="alert">{t('loadFailed')}</main>
  }
  const { userTable } = accounts
  const currentUser = userTable.find(user => user.id === activeId)

  // 未ログインのときはログイン画面（請求リンクから来た場合も、ログイン後に支払い画面へ進む）
  if (!currentUser) {
    return (
      <LoginPage
        // パスワードは db.json のもの。パスワード変更で変えた人は、変えたパスワード（保存データ）と照らし合わせる
        users={usersWithPasswords(db.userTable, accounts)}
        onLogin={(userId) => {
          sessionStorage.setItem(sessionKey, userId)
          setActiveId(userId)
          setCurrentPage('home')
        }}
      />
    )
  }

  const history = historyFor(accounts, currentUser.id)

  function handleAddRecipient(id) {
    try {
      const next = addRecipient(readAccounts(), currentUser.id, id)
      if (!next) return false
      save(next)
      return true
    } catch {
      return false
    }
  }

  function handleTransfer(partnerId, amount, request, message = '') {
    try {
      const next = transfer(readAccounts(), currentUser.id, partnerId, amount, request, message)
      if (!next) return false
      save(next)
      return true
    } catch {
      return false
    }
  }

  async function handlePayment(partnerId, amount, bill) {
    try {
      return await withRequestLock(() => {
        if (document.hidden || window.location.hash !== hash) return false
        // 5秒間の確認中に別の人が支払っていた場合も、transfer で拒否する。
        const success = handleTransfer(partnerId, amount, bill)
        if (!success) setAccounts(readAccounts())
        return success
      })
    } catch {
      return false
    }
  }

  // 請求リンクを作成したら、その請求を記録し、相手に送るリンク（合言葉だけのもの）を返す
  // 記録できなかったときは null を返す
  function handleCreateRequest(link) {
    const created = parseRequest(new URL(link).hash, userTable)
    const data = readAccounts()
    if (!created || !data) return null
    // 取引履歴から相手を選んで請求した場合は、その人を宛先として記録する
    const next = recordRequest(data, { ...created, toId: requestPartner?.id ?? null }, currentUser.id)
    if (next !== data) save(next)
    const saved = (next.requests ?? []).find(item => item.requestId === created.requestId)
    if (!saved) return null
    return window.location.origin + window.location.pathname + requestHash(saved)
  }

  // 相手を指定して請求を送る（送れたら null、送れなければエラーの文言を返す）
  function handleSendRequest(toId, amount, message) {
    try {
      const next = sendRequest(readAccounts(), { requesterId: currentUser.id, toId, amount, message }, window.location.href)
      if (!next) return '請求を送れませんでした。相手を選び直してください。'
      save(next)
      return null
    } catch (error) {
      return error.message
    }
  }

  // ログイン中のユーザーのアイコン画像を変更して保存する（iconId が null なら文字のアイコンに戻す）
  // 自分で追加した写真の一覧（photos）は iconPhotos に保存する。ほかのアイコンに切り替えても写真は残り、あとで選び直せる
  // 保存できたら true、できなかったら false を返す
  function handleChangeIcon(iconId, photos = null) {
    try {
      const saved = readAccounts()
      const next = {
        ...saved,
        userTable: saved.userTable.map(user => {
          if (user.id !== currentUser.id) return user
          // 以前の「写真1枚だけ」の保存（iconPhoto）は使わなくなったので消す
          const { iconImage: _, iconPhoto: __, ...rest } = user
          const withPhotos = photos ? { ...rest, iconPhotos: photos } : rest
          return iconId ? { ...withPhotos, iconImage: iconId } : withPhotos
        }),
      }
      localStorage.setItem(storageKey, JSON.stringify(next))
      setAccounts(next)
      return true
    } catch {
      // ブラウザの保存領域がいっぱいなどで保存できなかった
      return false
    }
  }

  if (hash.startsWith('#request')) {
    const groupItem = groupId ? accounts.requests?.find(r => r.requestId === groupId) : null
    return (
      <PaymentPage
        key={hash}
        request={request}
        payer={currentUser}
        requester={userTable.find(user => user.id === request?.requesterId)}
        paid={request && paymentFor(accounts, request.requestId, currentUser.id)}
        declined={batchCancelled(groupItem, currentUser.id)}
        completed={manuallyClosed(groupItem, currentUser.id)}
        cancelled={isCancelled(accounts, groupId ?? request?.requestId)}
        onPay={handlePayment}
        onHome={() => {
          window.location.hash = ''
          setCurrentPage('home')
        }}
      />
    )
  }

  // 送金画面・請求画面へ移る
  // 請求は、相手の指定なしなら「請求方法を選ぶ」画面へ、
  // 取引履歴などから相手を指定したときは「相手を指定して請求」画面へ（その相手を選んだ状態で）進む
  const goToSend = () => setCurrentPage('send')
  const goToRequest = (partner = null) => {
    setRequestPartner(partner)
    setCurrentPage(partner ? 'requestDirect' : 'requestChoice')
  }

  // お知らせ（請求が届いたときなど）と未読の数
  const myRequests = requestStatusFor(accounts, currentUser.id)
  // 作られるお知らせ全部と、そこから「既読を削除」で消したものを除いた、画面に出すお知らせ
  const allNotifications = notificationsFor(accounts, currentUser.id, myRequests)
  const notifications = withoutDeleted(allNotifications, readDeletedIds(currentUser.id))
  const seenIds = readSeenIds(currentUser.id)
  const unreadCount = countUnread(notifications, seenIds)
  const unpaidRequests = visibleUnpaidRequests(accounts, currentUser.id)

  // 押したお知らせ（id の配列）を既読にする
  // 今お知らせに出ていない古い既読の記録は、このとき一緒に片付ける（記録が増え続けないように）
  function markAsRead(ids) {
    saveSeenIds(currentUser.id, ids, allNotifications.map(item => item.id))
    setInboxVersion(v => v + 1)
  }

  // 既読のお知らせをまとめて一覧から消す（表示だけ。取引履歴や請求の記録は消さない）
  function deleteReadNotifications() {
    const readIds = notifications.filter(item => seenIds.includes(item.id)).map(item => item.id)
    const saved = saveDeletedIds(currentUser.id, readIds, allNotifications.map(item => item.id))
    setInboxVersion(v => v + 1)
    return saved
  }

  // お知らせのゴミ箱で一括請求を断る操作だけを、支払いと同じロックで処理する。
  async function handleDismiss(item) {
    if (item.group?.mode !== 'each') {
      if (!dismissRequest(currentUser.id, inboxKey(item))) return false
      setInboxVersion(v => v + 1)
      return true
    }
    try {
      return await withRequestLock(() => {
        const data = readAccounts()
        const next = cancelBatchRequest(data, currentUser.id, item.requestId)
        if (!next) {
          if (data) setAccounts(data)
          return false
        }
        save(next)
        return true
      })
    } catch {
      return false
    }
  }

  async function handleCollection(requestId, action, ids) {
    try {
      return await withRequestLock(() => {
        const data = readAccounts()
        if (!data) return '保存データを読み込めません。'
        const next = updateCollection(data, currentUser.id, requestId, action, ids)
        if (!next) {
          setAccounts(data)
          return '請求状況が変わりました。未払いの人を選び直してください。'
        }
        save(next)
        return null
      })
    } catch {
      return '保存できませんでした。もう一度お試しください。'
    }
  }

  if (currentPage === 'notifications') {
    return (
      <NotificationsPage
        requests={unpaidRequests}
        hiddenBatches={hiddenBatchRequests(accounts, currentUser.id)}
        onDismiss={handleDismiss}
        onCollection={handleCollection}
        myRequests={myRequests.filter(item => !item.hidden && !requestCompletion(item))}
        onHideRequest={(requestId) => {
          const data = readAccounts()
          const next = data && hideRequest(data, requestId, currentUser.id)
          if (next && next !== data) save(next)
        }}
        // 支払われていない請求を取り消す（以後リンクからは支払えない）
        onCancelRequest={(requestId) => {
          const data = readAccounts()
          const next = data && cancelRequest(data, requestId, currentUser.id)
          if (next && next !== data) save(next)
        }}
        users={userTable}
        notifications={notifications}
        seenIds={seenIds}
        onRead={(id) => markAsRead([id])}
        onReadAll={() => markAsRead(notifications.map(item => item.id))}
        onDeleteRead={deleteReadNotifications}
        onBack={() => setCurrentPage('home')}
      />
    )
  }

  if (currentPage === 'history') {
    return (
      <HistoryPage
        user={currentUser}
        users={userTable}
        history={history}
        onGoToSend={goToSend}
        onGoToRequest={goToRequest}
        onBack={() => setCurrentPage('home')}
      />
    )
  }

  // パスワード変更（設定メニューから）
  if (currentPage === 'password') {
    return (
      <PasswordChangePage
        onSubmit={(current, next) => {
          const data = readAccounts()
          if (!data) return '口座を読み込めませんでした。'
          const result = changePassword(data, db.userTable, currentUser.id, current, next)
          if (result.error) return result.error
          try {
            save(result.data)
            return null
          } catch {
            return 'パスワードを保存できませんでした。もう一度お試しください。'
          }
        }}
        onBack={() => setCurrentPage('home')}
      />
    )
  }

  if (currentPage === 'icon') {
    return (
      <IconSelectPage
        user={currentUser}
        onSelect={handleChangeIcon}
        onBack={() => setCurrentPage('home')}
      />
    )
  }

  if (currentPage === 'requestGroup') {
    return (
      <GroupRequestPage
        owner={currentUser}
        users={userTable}
        onSend={draft => {
          try {
            const data = readAccounts()
            if (!data) return '口座を読み込めませんでした。'
            const next = createGroup(data, currentUser.id, draft)
            save(next)
            return null
          } catch (error) {
            return error.message || '請求を保存できませんでした。'
          }
        }}
        onBack={() => setCurrentPage('requestChoice')}
        onStatus={() => setCurrentPage('notifications')}
        onHome={() => setCurrentPage('home')}
      />
    )
  }

  if (currentPage === 'requestChoice') {
    return (
      <RequestChoicePage
        onGroup={() => setCurrentPage('requestGroup')}
        onDirect={() => {
          setRequestPartner(null)
          setCurrentPage('requestDirect')
        }}
        onLink={() => {
          setRequestPartner(null)
          setCurrentPage('request')
        }}
        onBack={() => setCurrentPage('home')}
      />
    )
  }

  if (currentPage === 'requestDirect') {
    // 選べる相手は、ログイン中のユーザーが登録している送金先
    const candidates = (currentUser.recipientIds ?? [])
      .map(id => userTable.find(user => user.id === id))
      .filter(Boolean)
    return (
            <DirectRequestPage
        candidates={candidates}
        users={userTable}
        owner={currentUser}
        onAddRecipient={handleAddRecipient}
        initialPartner={requestPartner}
        onSend={handleSendRequest}
        onBack={() => setCurrentPage('requestChoice')}
        onHome={() => setCurrentPage('home')}
      />
    )
  }

  if (currentPage === 'request') {
    return (
      <RequestPage
        requesterId={currentUser.id}
        partner={requestPartner}
        onCreateRequest={handleCreateRequest}
        onBack={() => setCurrentPage('requestChoice')}
        onHome={() => setCurrentPage('home')}
      />
    )
  }


  if (currentPage === 'send') {
    return (
      <SendPage
        currentUser={currentUser}
        users={userTable}
        onAddRecipient={handleAddRecipient}
        transactions={history}
        onTransfer={handleTransfer}
        onBack={() => setCurrentPage('home')}
      />
    )
  }

  return (
    <TopScreen
      user={currentUser}
      users={userTable}
      history={history}

      onGoToSend={goToSend}
      onGoToRequest={goToRequest}

      onGoToIcon={() => setCurrentPage('icon')}
      onGoToPassword={() => setCurrentPage('password')}
      onGoToHistory={() => setCurrentPage('history')}
      unreadCount={unreadCount + unpaidRequests.length}
      // お知らせ画面を開くだけでは既読にしない（1件ずつ押したら既読）
      onGoToNotifications={() => setCurrentPage('notifications')}
      onLogout={() => {
        // ログアウトしてログイン画面に戻る（送金画面の #send/○ も消す）
        window.location.hash = ''
        sessionStorage.removeItem(sessionKey)
        setActiveId(null)
        setCurrentPage('home')
      }}
    />
  )
}
