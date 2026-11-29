import React, { useState, useEffect, useRef, useCallback } from 'react';
import LoginPage  from './pages/LoginPage.jsx';
import Dashboard  from './pages/Dashboard.jsx';
import { authApi, emailsApi } from './services/api.js';

const POLL_INTERVAL_MS = 30_000; // mirror backend interval

export default function App() {
  const [authState,  setAuthState]  = useState('loading'); // 'loading' | 'unauthenticated' | 'authenticated'
  const [profile,    setProfile]    = useState(null);
  const [emails,     setEmails]     = useState([]);
  const [stats,      setStats]      = useState(null);
  const [syncing,    setSyncing]    = useState(false);
  const [syncError,  setSyncError]  = useState(null);
  const [authError,  setAuthError]  = useState(null);

  const pollTimer = useRef(null);

  // ── Parse URL params on mount (OAuth callback result) ────────────
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('auth_error')) {
      setAuthError(params.get('auth_error'));
      window.history.replaceState({}, '', '/');
    }
    if (params.get('auth_success')) {
      window.history.replaceState({}, '', '/');
    }
  }, []);

  // ── Check session on mount ────────────────────────────────────────
  useEffect(() => {
    authApi
      .getMe()
      .then((data) => {
        setProfile(data.profile);
        setAuthState('authenticated');
      })
      .catch(() => {
        setAuthState('unauthenticated');
      });
  }, []);

  // ── Frontend polling loop ─────────────────────────────────────────
  const startFrontendPolling = useCallback(() => {
    if (pollTimer.current) clearInterval(pollTimer.current);

    pollTimer.current = setInterval(async () => {
      try {
        const { emails: newEmails, stats: newStats } = await emailsApi.poll();
        setEmails(newEmails);
        setStats(newStats);
      } catch (err) {
        console.warn('[Frontend poll] Failed:', err.message);
      }
    }, POLL_INTERVAL_MS);
  }, []);

  const stopFrontendPolling = useCallback(() => {
    if (pollTimer.current) {
      clearInterval(pollTimer.current);
      pollTimer.current = null;
    }
  }, []);

  // ── Initial sync after login ──────────────────────────────────────
  const handleSync = useCallback(async () => {
    setSyncing(true);
    setSyncError(null);
    try {
      const result = await emailsApi.sync();
      // Fetch the full email list after sync
      const { emails: allEmails } = await emailsApi.getEmails();
      setEmails(allEmails);
      setStats(result.stats);
      startFrontendPolling();
    } catch (err) {
      const msg = err.response?.data?.error || err.message || 'Sync failed.';
      setSyncError(msg);

      // Session expired — go back to login
      if (err.response?.status === 401) {
        setAuthState('unauthenticated');
        stopFrontendPolling();
      }
    } finally {
      setSyncing(false);
    }
  }, [startFrontendPolling, stopFrontendPolling]);

  // ── Auto-sync on first auth ───────────────────────────────────────
  useEffect(() => {
    if (authState === 'authenticated') {
      handleSync();
    }
    return () => stopFrontendPolling();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authState]);

  // ── Logout ────────────────────────────────────────────────────────
  const handleLogout = async () => {
    stopFrontendPolling();
    await authApi.logout().catch(() => {});
    setAuthState('unauthenticated');
    setProfile(null);
    setEmails([]);
    setStats(null);
  };

  // ── Render ────────────────────────────────────────────────────────
  if (authState === 'loading') {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-slate-500 text-sm">Loading CampusMail AI…</p>
        </div>
      </div>
    );
  }

  if (authState === 'unauthenticated') {
    return <LoginPage error={authError} />;
  }

  return (
    <Dashboard
      profile={profile}
      emails={emails}
      stats={stats}
      syncing={syncing}
      syncError={syncError}
      onSync={handleSync}
      onLogout={handleLogout}
    />
  );
}
