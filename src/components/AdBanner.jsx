import './AdBanner.css'

// 広告・お知らせのバナー（常に表示。閉じるボタンはなし）
// どの画面でも <AdBanner /> と書けば表示できる
// tag … 左上の小さな札（「広告」「お知らせ」など）
// title と text の中の改行（\n）は、そのまま改行して表示する
export default function AdBanner({
  tag = '広告',
  title = '広告バナー',
  text = 'ここに広告の内容が入ります',
}) {
  return (
    <aside className="ad-banner" aria-label={tag}>
      <span className="ad-banner-tag">{tag}</span>
      <p className="ad-banner-title">{title}</p>
      <p className="ad-banner-text">{text}</p>
    </aside>
  )
}