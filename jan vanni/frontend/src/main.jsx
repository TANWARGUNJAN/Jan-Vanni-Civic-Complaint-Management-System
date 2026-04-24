import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { AuthProvider } from './context/AuthContext.jsx'
import { ComplaintsProvider } from './context/ComplaintsContext.jsx'
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AuthProvider>
      <ComplaintsProvider>
        <App />
      </ComplaintsProvider>
    </AuthProvider>
  </StrictMode>,
)
