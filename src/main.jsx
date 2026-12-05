window.addEventListener('error', (e) => {
  document.body.innerHTML = `<pre style="padding:16px;white-space:pre-wrap">${e.message}\n${e.filename}:${e.lineno}</pre>`;
});
window.addEventListener('unhandledrejection', (e) => {
  document.body.innerHTML = `<pre style="padding:16px;white-space:pre-wrap">${e.reason}</pre>`;
});
import React from 'react'
import ReactDOM from 'react-dom/client'
import App from '@/App.jsx'
import '@/index.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <App />
)