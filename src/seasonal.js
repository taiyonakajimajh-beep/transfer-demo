import { useSyncExternalStore } from 'react'

// 冬の演出（12月の雪・サンタ）を出すかどうかの設定
// 設定メニューの「冬の演出（雪・サンタ）」で切り替える。最初はオン。
// 12月かどうかの判定は、それぞれの演出（Snowfall・SantaConfirm）がこれまでどおり行う

const key = 'transfer-demo.seasonal'
// 同じタブの中で、切り替えたことを雪やサンタに知らせるための合図
const changeEvent = 'transfer-demo-seasonal-change'

export function readSeasonal() {
  try {
    return localStorage.getItem(key) !== 'off'
  } catch {
    return true
  }
}

export function setSeasonal(on) {
  try {
    localStorage.setItem(key, on ? 'on' : 'off')
  } catch {
    // 保存できなくても、このタブの中では切り替える
  }
  window.dispatchEvent(new Event(changeEvent))
}

function subscribe(callback) {
  window.addEventListener(changeEvent, callback)
  // ほかのタブで切り替えたときも反映する
  window.addEventListener('storage', callback)
  return () => {
    window.removeEventListener(changeEvent, callback)
    window.removeEventListener('storage', callback)
  }
}

// 冬の演出がオンか（切り替えると、使っている画面がすぐに描き直される）
export function useSeasonal() {
  return useSyncExternalStore(subscribe, readSeasonal)
}
