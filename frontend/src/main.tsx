import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    {/* BrowserRouter enables the History API — all useNavigate/NavLink hooks
        work throughout the tree without page reloads (SPA behaviour). */}
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>,
)
