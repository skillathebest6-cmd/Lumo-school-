import React from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import './index.css'

class StartupErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { error: null }
  }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    console.error('LUMO SCHOOL startup/render error:', error, info)
  }

  render() {
    if (this.state.error) {
      return (
        <main style={{ minHeight: '100svh', padding: '32px 20px', display: 'grid', placeItems: 'center', background: '#f4f7fb', color: '#172033', fontFamily: 'system-ui, sans-serif' }}>
          <section style={{ width: '100%', maxWidth: 520, padding: 24, borderRadius: 20, background: '#fff', border: '1px solid #e2e8f0', boxShadow: '0 12px 40px #10213d12' }}>
            <div style={{ fontSize: 12, fontWeight: 800, letterSpacing: 2, color: '#0e7490' }}>MATENGBEH INNOVATION</div>
            <h1 style={{ margin: '12px 0', fontSize: 24 }}>LUMO SCHOOL n’a pas pu démarrer</h1>
            <p style={{ color: '#475569', lineHeight: 1.6 }}>Une erreur empêche l’affichage de l’application. Vos données ne sont pas supprimées. Rechargez la page ; si le problème continue, transmettez ce message au support.</p>
            <pre style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', padding: 12, borderRadius: 10, background: '#f1f5f9', color: '#991b1b', fontSize: 12 }}>{String(this.state.error?.message || this.state.error)}</pre>
            <button onClick={() => window.location.reload()} style={{ width: '100%', border: 0, borderRadius: 10, padding: 13, background: '#10213d', color: '#fff', fontWeight: 700 }}>Recharger LUMO SCHOOL</button>
          </section>
        </main>
      )
    }
    return this.props.children
  }
}

const rootElement = document.getElementById('root')
if (rootElement) {
  createRoot(rootElement).render(
    <React.StrictMode>
      <StartupErrorBoundary>
        <App />
      </StartupErrorBoundary>
    </React.StrictMode>
  )
} else {
  document.body.innerHTML = '<main style="padding:24px;font-family:system-ui">LUMO SCHOOL : élément de démarrage introuvable. Rechargez la page.</main>'
}

if ('serviceWorker' in navigator) {
  window.addEventListener('load', async () => {
    try {
      const registration = await navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' })
      // Check for a new app version whenever the installed app is opened or resumed.
      await registration.update().catch(() => {})
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') registration.update().catch(() => {})
      })
      window.addEventListener('focus', () => registration.update().catch(() => {}))
      // When a new worker takes control, reload once so the new interface is displayed.
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (window.__lumoSwReloading) return
        window.__lumoSwReloading = true
        window.location.reload()
      })
    } catch (error) {
      console.warn('LUMO SCHOOL update support unavailable:', error)
    }
  }, { once: true })
}
