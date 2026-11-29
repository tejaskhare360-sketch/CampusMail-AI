const { getAuthenticatedClient } = require('./googleAuth');
const { fetchNewEmails }         = require('./gmailService');
const { analyzeEmails }          = require('./geminiService');
const emailStore                 = require('./emailStore');

const POLL_INTERVAL_MS = 30_000; // 30 seconds

/**
 * Starts (or restarts) the 30-second polling loop for a user.
 *
 * @param {string} userId  - User's email address
 * @param {object} tokens  - OAuth tokens (may be mutated by auto-refresh)
 */
function startPolling(userId, tokens) {
  const user = emailStore.getUser(userId);

  // Avoid duplicate loops
  if (user.pollingTimer) {
    clearInterval(user.pollingTimer);
    user.pollingTimer = null;
  }

  user.pollingActive = true;
  console.log(`[Polling] Started for ${userId} (every ${POLL_INTERVAL_MS / 1000}s)`);

  user.pollingTimer = setInterval(async () => {
    await pollOnce(userId, tokens);
  }, POLL_INTERVAL_MS);
}

/**
 * Runs a single polling cycle: fetch new emails → analyse → store.
 */
async function pollOnce(userId, tokens) {
  try {
    const user = emailStore.getUser(userId);

    // Use the timestamp of the most recent email we know about (or 1 hour ago)
    const sinceTs = user.lastSyncAt
      ? user.lastSyncAt - 5_000  // 5-second overlap to avoid missing messages
      : Date.now() - 60 * 60 * 1000;

    const auth     = getAuthenticatedClient(tokens);
    const newEmails = await fetchNewEmails(auth, sinceTs, user.processedIds);

    if (newEmails.length === 0) {
      // Update the heartbeat timestamp even when nothing is new
      user.lastSyncAt = Date.now();
      console.log(`[Polling] ${userId}: No new emails.`);
      return;
    }

    console.log(`[Polling] ${userId}: ${newEmails.length} new email(s) — sending to Gemini…`);
    const analysed = await analyzeEmails(newEmails);
    emailStore.addEmails(userId, analysed);

    console.log(`[Polling] ${userId}: Stored ${analysed.length} email(s). Total: ${emailStore.getEmails(userId).length}`);
  } catch (err) {
    console.error(`[Polling] Error for ${userId}:`, err.message);
  }
}

function stopPolling(userId) {
  const user = emailStore.getUser(userId);
  if (user.pollingTimer) {
    clearInterval(user.pollingTimer);
    user.pollingTimer = null;
  }
  user.pollingActive = false;
  console.log(`[Polling] Stopped for ${userId}`);
}

module.exports = { startPolling, stopPolling, pollOnce };
