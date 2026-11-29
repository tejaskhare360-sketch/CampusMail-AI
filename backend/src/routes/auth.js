const express = require('express');
const { google } = require('googleapis');
const { getOAuth2Client } = require('../services/googleAuth');
const { clearUser } = require('../services/emailStore');
const { stopPolling } = require('../services/pollingService');

const router = express.Router();

// Gmail read-only scope + user profile
const SCOPES = [
  'https://www.googleapis.com/auth/gmail.readonly',
  'https://www.googleapis.com/auth/userinfo.email',
  'https://www.googleapis.com/auth/userinfo.profile',
];

// ─── GET /auth/google ────────────────────────────────────────────────────────
// Redirects the user to Google's OAuth consent screen
router.get('/google', (req, res) => {
  const oauth2Client = getOAuth2Client();
  const url = oauth2Client.generateAuthUrl({
    access_type: 'offline',   // request refresh token
    prompt: 'consent',        // force consent so we always get a refresh token
    scope: SCOPES,
  });
  res.redirect(url);
});

// ─── GET /auth/google/callback ───────────────────────────────────────────────
// Google redirects here after the user grants permission
router.get('/google/callback', async (req, res) => {
  const { code, error } = req.query;

  if (error) {
    console.error('[Auth] OAuth error:', error);
    return res.redirect(`${process.env.FRONTEND_URL}?auth_error=${encodeURIComponent(error)}`);
  }

  if (!code) {
    return res.redirect(`${process.env.FRONTEND_URL}?auth_error=missing_code`);
  }

  try {
    const oauth2Client = getOAuth2Client();
    const { tokens } = await oauth2Client.getToken(code);
    oauth2Client.setCredentials(tokens);

    // Fetch the user's profile
    const oauth2 = google.oauth2({ version: 'v2', auth: oauth2Client });
    const { data: profile } = await oauth2.userinfo.get();

    // Store tokens and user info in the session (server-side)
    req.session.tokens  = tokens;
    req.session.userId  = profile.email;
    req.session.profile = {
      email:   profile.email,
      name:    profile.name,
      picture: profile.picture,
    };

    console.log(`[Auth] User authenticated: ${profile.email}`);

    // Redirect back to the frontend — the app will detect the session
    res.redirect(`${process.env.FRONTEND_URL}?auth_success=true`);
  } catch (err) {
    console.error('[Auth] Token exchange failed:', err.message);
    res.redirect(`${process.env.FRONTEND_URL}?auth_error=${encodeURIComponent('token_exchange_failed')}`);
  }
});

// ─── GET /auth/me ────────────────────────────────────────────────────────────
// Returns current session user info (or 401 if not logged in)
router.get('/me', (req, res) => {
  if (!req.session.userId) {
    return res.status(401).json({ error: 'Not authenticated' });
  }
  res.json({
    userId:  req.session.userId,
    profile: req.session.profile,
    authenticated: true,
  });
});

// ─── POST /auth/logout ───────────────────────────────────────────────────────
router.post('/logout', (req, res) => {
  const userId = req.session.userId;
  if (userId) {
    stopPolling(userId);
    clearUser(userId);
  }
  req.session.destroy(() => {
    res.json({ success: true });
  });
});

module.exports = router;
