const { google } = require('googleapis');

/**
 * Creates and returns an OAuth2 client configured with app credentials.
 */
function getOAuth2Client() {
  return new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_REDIRECT_URI
  );
}

/**
 * Builds an OAuth2 client pre-loaded with a user's stored tokens.
 * Automatically refreshes the access token if it has expired.
 *
 * @param {object} tokens - { access_token, refresh_token, expiry_date, ... }
 * @returns {OAuth2Client}
 */
function getAuthenticatedClient(tokens) {
  const oauth2Client = getOAuth2Client();
  oauth2Client.setCredentials(tokens);

  // Automatically persist refreshed tokens back to the session
  oauth2Client.on('tokens', (newTokens) => {
    if (newTokens.refresh_token) {
      tokens.refresh_token = newTokens.refresh_token;
    }
    tokens.access_token = newTokens.access_token;
    tokens.expiry_date = newTokens.expiry_date;
  });

  return oauth2Client;
}

module.exports = { getOAuth2Client, getAuthenticatedClient };
