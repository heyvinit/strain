import 'react-native-url-polyfill/auto';
import * as SecureStore from 'expo-secure-store';
import { createClient, type SupportedStorage } from '@supabase/supabase-js';
import Constants from 'expo-constants';
import type { DbUserLite, DbUserRaceLite } from '@myrace/shared';

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL ?? Constants.expoConfig?.extra?.supabaseUrl;
const SUPABASE_ANON_KEY =
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? Constants.expoConfig?.extra?.supabaseAnonKey;

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  // Throwing here surfaces config issues immediately in dev rather than as cryptic auth failures later.
  throw new Error(
    'Missing Supabase config. Set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY.',
  );
}

// iOS Keychain via expo-secure-store. SecureStore is sync-only on Android <23
// but the supabase client only ever calls these async, so an async wrapper is fine.
const secureStorage: SupportedStorage = {
  getItem: (key) => SecureStore.getItemAsync(key),
  setItem: (key, value) => SecureStore.setItemAsync(key, value),
  removeItem: (key) => SecureStore.deleteItemAsync(key),
};

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    storage: secureStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

// ─── DB types ──────────────────────────────────────────────────────────────
// Full row shapes (the lite shapes in @myrace/shared cover what passport logic
// needs; mobile screens need the rest of the columns too).

export interface DbUser extends DbUserLite {
  strava_id: number | null;
  google_id: string | null;
  email: string | null;
  email_pre_race: boolean;
  email_post_race: boolean;
  club_name: string | null;
  auth_user_id: string | null;
  created_at: string;
}

export interface DbUserRace extends DbUserRaceLite {
  user_id: string;
  distance_meters: number | null;
  gun_time: string | null;
  pace: string | null;
  bib_number: string | null;
  overall_position: string | null;
  category_position: string | null;
  category: string | null;
  photo_url: string | null;
  result_url: string | null;
  timing_platform: string | null;
  strava_activity_id: number | null;
  is_pb: boolean;
  pre_race_email_sent: boolean;
  post_race_email_sent: boolean;
  created_at: string;
}

export interface DbProviderConnection {
  id: string;
  user_id: string;
  provider: 'strava' | 'garmin' | 'coros';
  provider_user_id: string | null;
  access_token: string;
  refresh_token: string | null;
  expires_at: string | null;
  scope: string | null;
  connected_at: string;
  updated_at: string;
}
