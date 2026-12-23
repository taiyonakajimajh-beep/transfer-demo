import { useI18n } from '../i18n/useI18n.js'
import './AdBanner.css'

// 広告バナー（常に表示。閉じるボタンはなし）
// どの画面でも <AdBanner /> と書けば表示できる。内容は未定なので、今は仮の文言を出す
export default function AdBanner({ title, text }) {
  const { t } = useI18n()
  return (
    <aside className="ad-banner" aria-label={t('ad')}>
      <span className="ad-banner-tag">{t('ad')}</span>
      <p className="ad-banner-title">{title ?? t('adTitle')}</p>
      <p className="ad-banner-text">{text ?? t('adText')}</p>
    </aside>
  )
}
