import React, { createContext, useContext, useState, useEffect } from 'react';
import { authApi } from '../services/api.js';

const AuthContext = createContext(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [role, setRole] = useState(null);
  const [userData, setUserData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState('DASHBOARD');

  const checkAuth = async () => {
    const token = localStorage.getItem('token');
    if (token) {
      try {
        const data = await authApi.me();
        setUser(data);
        setUserData(data);
        setRole(data.role);
        if (data.role === 'EMPLOYEE' && view === 'DASHBOARD') {
          setView('PORTAL');
        }
      } catch (err) {
        console.error('Session expired', err);
        localStorage.removeItem('token');
      }
    }
    setLoading(false);
  };

  useEffect(() => {
    checkAuth();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const signIn = async (email, password) => {
    setLoading(true);
    try {
      let data;
      try {
        data = await authApi.login({ email, password });
      } catch (e) {
        // Fallback or registration logic if needed
        throw e;
      }
      
      localStorage.setItem('token', data.token);
      const fullProfile = await authApi.me();
      
      setUser(fullProfile);
      setUserData(fullProfile);
      setRole(fullProfile.role);
      
      if (fullProfile.role === 'EMPLOYEE') setView('PORTAL');
      return fullProfile;
    } catch (err) {
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const signOut = async () => {
    authApi.logout();
    setUser(null);
    setRole(null);
    setUserData(null);
    setView('DASHBOARD');
  };

  return (
    <AuthContext.Provider value={{ user, role, userData, loading, view, setView, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  );
};
