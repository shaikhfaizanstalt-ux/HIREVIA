/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ToastContainer } from './components/ToastContainer';
import { AppProvider } from './context/AppContext';
import { AuthPage } from './pages/AuthPage';
import { AuthCallbackPage } from './pages/AuthCallbackPage';
import { LandingPage } from './pages/LandingPage';
import { AdminShell } from './pages/admin/AdminShell';
import { CollegeShell } from './pages/college/CollegeShell';
import { RecruiterShell } from './pages/recruiter/RecruiterShell';
import { StudentShell } from './pages/student/StudentShell';
import { OwnerShell } from './pages/owner/OwnerShell';

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<AuthPage initialMode="login" />} />
          <Route path="/register" element={<AuthPage initialMode="register" />} />
          <Route path="/auth/callback" element={<AuthCallbackPage />} />
          <Route path="/student/*" element={<StudentShell />} />
          <Route path="/recruiter/*" element={<RecruiterShell />} />
          <Route path="/college/*" element={<CollegeShell />} />
          <Route path="/admin/*" element={<AdminShell />} />
          <Route path="/owner/*" element={<OwnerShell />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        <ToastContainer />
      </BrowserRouter>
    </AppProvider>
  );
}
