/* ============================================================================
 * Agricultural Demand Arbitrage — Application Router
 * File: src/App.tsx
 * ============================================================================ */

import React from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { LoadingSkeleton } from './components/SharedUI';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AdminDashboard } from './pages/AdminDashboard';
import { LoginPage, RegisterPage } from './pages/AuthPages';
import { BuyerDashboard } from './pages/BuyerDashboard';
import { FarmerDashboard } from './pages/FarmerDashboard';
import { HomePage } from './pages/HomePage';
import {
  AboutPage,
  ContactPage,
  FaqsPage,
  HowItWorksPage,
  PrivacyPage,
  TermsPage
} from './pages/InfoPages';
import { MarketExplorerPage } from './pages/MarketExplorerPage';
import { PricingPage } from './pages/PricingPage';
import type { UserRole } from './types/domain';

const ProtectedRoute: React.FC<{
  allowedRoles: UserRole[];
  children: React.ReactElement;
}> = ({ allowedRoles, children }) => {
  const { user, loadingAuth } = useAuth();

  if (loadingAuth) {
    return (
      <div className="container section">
        <LoadingSkeleton rows={5} />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (!allowedRoles.includes(user.role)) {
    const homeForRole =
      user.role === 'ADMIN' ? '/admin' : user.role === 'BUYER' ? '/buyer' : '/farmer';
    return <Navigate to={homeForRole} replace />;
  }

  return children;
};

export const App: React.FC = () => (
  <HashRouter>
    <AuthProvider>
      <Routes>
        {/* Public Pages */}
        <Route path="/" element={<HomePage />} />
        <Route path="/market-explorer" element={<MarketExplorerPage />} />
        <Route path="/how-it-works" element={<HowItWorksPage />} />
        <Route path="/pricing" element={<PricingPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/faqs" element={<FaqsPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/terms" element={<TermsPage />} />
        <Route path="/privacy" element={<PrivacyPage />} />

        {/* Auth Pages */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        {/* Role-Protected Dashboards (Backend also enforces RBAC on every API action) */}
        <Route
          path="/farmer"
          element={
            <ProtectedRoute allowedRoles={['FARMER']}>
              <FarmerDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/buyer"
          element={
            <ProtectedRoute allowedRoles={['BUYER']}>
              <BuyerDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin"
          element={
            <ProtectedRoute allowedRoles={['ADMIN']}>
              <AdminDashboard />
            </ProtectedRoute>
          }
        />

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AuthProvider>
  </HashRouter>
);

export default App;
