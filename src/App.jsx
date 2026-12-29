import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ToastProvider } from './hooks/useToast.jsx';
import { SettingsProvider, useSettings } from './hooks/useSettings.jsx';
import AppLayout from './components/layout/AppLayout.jsx';
import LoadingSpinner from './components/common/LoadingSpinner.jsx';
import Dashboard from './pages/Dashboard.jsx';
import NewAnalysis from './pages/NewAnalysis.jsx';
import ExcelCalculations from './pages/ExcelCalculations.jsx';
import ReportHistory from './pages/ReportHistory.jsx';
import Customers from './pages/Customers.jsx';
import BackupRestore from './pages/BackupRestore.jsx';
import Settings from './pages/Settings.jsx';

function AppRoutes() {
  const { ready, dbError } = useSettings();

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-brand-bg">
        <LoadingSpinner label="Opening Royals Aqua Lab local database..." />
      </div>
    );
  }

  if (dbError) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-brand-bg p-6">
        <div className="card max-w-md p-6 text-center">
          <h2 className="text-base font-semibold text-brand-error">Local Database Error</h2>
          <p className="mt-2 text-sm text-brand-muted">{dbError}</p>
        </div>
      </div>
    );
  }

  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/new-analysis" element={<NewAnalysis />} />
        <Route path="/reports/:id" element={<NewAnalysis />} />
        <Route path="/excel-calculations" element={<ExcelCalculations />} />
        <Route path="/history" element={<ReportHistory />} />
        <Route path="/customers" element={<Customers />} />
        <Route path="/backup" element={<BackupRestore />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <SettingsProvider>
          <AppRoutes />
        </SettingsProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
