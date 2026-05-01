// File: src/App.jsx
// COMPLETE FILE - Replace entire content

import React from 'react';
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate
} from 'react-router-dom';

// Contexts
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider }         from './context/ToastContext';

// Layout
import Dashboard from './pages/Dashboard';

// Pages - Auth
import Login from './pages/Login';

// Pages - Main
import DashboardHome  from './components/dashboard/DashboardHome';
import Students       from './pages/Students';
import Teachers       from './pages/Teachers';
import TeacherDetails from './pages/TeacherDetails';
import Courses        from './pages/Courses';
import Batches        from './pages/Batches';
import Payments       from './pages/Payments';
import DueFees        from './pages/DueFees';
import Attendance     from './pages/Attendance';
import Salary         from './pages/Salary';
import Reports        from './pages/Reports';

// Pages - Batch 1 New
import StudentProfile from './pages/StudentProfile';
import StudentIDCard  from './pages/StudentIDCard';
import PaymentReceipt from './pages/PaymentReceipt';
import Notices        from './pages/Notices';

// Common
import Loading from './components/common/Loading';


// ── Route Guards ──────────────────────────────────────────────

const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();
  if (loading) return <Loading fullScreen />;
  return isAuthenticated
    ? children
    : <Navigate to="/login" replace />;
};

const PublicRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();
  if (loading) return <Loading fullScreen />;
  return !isAuthenticated
    ? children
    : <Navigate to="/" replace />;
};


// ── All Routes ────────────────────────────────────────────────

const AppRoutes = () => (
  <Routes>

    {/* ── Public ── */}
    <Route
      path="/login"
      element={
        <PublicRoute>
          <Login />
        </PublicRoute>
      }
    />

    {/* ── Protected (inside Dashboard layout) ── */}
    <Route
      path="/"
      element={
        <ProtectedRoute>
          <Dashboard />
        </ProtectedRoute>
      }
    >
      {/* Dashboard Home */}
      <Route index element={<DashboardHome />} />

      {/* Students */}
      <Route path="students"                  element={<Students />}       />
      <Route path="students/:id/profile"      element={<StudentProfile />} />
      <Route path="students/idcard/:id"       element={<StudentIDCard />}  />

      {/* Teachers */}
      <Route path="teachers"                  element={<Teachers />}       />
      <Route path="teachers/:id"              element={<TeacherDetails />} />

      {/* Academic */}
      <Route path="courses"                   element={<Courses />}        />
      <Route path="batches"                   element={<Batches />}        />

      {/* Finance */}
      <Route path="payments"                  element={<Payments />}       />
      <Route path="payments/receipt/:id"      element={<PaymentReceipt />} />
      <Route path="due-fees"                  element={<DueFees />}        />
      <Route path="salary"                    element={<Salary />}         />

      {/* Operations */}
      <Route path="attendance"               element={<Attendance />}     />
      <Route path="notices"                  element={<Notices />}        />

      {/* Reports */}
      <Route path="reports"                  element={<Reports />}        />
    </Route>

    {/* ── Catch All ── */}
    <Route path="*" element={<Navigate to="/" replace />} />

  </Routes>
);


// ── App Root ──────────────────────────────────────────────────

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <AppRoutes />
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;