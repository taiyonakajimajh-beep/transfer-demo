import './AdBanner.css'

// 広告バナー（常に表示。閉じるボタンはなし）
// どの画面でも <AdBanner /> と書けば表示できる。内容は未定なので、今は仮の文言を出す
export default function AdBanner({ title = '広告バナー', text = 'ここに広告の内容が入ります' }) {
  return (
    <aside className="ad-banner" aria-label="広告">
      <span className="ad-banner-tag">広告</span>
      <p className="ad-banner-title">{title}</p>
      <p className="ad-banner-text">{text}</p>
    </aside>
  )
}
