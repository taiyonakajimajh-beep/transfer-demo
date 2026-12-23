import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import Snowfall from './components/Snowfall.jsx'
// ボタンのホバーの見た目（各画面の CSS より後に読み込む）
import './styles/hover.css'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
    <Snowfall />
  </StrictMode>,
)
