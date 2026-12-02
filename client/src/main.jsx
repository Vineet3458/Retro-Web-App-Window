import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './views/App.jsx'
import { OsProvider } from './controllers/OsContext.jsx'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <OsProvider>
      <App />
    </OsProvider>
  </React.StrictMode>,
)
