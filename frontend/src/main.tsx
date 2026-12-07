import React from 'react'
import ReactDOM from 'react-dom/client'
import './api'
import AppEntry from './AppEntry'
import './index.css'
import { ErrorBoundary } from './components/ErrorBoundary'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ErrorBoundary>
      <AppEntry />
    </ErrorBoundary>
  </React.StrictMode>,
)
