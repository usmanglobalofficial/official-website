import React, { useEffect, useState } from 'react';
import AdminLogin, { AUTH_STORAGE_KEY } from './AdminLogin';
import { base44 } from '@/api/base44Client';

export default function ProtectedAdminRoute({ children }) {
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);

  const checkAuth = async () => {
    // 1. Check local admin session first
    try {
      const stored = localStorage.getItem(AUTH_STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed && (parsed.role === 'admin' || parsed.username === 'super_admin' || parsed.username === 'admin')) {
          setUser(parsed);
          setLoading(false);
          return;
        }
      }
    } catch (e) {
      console.warn('Failed to parse local admin session', e);
    }

    // 2. Fallback to base44 auth check if available
    try {
      const base44User = await base44.auth.me();
      if (base44User && (base44User.role === 'admin' || base44User.role === 'content_manager')) {
        setUser(base44User);
        setLoading(false);
        return;
      }
    } catch {
      // not logged in via base44
    }

    setUser(null);
    setLoading(false);
  };

  useEffect(() => {
    checkAuth();

    // Listen for storage changes or custom logout events
    const handleAuthChange = () => checkAuth();
    window.addEventListener('storage', handleAuthChange);
    window.addEventListener('admin-auth-changed', handleAuthChange);

    return () => {
      window.removeEventListener('storage', handleAuthChange);
      window.removeEventListener('admin-auth-changed', handleAuthChange);
    };
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-950">
        <div className="w-8 h-8 border-4 border-slate-700 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) {
    return <AdminLogin onLoginSuccess={(adminUser) => setUser(adminUser)} />;
  }

  return children;
}
