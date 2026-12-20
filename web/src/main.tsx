import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Provider } from 'react-redux'
// Self-hosted font (weight + width axes): no request to a third-party CDN.
import '@fontsource-variable/bricolage-grotesque/wdth.css'
import './index.css'
import App from './App.tsx'
import { store } from './store.ts'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Provider store={store}>
      <App />
    </Provider>
  </StrictMode>,
)
