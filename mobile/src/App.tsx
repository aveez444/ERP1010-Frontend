import { Component, lazy, Suspense, type ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { ToastHost } from './components/Toast';
import { Button, Skeleton } from './components/ui';
import { AuthProvider, useAuth } from './lib/auth';
import Login from './pages/Login';
import Today from './pages/Today';

// Today (the punch screen) loads with the app; the other screens load when first opened.
const CalendarPage = lazy(() => import('./pages/CalendarPage'));
const LeavePage = lazy(() => import('./pages/LeavePage'));
const ApplyLeave = lazy(() => import('./pages/ApplyLeave'));
const GoalsPage = lazy(() => import('./pages/GoalsPage'));
const GoalDetail = lazy(() => import('./pages/GoalDetail'));

class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="page center">
        <h1 className="page-title">Something went wrong</h1>
        <p className="muted">Please reload the app. If it keeps happening, tell your HR team.</p>
        <Button onClick={() => window.location.reload()} icon="refresh">Reload</Button>
      </div>
    );
  }
}

function Routed() {
  const { status } = useAuth();
  if (status !== 'signedIn') {
    return (
      <Routes>
        <Route path="*" element={<Login />} />
      </Routes>
    );
  }
  return (
    <Suspense fallback={<div className="page"><Skeleton lines={4} /></div>}>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Today />} />
          <Route path="calendar" element={<CalendarPage />} />
          <Route path="leave" element={<LeavePage />} />
          <Route path="leave/apply" element={<ApplyLeave />} />
          <Route path="goals" element={<GoalsPage />} />
          <Route path="goals/:id" element={<GoalDetail />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </Suspense>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '')}>
          <Routed />
        </BrowserRouter>
        <ToastHost />
      </AuthProvider>
    </ErrorBoundary>
  );
}
