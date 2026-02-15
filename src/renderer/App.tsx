import React from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AppShell } from './components/layout/AppShell';
import { ErrorBoundary } from './components/shared/ErrorBoundary';
import { DashboardPage } from './pages/DashboardPage';
import { SubmissionWizardPage } from './pages/SubmissionWizardPage';
import { ReviewGeneratePage } from './pages/ReviewGeneratePage';
import { AdminTemplatesPage } from './pages/AdminTemplatesPage';
import { AdminCustomFieldsPage } from './pages/AdminCustomFieldsPage';

export function App() {
  return (
    <HashRouter>
      <AppShell>
        <ErrorBoundary>
          <Routes>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/submissions/:id" element={<SubmissionWizardPage />} />
            <Route path="/submissions/:id/review" element={<ReviewGeneratePage />} />
            <Route path="/admin/templates" element={<AdminTemplatesPage />} />
            <Route path="/admin/custom-fields" element={<AdminCustomFieldsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </ErrorBoundary>
      </AppShell>
    </HashRouter>
  );
}
