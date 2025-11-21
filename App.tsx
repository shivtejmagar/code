
import React from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Layout } from './components/Layout/Layout';
import { Dashboard } from './pages/Dashboard';
import { Prospecting } from './pages/Prospecting';
import { EmailSequences } from './pages/EmailSequences';
import { LinkedInOutreach } from './pages/LinkedInOutreach';
import { DealsKanban } from './pages/DealsKanban';
import { ContentGenerator } from './pages/ContentGenerator';
import { Meetings } from './pages/Meetings';
import { Settings } from './pages/Settings';
import { Login } from './pages/Login';
import { ToastProvider } from './components/ui/Toast';
import { AuthProvider } from './context/AuthContext';
import { ProtectedRoute } from './components/auth/ProtectedRoute';

const App: React.FC = () => {
  return (
    <AuthProvider>
      <ToastProvider>
        <HashRouter>
          <Routes>
            <Route path="/login" element={<Login />} />
            
            <Route element={<ProtectedRoute />}>
              <Route element={<Layout><Dashboard /></Layout>} path="/" />
              <Route element={<Layout><Prospecting /></Layout>} path="/prospects" />
              <Route element={<Layout><Prospecting /></Layout>} path="/companies" />
              <Route element={<Layout><EmailSequences /></Layout>} path="/email" />
              <Route element={<Layout><LinkedInOutreach /></Layout>} path="/linkedin" />
              <Route element={<Layout><DealsKanban /></Layout>} path="/deals" />
              <Route element={<Layout><ContentGenerator /></Layout>} path="/content" />
              <Route element={<Layout><Meetings /></Layout>} path="/meetings" />
              <Route element={<Layout><Settings /></Layout>} path="/settings" />
            </Route>
            
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </HashRouter>
      </ToastProvider>
    </AuthProvider>
  );
};

export default App;
