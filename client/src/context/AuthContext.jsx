import React, { createContext, useContext, useEffect, useState } from 'react';
import { api, token, SESSION_ENDED } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  // True only while checking a saved login when the site first opens.
  const [loading, setLoading] = useState(() => !!token.get());

  useEffect(() => {
    localStorage.removeItem('knust_findit_user'); // left by older versions
    localStorage.removeItem('knust_findit_offline_db');

    const endSession = () => setUser(null);
    window.addEventListener(SESSION_ENDED, endSession);

    let active = true;
    if (token.get()) {
      api.getMe()
        .then((me) => active && setUser(me))
        .catch((err) => console.warn('Could not restore login:', err.message))
        .finally(() => active && setLoading(false));
    }
    return () => {
      active = false;
      window.removeEventListener(SESSION_ENDED, endSession);
    };
  }, []);

  const start = (session) => {
    token.set(session.token);
    setUser(session.user);
    return session.user;
  };

  const login = async (email, password) => start(await api.login(email, password));
  const signup = async (details) => start(await api.signup(details));

  const verifyEmail = async (code) => setUser(await api.verifyEmail(code));

  const logout = async () => {
    // Even if the server cannot be reached, this browser forgets the login.
    const request = api.logout().catch(() => {});
    token.clear();
    setUser(null);
    await request;
  };

  const value = {
    user,
    isAuthenticated: !!user,
    isAdmin: user?.role === 'admin',
    loading,
    login,
    signup,
    verifyEmail,
    logout
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
