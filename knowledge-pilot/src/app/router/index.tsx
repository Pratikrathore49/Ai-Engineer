// src/app/router/index.tsx
// Defines app routes.
// Public routes: /login, /register
// Protected routes: everything inside Layout (dashboard/docs/search)

import { Routes, Route, Navigate } from 'react-router-dom'
import { Dashboard } from '@/modules/dashboard'
import { Layout } from '@/shared/components/layout/Layout'
import { DocumentDetail, DocumentList } from '@/modules/documents'
import { SearchPage } from '@/modules/search'
import { ProtectedRoute } from './ProtectedRoute'
import { LoginPage } from '@/modules/auth/pages/LoginPage'
import { RegisterPage } from '@/modules/auth/pages/RegisterPage'
import { SettingsPage } from '@/modules/auth/pages/SettingsPage'
import { useAuth } from '@/modules/auth/context/AuthContext'

export function AppRouter() {
  const { isAuthenticated } = useAuth()

  return (
    <Routes>
      {/* Public auth pages */}
      <Route path="/login" element={isAuthenticated ? <Navigate to="/" replace /> : <LoginPage />} />
      <Route path="/register" element={isAuthenticated ? <Navigate to="/" replace /> : <RegisterPage />} />

      {/* Protected app pages */}
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="documents" element={<DocumentList />} />
        <Route path="documents/:id" element={<DocumentDetail />} />
        <Route path="search" element={<SearchPage />} />
        <Route path="settings" element={<SettingsPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
