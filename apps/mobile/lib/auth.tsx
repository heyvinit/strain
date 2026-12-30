import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import * as AppleAuthentication from 'expo-apple-authentication';
import * as Crypto from 'expo-crypto';
import {
  GoogleSignin,
  statusCodes,
  type GoogleSigninButtonProps,
} from '@react-native-google-signin/google-signin';
import { Platform } from 'react-native';
import Constants from 'expo-constants';

import { supabase, type DbUser } from './supabase';

// ─── Google config ────────────────────────────────────────────────────────────
// iOS client ID is required when using nonce-based ID token flow with Supabase.
// Set in app.json `extra.googleIosClientId` or as EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID.

const GOOGLE_IOS_CLIENT_ID =
  process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID ??
  (Constants.expoConfig?.extra?.googleIosClientId as string | undefined);

const GOOGLE_WEB_CLIENT_ID =
  process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID ??
  (Constants.expoConfig?.extra?.googleWebClientId as string | undefined);

let googleConfigured = false;
function configureGoogleOnce() {
  if (googleConfigured) return;
  GoogleSignin.configure({
    iosClientId: GOOGLE_IOS_CLIENT_ID,
    webClientId: GOOGLE_WEB_CLIENT_ID,
    // Supabase requires the ID token, not the access token.
    scopes: ['profile', 'email'],
  });
  googleConfigured = true;
}

// ─── Context ──────────────────────────────────────────────────────────────────

interface AuthContextValue {
  session: Session | null;
  isLoading: boolean;
  signInWithApple: () => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setSession(data.session ?? null);
      setIsLoading(false);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession ?? null);
      setIsLoading(false);
      if (newSession) {
        // Fire and forget — ensures a public.users row exists and links to auth.uid().
        linkOrCreateUserRow(newSession).catch((err) => {
          console.warn('[auth] linkOrCreateUserRow failed', err);
        });
      }
    });

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      isLoading,
      async signInWithApple() {
        if (Platform.OS !== 'ios') {
          throw new Error('Sign in with Apple is only available on iOS.');
        }
        const rawNonce = Array.from(await Crypto.getRandomBytesAsync(16))
          .map((b) => b.toString(16).padStart(2, '0'))
          .join('');
        const hashedNonce = await Crypto.digestStringAsync(
          Crypto.CryptoDigestAlgorithm.SHA256,
          rawNonce,
        );
        const credential = await AppleAuthentication.signInAsync({
          requestedScopes: [
            AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
            AppleAuthentication.AppleAuthenticationScope.EMAIL,
          ],
          nonce: hashedNonce,
        });
        if (!credential.identityToken) {
          throw new Error('Apple sign-in did not return an identity token.');
        }
        const { error } = await supabase.auth.signInWithIdToken({
          provider: 'apple',
          token: credential.identityToken,
          nonce: rawNonce,
        });
        if (error) throw error;
      },
      async signInWithGoogle() {
        configureGoogleOnce();
        await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: false });
        const result = await GoogleSignin.signIn();
        const idToken = result.data?.idToken;
        if (!idToken) {
          if ((result as any).type === 'cancelled') return;
          throw new Error('Google sign-in did not return an ID token.');
        }
        const { error } = await supabase.auth.signInWithIdToken({
          provider: 'google',
          token: idToken,
        });
        if (error) throw error;
      },
      async signOut() {
        try {
          configureGoogleOnce();
          await GoogleSignin.signOut().catch(() => {});
        } catch {
          // ignore
        }
        await supabase.auth.signOut();
      },
    }),
    [session, isLoading],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}

// ─── User row linking ────────────────────────────────────────────────────────
// On first sign-in, ensure a public.users row exists for the auth user.
// If a user with the same email already exists (created by web/NextAuth),
// link to it. Otherwise insert a new row.

async function linkOrCreateUserRow(session: Session): Promise<void> {
  const authUser = session.user;
  const email = authUser.email ?? null;
  const meta = (authUser.user_metadata ?? {}) as Record<string, unknown>;
  const name = (meta.full_name as string) ?? (meta.name as string) ?? null;
  const avatar = (meta.avatar_url as string) ?? (meta.picture as string) ?? null;

  // Already linked?
  const { data: linked } = await supabase
    .from('users')
    .select('id, auth_user_id, username')
    .eq('auth_user_id', authUser.id)
    .maybeSingle();
  if (linked) return;

  // Match by email if a row exists from web auth.
  if (email) {
    const { data: byEmail } = await supabase
      .from('users')
      .select('id, auth_user_id')
      .eq('email', email)
      .maybeSingle();
    if (byEmail && !byEmail.auth_user_id) {
      await supabase.from('users').update({ auth_user_id: authUser.id }).eq('id', byEmail.id);
      return;
    }
  }

  // New user — needs a unique username slug.
  const baseSlug = (name ?? email ?? 'athlete')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 24);
  const username = `${baseSlug || 'athlete'}-${authUser.id.slice(0, 6)}`;

  await supabase.from('users').insert({
    auth_user_id: authUser.id,
    username,
    name,
    avatar_url: avatar,
    email,
  });
}

// Convenience: load the public.users row for the signed-in user.
export async function fetchCurrentUser(authUserId: string): Promise<DbUser | null> {
  const { data, error } = await supabase
    .from('users')
    .select('*')
    .eq('auth_user_id', authUserId)
    .maybeSingle();
  if (error) {
    console.warn('[auth] fetchCurrentUser failed', error);
    return null;
  }
  return (data ?? null) as DbUser | null;
}
