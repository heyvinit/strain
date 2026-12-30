import * as AuthSession from 'expo-auth-session';
import * as Linking from 'expo-linking';
import Constants from 'expo-constants';

const STRAVA_AUTH_URL = 'https://www.strava.com/oauth/mobile/authorize';
const STRAVA_TOKEN_URL = 'https://www.strava.com/oauth/token';

const STRAVA_CLIENT_ID =
  process.env.EXPO_PUBLIC_STRAVA_CLIENT_ID ??
  (Constants.expoConfig?.extra?.stravaClientId as string | undefined);

if (!STRAVA_CLIENT_ID) {
  console.warn('[strava] STRAVA_CLIENT_ID not configured (set EXPO_PUBLIC_STRAVA_CLIENT_ID)');
}

const DISCOVERY = {
  authorizationEndpoint: STRAVA_AUTH_URL,
  tokenEndpoint: STRAVA_TOKEN_URL,
};

export const STRAVA_SCOPES = ['read', 'activity:read_all', 'profile:read_all'] as const;

export interface StravaAuthResult {
  code: string;
  scope: string;
  state?: string;
}

/** Drive Strava OAuth in a system browser and resolve to an authorization code.
 * The code is exchanged for tokens server-side via `/api/strava/connect/mobile`,
 * so the client never sees the client secret. */
export async function startStravaAuth(): Promise<StravaAuthResult | null> {
  if (!STRAVA_CLIENT_ID) {
    throw new Error('Strava is not configured.');
  }

  const redirectUri = Linking.createURL('strava-callback');

  const request = new AuthSession.AuthRequest({
    clientId: STRAVA_CLIENT_ID,
    scopes: [...STRAVA_SCOPES],
    redirectUri,
    responseType: AuthSession.ResponseType.Code,
    usePKCE: false,
    extraParams: {
      approval_prompt: 'auto',
    },
  });

  await request.makeAuthUrlAsync(DISCOVERY);
  const result = await request.promptAsync(DISCOVERY);

  if (result.type !== 'success') return null;

  const code = (result.params as Record<string, string>).code;
  const scope = (result.params as Record<string, string>).scope ?? '';
  const state = (result.params as Record<string, string>).state;

  if (!code) throw new Error('Strava did not return an authorization code.');
  return { code, scope, state };
}
