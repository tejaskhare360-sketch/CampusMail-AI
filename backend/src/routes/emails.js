const express = require('express');
const { getAuthenticatedClient } = require('../services/googleAuth');
const { fetchLatestEmails }      = require('../services/gmailService');
const { analyzeEmails }          = require('../services/geminiService');
const emailStore                  = require('../services/emailStore');
const { startPolling, stopPolling } = require('../services/pollingService');

const router = express.Router();

// ─── Auth middleware ─────────────────────────────────────────────────────────
function requireAuth(req, res, next) {
  if (!req.session.userId || !req.session.tokens) {
    return res.status(401).json({ error: 'Not authenticated. Please log in.' });
  }
  next();
}

// ─── POST /api/emails/sync ───────────────────────────────────────────────────
// Initial sync: fetch the latest 20 emails, analyse them, start polling
router.post('/sync', requireAuth, async (req, res) => {
  const userId = req.session.userId;
  const tokens = req.session.tokens;

  try {
    const auth   = getAuthenticatedClient(tokens);
    const user   = emailStore.getUser(userId);

    // Determine how many to fetch (skip already-known emails on re-sync)
    const emails = await fetchLatestEmails(auth, 20);

    // Filter out already-processed emails
    const fresh = emails.filter((e) => !user.processedIds.has(e.id));

    if (fresh.length === 0) {
      // Start/restart polling even if nothing is new
      startPolling(userId, tokens);
      return res.json({
        message:    'Already up to date.',
        newEmails:  0,
        totalEmails: emailStore.getEmails(userId).length,
        stats:      emailStore.getStats(userId),
      });
    }

    console.log(`[Sync] ${userId}: Analysing ${fresh.length} email(s)…`);

    // Analyse via Gemini (this may take a few seconds)
    const analysed = await analyzeEmails(fresh);
    emailStore.addEmails(userId, analysed);

    // Start the 30-second background polling loop
    startPolling(userId, tokens);

    res.json({
      message:    `Synced ${analysed.length} email(s).`,
      newEmails:  analysed.length,
      totalEmails: emailStore.getEmails(userId).length,
      stats:      emailStore.getStats(userId),
    });
  } catch (err) {
    console.error('[Sync] Error:', err.message);
    if (err.code === 401 || err.message?.includes('invalid_grant')) {
      return res.status(401).json({ error: 'Session expired. Please log in again.' });
    }
    res.status(500).json({ error: `Sync failed: ${err.message}` });
  }
});

// ─── GET /api/emails ─────────────────────────────────────────────────────────
// Returns all analysed emails for the current user
router.get('/', requireAuth, (req, res) => {
  const userId = req.session.userId;
  const emails = emailStore.getEmails(userId);
  res.json({ emails });
});

// ─── GET /api/emails/stats ───────────────────────────────────────────────────
// Returns aggregated stats for the dashboard
router.get('/stats', requireAuth, (req, res) => {
  const userId = req.session.userId;
  const stats  = emailStore.getStats(userId);
  res.json(stats);
});

// ─── GET /api/emails/poll ────────────────────────────────────────────────────
// Called by the frontend every 30 s to get the latest emails + stats
router.get('/poll', requireAuth, (req, res) => {
  const userId = req.session.userId;
  const emails = emailStore.getEmails(userId);
  const stats  = emailStore.getStats(userId);
  res.json({ emails, stats });
});

// ─── POST /api/emails/stop-polling ──────────────────────────────────────────
router.post('/stop-polling', requireAuth, (req, res) => {
  stopPolling(req.session.userId);
  res.json({ success: true });
});

module.exports = router;
