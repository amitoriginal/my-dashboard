import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import './styles.css'

// Lets the styles leave an iPhone's own switch alone.
document.documentElement.classList.toggle('native-switch', 'switch' in HTMLInputElement.prototype)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
