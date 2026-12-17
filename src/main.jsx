import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './index.css'

// Restore deep links redirected by public/404.html before React Router reads the URL.
const url = new URL(window.location.href)
if (url.search.startsWith('?/')) {
  const [path, ...params] = url.search.slice(1).split('&')
  url.pathname = path.replaceAll('~and~', '&')
  url.search = params.join('&').replaceAll('~and~', '&')
  window.history.replaceState(window.history.state, '', url)
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)

