import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';

// Register main app Service Worker (keeps OneSignal worker isolated at /push/onesignal/)
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {});
  });
}

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
