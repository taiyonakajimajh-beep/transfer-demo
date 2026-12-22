import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import Snowfall from './Snowfall.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
    <Snowfall />
  </StrictMode>,
)
