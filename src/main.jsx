import React from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import './index.css'

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(error => console.warn('LUMO SCHOOL offline support unavailable:', error))
  }, { once: true })
}
createRoot(document.getElementById('root')).render(<React.StrictMode><App /></React.StrictMode>)