import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import './index.css'
import App from './App.jsx'

// Register PWA service worker with auto-update capability and refresh confirmation
const updateSW = registerSW({
  onNeedRefresh() {
    if (window.confirm('New secrets have been added to the Riddle Diary. Reload to update?')) {
      updateSW(true);
    }
  },
  onOfflineReady() {
    console.log('The Riddle Diary is fully bound and ready to operate offline.');
  },
});

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
