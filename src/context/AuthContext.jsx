import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { adminLogin, getAuthToken, logoutSession, onAuthExpired, verifySession } from '../services/api';

const AuthContext = createContext(null);
const AUTH_STORAGE_KEY = 'secure_exam_auth_user';

const readSavedUser = () => {
  try {
    // A profile without a server token (saved by an older version) is not a session
    if (!getAuthToken()) return null;
    const saved = localStorage.getItem(AUTH_STORAGE_KEY);
    return saved ? JSON.parse(saved) : null;
  } catch {
    return null;
  }
};

const saveUser = (user) => {
  try {
    if (user) localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(user));
    else localStorage.removeItem(AUTH_STORAGE_KEY);
  } catch {}
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readSavedUser);
  // Message shown on the login screen after a forced logout
  const [sessionMessage, setSessionMessage] = useState('');

  const clearLocalSession = useCallback((message = '') => {
    setUser(null);
    saveUser(null);
    setSessionMessage(message);
  }, []);

  // Any 401 from the API ends the session everywhere in the app
  useEffect(
    () => onAuthExpired((message) => clearLocalSession(message || 'เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่')),
    [clearLocalSession]
  );

  // Re-validate a remembered session on startup (offline keeps the session)
  useEffect(() => {
    if (!user) return;
    verifySession().then((res) => {
      if (res?.success && res.user) {
        setUser(res.user);
        saveUser(res.user);
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const login = async (email, password) => {
    const res = await adminLogin(email, password);
    if (res?.success && res.user) {
      setUser(res.user);
      saveUser(res.user);
      setSessionMessage('');
      return { success: true, user: res.user };
    }
    return { success: false, error: res?.error || 'อีเมลหรือรหัสผ่านไม่ถูกต้อง' };
  };

  const logout = async () => {
    clearLocalSession('');
    await logoutSession();
  };

  return (
    <AuthContext.Provider
      value={{ user, isAuthenticated: Boolean(user), login, logout, sessionMessage, clearSessionMessage: () => setSessionMessage('') }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
}
