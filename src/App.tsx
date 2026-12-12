import React from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { ToastContainer } from "./components/ToastContainer";
import { AppProvider, useApp } from "./context/AppContext";
import { DashboardLayout } from "./layouts/DashboardLayout";
import { AdminAnalyticsPage } from "./pages/AdminAnalyticsPage";
import { AuthPage } from "./pages/AuthPage";
import { DashboardPage } from "./pages/DashboardPage";
import { FloodWatchPage } from "./pages/FloodWatchPage";
import { LandingPage } from "./pages/LandingPage";
import { MapExplorerPage } from "./pages/MapExplorerPage";
import { OfficerDashboardPage } from "./pages/OfficerDashboardPage";
import { SmartReportingPage } from "./pages/SmartReportingPage";
import { WasteManagementPage } from "./pages/WasteManagementPage";
import { UserRole } from "./types";

function RequireAuth({
  children,
  allowedRoles,
}: {
  children: React.ReactNode;
  allowedRoles?: UserRole[];
}) {
  const { currentUser } = useApp();

  if (!currentUser) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(currentUser.role)) {
    return <Navigate to="/app" replace />;
  }

  return <>{children}</>;
}

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<AuthPage initialMode="login" />} />
          <Route path="/register" element={<AuthPage initialMode="register" />} />

          <Route
            path="/app"
            element={
              <RequireAuth>
                <DashboardLayout />
              </RequireAuth>
            }
          >
            <Route index element={<DashboardPage />} />
            <Route path="lapor" element={<SmartReportingPage />} />
            <Route path="sampah" element={<WasteManagementPage />} />
            <Route path="banjir" element={<FloodWatchPage />} />
            <Route path="peta" element={<MapExplorerPage />} />
            <Route
              path="petugas"
              element={
                <RequireAuth allowedRoles={["petugas", "admin"]}>
                  <OfficerDashboardPage />
                </RequireAuth>
              }
            />
            <Route
              path="admin"
              element={
                <RequireAuth allowedRoles={["admin"]}>
                  <AdminAnalyticsPage />
                </RequireAuth>
              }
            />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
      <ToastContainer />
    </AppProvider>
  );
}
