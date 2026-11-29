import axios from 'axios';

// All requests go through Vite's proxy to http://localhost:3001
const api = axios.create({
  baseURL: '/api',
  withCredentials: true, // send session cookies
  timeout: 60_000,       // 60s — Gemini analysis can take a few seconds
});

// ─── Auth ────────────────────────────────────────────────────────────────────
export const authApi = {
  /**
   * Returns current session user, or throws 401 if not authenticated.
   */
  getMe: () => axios.get('/auth/me', { withCredentials: true }).then((r) => r.data),

  /**
   * Redirects the browser to the Google OAuth consent screen.
   * (This is NOT an API call — it's a full page redirect.)
   */
  loginWithGoogle: () => {
    window.location.href = '/auth/google';
  },

  logout: () =>
    axios.post('/auth/logout', {}, { withCredentials: true }).then((r) => r.data),
};

// ─── Emails ──────────────────────────────────────────────────────────────────
export const emailsApi = {
  /**
   * Trigger initial sync (fetch + analyse latest 20 emails, start polling).
   */
  sync: () => api.post('/emails/sync').then((r) => r.data),

  /**
   * Get all analysed emails.
   */
  getEmails: () => api.get('/emails').then((r) => r.data),

  /**
   * Get dashboard stats.
   */
  getStats: () => api.get('/emails/stats').then((r) => r.data),

  /**
   * Poll for latest emails + stats (called every 30 s from the frontend).
   */
  poll: () => api.get('/emails/poll').then((r) => r.data),
};

export default api;
