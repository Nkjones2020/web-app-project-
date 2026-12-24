import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function ProtectedRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <div className="page-loading">Checking campus credentials...</div>;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children;
}

/** For posting. Asks for a verified email only when the API requires one. */
export function VerifiedRoute({ children }) {
  const { user } = useAuth();
  const location = useLocation();
  return (
    <ProtectedRoute>
      {user?.canPost ? children : <Navigate to="/verify-email" state={{ from: location }} replace />}
    </ProtectedRoute>
  );
}

export function AdminRoute({ children }) {
  const { isAuthenticated, isAdmin, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <div className="page-loading">Verifying administrative access...</div>;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (!isAdmin) {
    return <Navigate to="/" replace />;
  }

  return children;
}

