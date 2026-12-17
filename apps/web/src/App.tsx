import { lazy, Suspense } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { ProtectedRoute } from "./components/auth/ProtectedRoute";
import { AppShell } from "./components/layout/AppShell";
import { PublicLayout } from "./components/layout/PublicLayout";
import { AuthProvider } from "./context/AuthContext";
import { ThemeProvider } from "./context/ThemeContext";
import { AuthCallbackPage } from "./features/auth/AuthCallbackPage";
import { AuthPage } from "./features/auth/AuthPage";
import { HomePage } from "./features/home/HomePage";
import { OnboardingPage } from "./features/onboarding/OnboardingPage";
import { OpportunityDiscoveryPage } from "./features/opportunities/OpportunityDiscoveryPage";
import { OverviewPage } from "./features/OverviewPage";
const AdminPortal = lazy(() => import("./features/portal/AdminPortal").then((m) => ({ default: m.AdminPortal })));
const CollegePortal = lazy(() => import("./features/portal/CollegePortal").then((m) => ({ default: m.CollegePortal })));
const GovernmentPortal = lazy(() => import("./features/portal/GovernmentPortal").then((m) => ({ default: m.GovernmentPortal })));
const MentorPortal = lazy(() => import("./features/portal/MentorPortal").then((m) => ({ default: m.MentorPortal })));
const OrganizerPortal = lazy(() => import("./features/portal/OrganizerPortal").then((m) => ({ default: m.OrganizerPortal })));
const RecruiterPortal = lazy(() => import("./features/portal/RecruiterPortal").then((m) => ({ default: m.RecruiterPortal })));
const StudentPortal = lazy(() => import("./features/portal/StudentPortal").then((m) => ({ default: m.StudentPortal })));
import { RolesPage } from "./features/RolesPage";

export function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <Suspense fallback={<div className="flex min-h-screen items-center justify-center text-sm text-slate-500">Loading portal...</div>}>
          <Routes>
            {/* Internal Dev Foundation Routes */}
            <Route
              path="/dev/foundation"
              element={
                <AppShell>
                  <OverviewPage />
                </AppShell>
              }
            />
            <Route
              path="/roles"
              element={
                <AppShell>
                  <RolesPage />
                </AppShell>
              }
            />

            {/* Public & Authenticated Standalone Routes */}
            <Route
              path="/"
              element={
                <PublicLayout>
                  <HomePage />
                </PublicLayout>
              }
            />
            <Route
              path="/opportunities/:category"
              element={
                <PublicLayout>
                  <OpportunityDiscoveryPage />
                </PublicLayout>
              }
            />
            <Route
              path="/auth"
              element={
                <PublicLayout>
                  <AuthPage />
                </PublicLayout>
              }
            />
            <Route
              path="/auth/callback"
              element={
                <PublicLayout>
                  <AuthCallbackPage />
                </PublicLayout>
              }
            />
            <Route
              path="/onboarding"
              element={
                <PublicLayout>
                  <ProtectedRoute allowIncompleteOnboarding>
                    <OnboardingPage />
                  </ProtectedRoute>
                </PublicLayout>
              }
            />
            <Route
              path="/portal/student"
              element={
                <PublicLayout>
                  <ProtectedRoute requiredRole="student">
                    <StudentPortal />
                  </ProtectedRoute>
                </PublicLayout>
              }
            />
            <Route
              path="/portal/recruiter"
              element={
                <PublicLayout>
                  <ProtectedRoute requiredRole="recruiter">
                    <RecruiterPortal />
                  </ProtectedRoute>
                </PublicLayout>
              }
            />
            <Route
              path="/portal/organizer"
              element={
                <PublicLayout>
                  <ProtectedRoute requiredRole="organizer">
                    <OrganizerPortal />
                  </ProtectedRoute>
                </PublicLayout>
              }
            />
            <Route
              path="/portal/college"
              element={
                <PublicLayout>
                  <ProtectedRoute requiredRole="college">
                    <CollegePortal />
                  </ProtectedRoute>
                </PublicLayout>
              }
            />
            <Route
              path="/portal/mentor"
              element={
                <PublicLayout>
                  <ProtectedRoute requiredRole="mentor">
                    <MentorPortal />
                  </ProtectedRoute>
                </PublicLayout>
              }
            />
            <Route
              path="/portal/government"
              element={
                <PublicLayout>
                  <ProtectedRoute requiredRole="government">
                    <GovernmentPortal />
                  </ProtectedRoute>
                </PublicLayout>
              }
            />
            <Route
              path="/portal/admin"
              element={
                <PublicLayout>
                  <ProtectedRoute requiredRole="admin">
                    <AdminPortal />
                  </ProtectedRoute>
                </PublicLayout>
              }
            />
            <Route path="*" element={<Navigate to="/auth" replace />} />
          </Routes>
          </Suspense>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
