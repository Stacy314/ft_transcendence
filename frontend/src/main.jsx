import React from 'react';
import ReactDOM from 'react-dom/client';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from './lib/queryClient';
import AppRoutes from './routes.jsx';
import ToastProvider from './components/ui/ToastProvider.jsx';
import './global_styles.css';
import './i18n';

// Keep one query cache above the router so pages share fetched session and pet data.
ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <React.Suspense fallback={<div role="status">...</div>}>
        <ToastProvider>
          <AppRoutes />
        </ToastProvider>
      </React.Suspense>
    </QueryClientProvider>
  </React.StrictMode>,
);