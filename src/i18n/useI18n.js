import { useSyncExternalStore } from 'react'
import { messages } from './messages.js'
import { formatAmount } from '../lib/format.js'

// 言語（日本語・英語）の切り替えに関する処理をまとめたファイル
const key = 'transfer-demo.language'
const listeners = new Set()

function savedLanguage() {
  try {
    return localStorage.getItem(key) === 'en' ? 'en' : 'ja'
  } catch {
    return 'ja'
  }
}

let current = savedLanguage()
document.documentElement.lang = current

export function setLanguage(next) {
  current = next
  document.documentElement.lang = next
  try {
    localStorage.setItem(key, next)
  } catch {
    // 保存できなくても、このタブを開いている間は切り替わる
  }
  listeners.forEach(listener => listener())
}

function subscribe(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

// 対応表から文を取り出し、{name} などの場所に値を入れる
function translate(language, id, values = {}) {
  const entry = messages[language][id] ?? messages.ja[id] ?? id
  const text = typeof entry === 'string' ? entry : Number(values.count) === 1 ? entry.one : entry.other
  return text.replace(/\{(\w+)\}/g, (whole, name) => values[name] ?? whole)
}

// lib や App.jsx が日本語で作った文（エラーやお知らせ）を、対応表の text… と照らし合わせるための形
// 例：「{name}さんから{amount}円を受け取りました」→ 名前と金額を取り出せる正規表現
const escape = text => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const patterns = Object.keys(messages.ja).filter(id => id.startsWith('text')).map(id => ({
  id,
  regex: new RegExp('^' + messages.ja[id].split(/(\{\w+\})/).map(part => {
    const name = part.match(/^\{(\w+)\}$/)?.[1]
    if (!name) return escape(part)
    return `(?<${name}>${name === 'name' ? '.+' : '[0-9,]+'})`
  }).join('') + '$'),
}))

// 日本語の文を今の言語にする。対応表にない文は、そのまま返す
function translateText(language, text) {
  if (language === 'ja' || !text) return text
  for (const { id, regex } of patterns) {
    const match = text.match(regex)
    if (match) return translate(language, id, match.groups)
  }
  return text
}

// お知らせ1件の見出しと説明を今の言語にする。人が書いたメッセージの部分は変えない
function translateNotification(language, item) {
  const text = part => translateText(language, part)
  const body = item.body ?? ''
  // 「メッセージ（改行）回収の内訳」と「説明：メッセージ」の2つの形がある
  const cut = item.id.startsWith('split-') ? body.lastIndexOf('\n') : body.indexOf('：')
  if (language === 'ja' || !body) return { title: text(item.title), body }
  if (cut < 0) return { title: text(item.title), body: text(body) }
  const [before, after] = [body.slice(0, cut), body.slice(cut + 1)]
  return {
    title: text(item.title),
    body: item.id.startsWith('split-')
      ? (before === messages.ja.textSplitName ? text(before) : before) + '\n' + text(after)
      : text(before) + ': ' + after,
  }
}

// 画面で使う：const { t, money } = useI18n()
//   t('sendMoney')        … 対応表の文
//   money(3000)           … 「3,000円」「3,000 yen」
//   tText(error)          … lib などが日本語で作った文
//   tNotification(item)   … お知らせの { title, body }
export function useI18n() {
  const language = useSyncExternalStore(subscribe, () => current)
  return {
    language,
    t: (id, values) => translate(language, id, values),
    money: amount => translate(language, 'money', { amount: formatAmount(amount) }),
    tText: text => translateText(language, text),
    tNotification: item => translateNotification(language, item),
  }
}
