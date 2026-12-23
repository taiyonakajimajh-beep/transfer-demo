// テスト用の仮のブラウザ（jsdom）には無い機能を、何もしない代わりのもので用意する。
// アプリ（src/lib/theme.js など）は読み込まれた瞬間に matchMedia を使うので、
// このファイルはテストの中でアプリより先に import すること。

// 画面の配色やアニメーションを減らす設定を調べる機能。テストでは常に「設定なし」と答える
window.matchMedia = (query) => ({
  matches: false,
  media: query,
  addEventListener() {},
  removeEventListener() {},
  addListener() {},
  removeListener() {},
})

// 要素の大きさの変化を見張る機能（取引履歴のメッセージ欄で使う）。テストでは何もしない
window.ResizeObserver = class {
  observe() {}
  unobserve() {}
  disconnect() {}
}

// 画面のスクロール。jsdom では未実装でエラー表示が出るので、何もしないものにする
window.scrollTo = () => {}
