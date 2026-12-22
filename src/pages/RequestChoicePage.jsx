import './RequestChoicePage.css'

// 「請求する」を押したあとに、請求のしかたを選ぶ画面
export default function RequestChoicePage({ onDirect, onLink, onBack }) {
  return (
    <main className="home request-choice">
      <header className="heading">
        <button type="button" className="request-choice-back" onClick={onBack}>
          ← 口座ホーム
        </button>
      </header>

      <h1 className="request-choice-title">請求方法を選ぶ</h1>

      <ul className="request-choice-list">
        <li>
          <button type="button" className="request-choice-item" onClick={onDirect}>
            <span className="request-choice-name">相手を指定して請求する</span>
            <span className="request-choice-note">
              登録している送金先から相手を選んで請求を送ります。相手のお知らせに届きます。
            </span>
          </button>
        </li>
        <li>
          <button type="button" className="request-choice-item" onClick={onLink}>
            <span className="request-choice-name">請求リンクを作成する</span>
            <span className="request-choice-note">
              リンクをコピーして、メールやチャットで相手に送ります。
            </span>
          </button>
        </li>
      </ul>
    </main>
  )
}
