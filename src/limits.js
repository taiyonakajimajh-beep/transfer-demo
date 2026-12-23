// アプリ全体で使う上限の値をまとめたファイル
// 上限を変えたいときは、ここだけ直せばすべての画面と処理に反映される

// 1回あたりの送金上限額（円）
export const TRANSFER_LIMIT = 50000

// 1回あたりの請求上限額（円）。割り勘・一括請求では1人あたりの上限
export const REQUEST_LIMIT = 50000

// 送金・請求に付けるメッセージの文字数上限
export const MESSAGE_LIMIT = 100
