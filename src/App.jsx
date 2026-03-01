import React, { useState } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { ThemeProvider } from "./context/ThemeContext";
import Layout from "./components/Layout";
import LoginPage from "./pages/LoginPage";
import OverviewPage from "./pages/OverviewPage";
import UsersPage from "./pages/UsersPage";
import SubmissionsPage from "./pages/SubmissionsPage";
import RegisterUserPage from "./pages/RegisterUserPage";

function ProtectedRoutes() {
  const { profile, loading } = useAuth();
  const [selectedOrg, setSelectedOrg] = useState(null);

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
    </div>
  );
  if (!profile) return <Navigate to="/login" replace />;

  const isSuperAdmin = profile?.role === "superAdmin";
  const orgKey = isSuperAdmin ? (selectedOrg || "super") : profile?.organizationId || "orgB";

  return (
    <ThemeProvider orgKey={orgKey}>
      <Routes>
        <Route element={<Layout selectedOrg={selectedOrg} setSelectedOrg={setSelectedOrg} />}>
          <Route index element={<OverviewPage selectedOrg={selectedOrg} />} />
          <Route path="users" element={<UsersPage selectedOrg={selectedOrg} />} />
          <Route path="submissions" element={<SubmissionsPage selectedOrg={selectedOrg} />} />
          {profile?.role === "superAdmin" && (
            <Route path="register-user" element={<RegisterUserPage />} />
          )}
        </Route>
      </Routes>
    </ThemeProvider>
  );
}

function AppRoutes() {
  const { profile, loading } = useAuth();

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
    </div>
  );

  return (
    <Routes>
      <Route path="/login" element={profile ? <Navigate to="/" replace /> : <LoginPage />} />
      <Route path="/*" element={<ProtectedRoutes />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  );
}
