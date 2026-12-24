import { useRef, useState } from 'react'
import { useI18n } from '../i18n/useI18n.js'
import jaVideo from '../assets/team-ja.mp4'
import jaPoster from '../assets/team-ja.jpg'
import enVideo from '../assets/team-en.mp4'
import enPoster from '../assets/team-en.jpg'
import './AdBanner.css'

const films = {
  ja: {
    src: jaVideo,
    poster: jaPoster,
    description: '5機の紙飛行機がひとつに。チーム名は「御社が第一志望です」。5人から、心を込めて。',
    play: '動画を再生',
    pause: '動画を一時停止',
  },
  en: {
    src: enVideo,
    poster: enPoster,
    description: 'Five paper planes become one. Our team name is “You’re our first choice.” From all five of us.',
    play: 'Play video',
    pause: 'Pause video',
  },
}

function TeamFilm({ film, label, pausedByUser, onPauseChange }) {
  const video = useRef(null)
  const [playing, setPlaying] = useState(false)
  const [failed, setFailed] = useState(false)
  const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches

  async function togglePlayback() {
    const player = video.current
    if (!player) return
    if (!player.paused) {
      player.pause()
      onPauseChange(true)
      return
    }
    try {
      await player.play()
      onPauseChange(false)
    } catch (error) {
      if (error.name !== 'AbortError') setFailed(true)
    }
  }

  return (
    <aside className="ad-banner" aria-label={label}>
      {failed ? (
        <img src={film.poster} alt={film.description} />
      ) : (
        <video
          ref={video}
          src={film.src}
          poster={film.poster}
          aria-label={film.description}
          autoPlay={!reduceMotion && !pausedByUser}
          muted
          loop
          playsInline
          preload="metadata"
          onPlaying={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onError={() => setFailed(true)}
        />
      )}
      <span className="ad-banner-tag">{label}</span>
      {!failed && (
        <button
          className="ad-banner-control"
          type="button"
          aria-label={playing ? film.pause : film.play}
          onClick={togglePlayback}
        >
          <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
            <path d={playing ? 'M5 4h5v16H5zM14 4h5v16h-5z' : 'M6 3v18l15-9z'} />
          </svg>
        </button>
      )}
    </aside>
  )
}

export default function AdBanner() {
  const { language, t } = useI18n()
  const [paused, setPaused] = useState(false)
  return (
    <TeamFilm
      key={language}
      film={films[language] ?? films.ja}
      label={t('ad')}
      pausedByUser={paused}
      onPauseChange={setPaused}
    />
  )
}
