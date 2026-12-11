import React from 'react';
import ReactDOM from 'react-dom/client';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from './lib/queryClient';
import AppRoutes from './routes.jsx';
import './global_styles.css';
import './i18n';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <React.Suspense fallback={<div role="status">...</div>}>
        <AppRoutes />
      </React.Suspense>
    </QueryClientProvider>
  </React.StrictMode>,
);