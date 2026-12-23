import './RequestChoicePage.css'

// 「請求する」を押したあとに、請求のしかたを選ぶ画面
export default function RequestChoicePage({ onDirect, onLink, onGroup, onBack }) {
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
            
          </button>
        </li>
        <li>
          <button type="button" className="request-choice-item" onClick={onLink}>
            <span className="request-choice-name">
  リンク・QRコードで請求する
</span>

          </button>
        </li>
        <li>
          <button type="button" className="request-choice-item" onClick={onGroup}>
            <span className="request-choice-name">割り勘・一括請求</span>
           
          </button>
        </li>
      </ul>
    </main>
  )
}
