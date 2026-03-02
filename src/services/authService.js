import { OAuth2Client } from 'google-auth-library';

export async function getToken() {
  if (process.env.ACCESS_TOKEN) return process.env.ACCESS_TOKEN;
  const { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REDIRECT_URI, GOOGLE_REFRESH_TOKEN } = process.env;
  const client = new OAuth2Client(
    GOOGLE_CLIENT_ID,
    GOOGLE_CLIENT_SECRET,
    GOOGLE_REDIRECT_URI || 'https://oauth.pstmn.io/v1/callback'
  );
  client.setCredentials({ refresh_token: GOOGLE_REFRESH_TOKEN });
  const { credentials } = await client.refreshAccessToken();
  return credentials.access_token;
}
