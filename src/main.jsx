import { Analytics } from '@vercel/analytics/react';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.jsx';
import { AppErrorBoundary, WebglUnavailable } from './components/ui/ErrorBoundary';
import { LocaleProvider } from './i18n/LocaleContext';
import { initPwa } from './utils/pwa';
import { isWebglAvailable } from './utils/webglSupport';

initPwa();

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AppErrorBoundary>
      <LocaleProvider>
        {isWebglAvailable() ? <App /> : <WebglUnavailable />}
        <Analytics />
      </LocaleProvider>
    </AppErrorBoundary>
  </StrictMode>,
);
