const { google } = require('googleapis');

/**
 * Fetches the latest N emails from the user's Gmail inbox.
 *
 * @param {OAuth2Client} auth     - Authenticated OAuth2 client
 * @param {number}       maxResults - Number of emails to fetch (default 20)
 * @returns {Promise<Array>}      - Array of parsed email objects
 */
async function fetchLatestEmails(auth, maxResults = 20) {
  const gmail = google.gmail({ version: 'v1', auth });

  // 1. Get list of message IDs from INBOX
  const listRes = await gmail.users.messages.list({
    userId: 'me',
    maxResults,
    labelIds: ['INBOX'],
  });

  const messages = listRes.data.messages || [];
  if (messages.length === 0) return [];

  // 2. Fetch full details for each message in parallel
  const emailPromises = messages.map((msg) =>
    gmail.users.messages.get({
      userId: 'me',
      id: msg.id,
      format: 'full',
    })
  );

  const emailResponses = await Promise.all(emailPromises);

  return emailResponses.map((res) => parseEmailMessage(res.data));
}

/**
 * Fetches only NEW emails received after a given timestamp.
 *
 * @param {OAuth2Client} auth          - Authenticated OAuth2 client
 * @param {number}       afterTimestamp - Unix epoch seconds
 * @param {Set<string>}  processedIds   - Set of already-processed Gmail message IDs
 * @returns {Promise<Array>}
 */
async function fetchNewEmails(auth, afterTimestamp, processedIds = new Set()) {
  const gmail = google.gmail({ version: 'v1', auth });

  // Gmail query: messages newer than the timestamp
  const afterSeconds = Math.floor(afterTimestamp / 1000);
  const query = `in:inbox after:${afterSeconds}`;

  const listRes = await gmail.users.messages.list({
    userId: 'me',
    maxResults: 10,
    q: query,
  });

  const messages = listRes.data.messages || [];

  // Filter out already-processed messages
  const newMessages = messages.filter((msg) => !processedIds.has(msg.id));
  if (newMessages.length === 0) return [];

  const emailPromises = newMessages.map((msg) =>
    gmail.users.messages.get({
      userId: 'me',
      id: msg.id,
      format: 'full',
    })
  );

  const emailResponses = await Promise.all(emailPromises);
  return emailResponses.map((res) => parseEmailMessage(res.data));
}

/**
 * Extracts a clean, human-readable body from a Gmail message payload.
 * Handles plain text, HTML, and multipart messages.
 */
function extractBody(payload) {
  if (!payload) return '';

  // Direct body data
  if (payload.body && payload.body.data) {
    const decoded = Buffer.from(payload.body.data, 'base64').toString('utf-8');
    if (payload.mimeType === 'text/html') {
      return stripHtml(decoded);
    }
    return decoded;
  }

  // Multipart — walk the parts tree
  if (payload.parts && payload.parts.length > 0) {
    // Prefer text/plain; fall back to text/html
    const plainPart = findPart(payload.parts, 'text/plain');
    const htmlPart  = findPart(payload.parts, 'text/html');

    const chosen = plainPart || htmlPart;
    if (chosen && chosen.body && chosen.body.data) {
      const decoded = Buffer.from(chosen.body.data, 'base64').toString('utf-8');
      return chosen.mimeType === 'text/html' ? stripHtml(decoded) : decoded;
    }
  }

  return '';
}

function findPart(parts, mimeType) {
  for (const part of parts) {
    if (part.mimeType === mimeType) return part;
    if (part.parts) {
      const found = findPart(part.parts, mimeType);
      if (found) return found;
    }
  }
  return null;
}

function stripHtml(html) {
  return html
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function getHeader(headers, name) {
  const header = headers.find(
    (h) => h.name.toLowerCase() === name.toLowerCase()
  );
  return header ? header.value : '';
}

function parseEmailMessage(message) {
  const headers = message.payload?.headers || [];
  const subject = getHeader(headers, 'Subject') || '(No Subject)';
  const from    = getHeader(headers, 'From')    || 'Unknown Sender';
  const to      = getHeader(headers, 'To')      || '';
  const date    = getHeader(headers, 'Date')    || '';

  const body = extractBody(message.payload);
  // Truncate body to avoid huge Gemini prompts
  const bodyPreview = body.slice(0, 2000);

  return {
    id:          message.id,
    threadId:    message.threadId,
    subject,
    from,
    to,
    date,
    snippet:     message.snippet || '',
    body:        bodyPreview,
    receivedAt:  parseInt(message.internalDate || Date.now(), 10),
    labels:      message.labelIds || [],
  };
}

module.exports = { fetchLatestEmails, fetchNewEmails };
