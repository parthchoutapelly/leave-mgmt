import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import "./index.css";

import LoginPage from "./pages/LoginPage";
import DashboardPage from "./pages/DashboardPage";
import SubmitPage from "./pages/SubmitPage";
import ManagerDashboardPage from "./pages/ManagerDashboardPage";
import HRDashboardPage from "./pages/HRDashboardPage";

/**
 * Protected route — redirects to / if no employee_id in localStorage.
 * Optionally restricts to a specific role.
 */
function Protected({ children, allowedRole }) {
  const id = localStorage.getItem("employee_id");
  const role = localStorage.getItem("employee_role");
  if (!id) return <Navigate to="/" replace />;
  if (allowedRole && role !== allowedRole) return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LoginPage />} />

        {/* Employee */}
        <Route
          path="/dashboard"
          element={
            <Protected allowedRole="employee">
              <DashboardPage />
            </Protected>
          }
        />
        <Route
          path="/submit"
          element={
            <Protected allowedRole="employee">
              <SubmitPage />
            </Protected>
          }
        />
        <Route
          path="/apply"
          element={
            <Protected allowedRole="employee">
              <SubmitPage />
            </Protected>
          }
        />

        {/* Manager */}
        <Route
          path="/manager"
          element={
            <Protected allowedRole="manager">
              <ManagerDashboardPage />
            </Protected>
          }
        />

        {/* HR */}
        <Route
          path="/hr"
          element={
            <Protected allowedRole="hr">
              <HRDashboardPage />
            </Protected>
          }
        />

        {/* Catch-all */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
