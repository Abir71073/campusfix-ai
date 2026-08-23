import React from "react";
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext.tsx';
import { DashboardLayout } from './components/Layout.tsx';
import { Login } from './pages/Login.tsx';
import { StudentDashboard } from './pages/StudentDashboard.tsx';
import { AdminDashboard } from './pages/AdminDashboard.tsx';
import { AdminIncidents } from './pages/AdminIncidents.tsx';
import { IncidentDetail } from './pages/IncidentDetail.tsx';
import { PredictiveMaintenance } from './pages/PredictiveMaintenance.tsx';
import { StaffDashboard } from './pages/StaffDashboard.tsx';
import { ReportIssue } from './pages/ReportIssue.tsx';
import { CampusMap } from './pages/CampusMap.tsx';

function ProtectedRoute({ children, allowedRoles }: { children: React.ReactNode, allowedRoles?: string[] }) {
  const { user, isAuthenticated } = useAuth();
  
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (allowedRoles && user && !allowedRoles.includes(user.role)) {
    // Redirect to their default dashboard if unauthorized
    if (user.role === 'ADMIN') return <Navigate to="/admin" replace />;
    if (user.role === 'STAFF') return <Navigate to="/staff" replace />;
    return <Navigate to="/student" replace />;
  }
  
  return <>{children}</>;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          
          <Route path="/" element={<DashboardLayout />}>
            {/* Student Routes */}
            <Route path="student" element={
              <ProtectedRoute allowedRoles={['STUDENT']}>
                <StudentDashboard />
              </ProtectedRoute>
            } />
            <Route path="student/report" element={
              <ProtectedRoute allowedRoles={['STUDENT']}>
                <ReportIssue />
              </ProtectedRoute>
            } />

            {/* Admin Routes */}
            <Route path="admin" element={
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <AdminDashboard />
              </ProtectedRoute>
            } />
            <Route path="admin/incidents" element={
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <AdminIncidents />
              </ProtectedRoute>
            } />
            <Route path="admin/predictions" element={
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <PredictiveMaintenance />
              </ProtectedRoute>
            } />

            {/* Staff Routes */}
            <Route path="staff" element={
              <ProtectedRoute allowedRoles={['STAFF']}>
                <StaffDashboard />
              </ProtectedRoute>
            } />

            {/* Shared Detail Route (Accessible by Admin and Staff, and maybe student if merged) */}
            <Route path="incidents/:id" element={
              <ProtectedRoute allowedRoles={['ADMIN', 'STAFF', 'STUDENT']}>
                <IncidentDetail />
              </ProtectedRoute>
            } />
            <Route path="map" element={
              <ProtectedRoute allowedRoles={['ADMIN', 'STAFF', 'STUDENT']}>
                <CampusMap />
              </ProtectedRoute>
            } />

            <Route index element={<Navigate to="/login" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
