/**
 * In-memory store for per-user email state.
 * Keyed by user's Google email address.
 *
 * Shape of each entry:
 * {
 *   processedIds:  Set<string>   — Gmail message IDs already analysed
 *   emails:        Array<object> — All analysed emails (newest first)
 *   lastSyncAt:    number        — Unix ms timestamp of last successful sync
 *   pollingActive: boolean       — Whether the 30-second polling loop is running
 *   pollingTimer:  NodeJS.Timeout | null
 * }
 */
const store = new Map();

function getUser(userId) {
  if (!store.has(userId)) {
    store.set(userId, {
      processedIds:  new Set(),
      emails:        [],
      lastSyncAt:    null,
      pollingActive: false,
      pollingTimer:  null,
    });
  }
  return store.get(userId);
}

function addEmails(userId, newEmails) {
  const user = getUser(userId);
  for (const email of newEmails) {
    user.processedIds.add(email.id);
    // Insert at the front (newest first)
    user.emails.unshift(email);
  }
  user.lastSyncAt = Date.now();
}

function getEmails(userId) {
  return getUser(userId).emails;
}

function getStats(userId) {
  const user = getUser(userId);
  const emails = user.emails;

  const totalAnalyzed   = emails.length;
  const pendingTasks    = emails.flatMap((e) => e.analysis?.tasks || []).filter(Boolean);
  const upcomingDeadlines = emails.flatMap((e) => e.analysis?.deadlines || []).filter(Boolean);
  const highPriority    = emails.filter((e) => e.analysis?.priority === 'High');
  const actionRequired  = emails.filter((e) => e.analysis?.actionRequired === true);

  return {
    totalAnalyzed,
    pendingTasksCount:       pendingTasks.length,
    upcomingDeadlinesCount:  upcomingDeadlines.length,
    highPriorityCount:       highPriority.length,
    actionRequiredCount:     actionRequired.length,
    lastSyncAt:              user.lastSyncAt,
    pollingActive:           user.pollingActive,
  };
}

function clearUser(userId) {
  const user = store.get(userId);
  if (user?.pollingTimer) clearInterval(user.pollingTimer);
  store.delete(userId);
}

module.exports = { getUser, addEmails, getEmails, getStats, clearUser };
