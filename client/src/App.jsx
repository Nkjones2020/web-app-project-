import React from 'react';
import { Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import { ProtectedRoute, VerifiedRoute, AdminRoute } from './components/ProtectedRoute';

import Home from './pages/Home';
import Browse from './pages/Browse';
import ItemDetail from './pages/ItemDetail';
import PostItem from './pages/PostItem';
import MyActivity from './pages/MyActivity';
import Admin from './pages/Admin';
import Login from './pages/Login';
import Signup from './pages/Signup';
import ForgotPassword from './pages/ForgotPassword';
import VerifyEmail from './pages/VerifyEmail';

export default function App() {
  return (
    <div className="app-wrapper">
      <Navbar />
      <main className="main-content" id="main-content">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/browse" element={<Browse />} />
          <Route path="/items/:id" element={<ItemDetail />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />

          {/* Logged-in routes */}
          <Route
            path="/post"
            element={
              <VerifiedRoute>
                <PostItem />
              </VerifiedRoute>
            }
          />
          <Route
            path="/verify-email"
            element={
              <ProtectedRoute>
                <VerifyEmail />
              </ProtectedRoute>
            }
          />
          <Route
            path="/activity"
            element={
              <ProtectedRoute>
                <MyActivity />
              </ProtectedRoute>
            }
          />

          {/* Admin only route */}
          <Route
            path="/admin"
            element={
              <AdminRoute>
                <Admin />
              </AdminRoute>
            }
          />

          {/* 404 Not Found Fallback */}
          <Route
            path="*"
            element={
              <div className="container py-5 text-center">
                <h2>Page Not Found</h2>
                <p>The page you are looking for does not exist on KNUST FindIt.</p>
                <a href="/" className="btn btn-primary mt-3">Return to Home</a>
              </div>
            }
          />
        </Routes>
      </main>
      <Footer />
    </div>
  );
}

