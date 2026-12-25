import React from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { AppProviders } from './contexts'
import App from './App'
import { initializeFirebaseAnalytics } from './firebase'
import './styles.css'

initializeFirebaseAnalytics().catch((error) => {
  console.error('Firebase Analytics initialization failed.', error)
})

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <AppProviders>
        <App />
      </AppProviders>
    </BrowserRouter>
  </React.StrictMode>,
)
