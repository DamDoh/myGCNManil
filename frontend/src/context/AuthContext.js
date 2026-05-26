import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authAPI } from '../lib/api';
import { setCurrentUser, clearAuthData, getCurrentUser, isAuthenticated } from '../lib/utils';

const AuthContext = createContext(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(getCurrentUser());
  const [loading, setLoading] = useState(true);
  const [isLoggedIn, setIsLoggedIn] = useState(isAuthenticated());

  useEffect(() => {
    const checkAuth = async () => {
      try {
        // Always try getMe() — httpOnly cookie persists across refreshes
        const response = await authAPI.getMe();
        setUser(response.data);
        setCurrentUser(response.data);
        setIsLoggedIn(true);
      } catch (error) {
        // 401 is expected when not logged in — silently clear state
        clearAuthData();
        setUser(null);
        setIsLoggedIn(false);
      }
      setLoading(false);
    };
    
    checkAuth();
  }, []);

  const login = async (email, password) => {
    const response = await authAPI.login({ email, password });
    const userData = response.data.user || response.data;
    // Backend now enforces account_status === "approved"
    if (userData && userData.account_status && userData.account_status !== "approved") {
      // Should not happen (server blocks), but defensive
      setIsLoggedIn(false);
      return { ...userData, loginBlocked: true };
    }
    setCurrentUser(userData);
    setUser(userData);
    setIsLoggedIn(true);
    return userData;
  };

  const register = async (data) => {
    const response = await authAPI.register(data);
    // New flow: register returns generic message, NO tokens/user for pending accounts.
    // User must verify email then wait for admin approval.
    const respData = response.data || {};
    if (respData.status && (respData.status.includes("pending") || respData.status === "pending_review")) {
      // Do not log the user in. Return the pending info for UI messaging.
      return {
        pending: true,
        message: respData.message || "Registration successful. Check email and await admin approval.",
        status: respData.status,
        email: respData.email
      };
    }
    // Legacy / direct approve path
    const userData = respData.user || respData;
    setCurrentUser(userData);
    setUser(userData);
    setIsLoggedIn(true);
    return userData;
  };

  const logout = async () => {
    try {
      await authAPI.logout();
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      clearAuthData();
      setUser(null);
      setIsLoggedIn(false);
    }
  };

  const updateUser = (updatedData) => {
    const newUser = { ...user, ...updatedData };
    setUser(newUser);
    setCurrentUser(newUser);
  };

  const loginWithUserData = useCallback((userData) => {
    setCurrentUser(userData);
    setUser(userData);
    setIsLoggedIn(true);
  }, []);

  const value = {
    user,
    loading,
    isLoggedIn,
    login,
    register,
    logout,
    updateUser,
    loginWithUserData,
    // New: enterprise approval status helpers
    accountStatus: user?.account_status || null,
    isApproved: !user?.account_status || user?.account_status === 'approved'
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
