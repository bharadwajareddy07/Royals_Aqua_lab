import React from 'react';
import ReactDOM from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.jsx';
import './styles/index.css';

// Register service worker for offline PWA support
registerSW({
  immediate: true,
  onOfflineReady() {
    console.info('Royals Aqua Lab is ready to work offline.');
  },
});

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
