import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { Suspense, lazy } from 'react';
import { ThemeProvider }  from './context/ThemeContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import Layout from './components/layout/Layout';

// Eager-load Home (above the fold)
import Home from './pages/Home';

// Lazy-load heavy & admin routes
const NotFound       = lazy(() => import('./pages/NotFound'));
const AdminLogin     = lazy(() => import('./pages/admin/Login'));
const AdminLayout    = lazy(() => import('./components/admin/AdminLayout'));
const AdminOverview  = lazy(() => import('./pages/admin/Overview'));
const AdminProjects  = lazy(() => import('./pages/admin/ProjectsManager'));
const AdminSkills    = lazy(() => import('./pages/admin/SkillsManager'));
const AdminMessages  = lazy(() => import('./pages/admin/MessagesManager'));

const AdminProfile      = lazy(() => import('./pages/admin/ProfileManager'));
const AdminEducation    = lazy(() => import('./pages/admin/EducationManager'));
const AdminCertificates = lazy(() => import('./pages/admin/CertificatesManager'));
const AdminCv           = lazy(() => import('./pages/admin/CvManager'));
const AdminSettings     = lazy(() => import('./pages/admin/SettingsManager'));
const AdminSecurity     = lazy(() => import('./pages/admin/SecurityManager'));
const AdminAuditLogs    = lazy(() => import('./pages/admin/AuditLogs'));
const AdminActivityLogs = lazy(() => import('./pages/admin/ActivityLogs'));
const AdminSystemLogs   = lazy(() => import('./pages/admin/SystemLogs'));
const AdminBackup       = lazy(() => import('./pages/admin/BackupManager'));

function PageLoader() {
  return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: 'var(--color-bg)' }}>
      <span className="w-8 h-8 border-2 border-t-[var(--color-primary)] rounded-full animate-spin" aria-label="Loading page" />
    </div>
  );
}

function RequireAuth({ children }) {
  const { isAuthenticated, loading } = useAuth();
  if (loading) return <PageLoader />;
  return isAuthenticated ? children : <Navigate to="/admin/login" replace />;
}

export default function App() {
  return (
    <HelmetProvider>
      <ThemeProvider>
        <AuthProvider>
          <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
            <Suspense fallback={<PageLoader />}>
              <Routes>
                {/* Public Portfolio */}
                <Route path="/" element={<Layout><Home /></Layout>} />

                {/* Admin Auth */}
                <Route path="/admin/login" element={<AdminLogin />} />

                {/* Protected Admin Console */}
                <Route
                  path="/admin"
                  element={
                    <RequireAuth>
                      <AdminLayout />
                    </RequireAuth>
                  }
                >
                  <Route index element={<Navigate to="/admin/dashboard" replace />} />
                  <Route path="dashboard" element={<AdminOverview />} />
                  <Route path="profile" element={<AdminProfile />} />
                  <Route path="skills" element={<AdminSkills />} />
                  <Route path="projects" element={<AdminProjects />} />
                  <Route path="education" element={<AdminEducation />} />
                  <Route path="certificates" element={<AdminCertificates />} />
                  <Route path="cv" element={<AdminCv />} />
                  <Route path="messages" element={<AdminMessages />} />
                  <Route path="settings" element={<AdminSettings />} />
                  <Route path="security" element={<AdminSecurity />} />
                  <Route path="audit-logs" element={<AdminAuditLogs />} />
                  <Route path="activity-logs" element={<AdminActivityLogs />} />
                  <Route path="system-logs" element={<AdminSystemLogs />} />
                  <Route path="backup" element={<AdminBackup />} />
                </Route>

                <Route path="*" element={<NotFound />} />
              </Routes>
            </Suspense>
          </BrowserRouter>
        </AuthProvider>
      </ThemeProvider>
    </HelmetProvider>
  );
}
