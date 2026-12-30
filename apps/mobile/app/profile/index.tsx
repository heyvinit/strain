import { Ionicons } from '@expo/vector-icons';
import * as WebBrowser from 'expo-web-browser';
import { Redirect, router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ProfileForm } from '@/components/profile/ProfileForm';
import { ProfileScreenHeader } from '@/components/profile/ProfileScreenHeader';
import { fetchCurrentUser, useAuth } from '@/lib/auth';
import { type DbUser } from '@/lib/supabase';
import { colors, layout, radii, spacing, type } from '@/lib/theme';

const TERMS_URL = 'https://myrace.fyi/terms';
const PRIVACY_URL = 'https://myrace.fyi/privacy';

export default function ProfileScreen() {
  const { session, isLoading, signOut } = useAuth();
  const [user, setUser] = useState<DbUser | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!session) return;
    const dbUser = await fetchCurrentUser(session.user.id);
    setUser(dbUser);
    setLoading(false);
  }, [session]);

  useEffect(() => {
    if (session) {
      setLoading(true);
      refresh();
    }
  }, [refresh, session]);

  if (!isLoading && !session) {
    return <Redirect href="/(auth)/sign-in" />;
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ProfileScreenHeader title="Profile" />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {loading || !user ? (
          <View style={styles.center}>
            <ActivityIndicator color={colors.body} />
          </View>
        ) : (
          <>
            <ProfileForm user={user} onUpdated={setUser} />

            <View style={styles.linksBlock}>
              <LinkRow
                icon="color-palette-outline"
                label="Passport style"
                hint="Color and texture"
                onPress={() => router.push('/profile/passport-style')}
              />
              <LinkRow
                icon="link-outline"
                label="Connected accounts"
                hint="Strava, Garmin, Coros"
                onPress={() => router.push('/profile/connections')}
              />
              <LinkRow
                icon="globe-outline"
                label="Your public passport"
                hint={`myrace.fyi/${user.username}`}
                onPress={() =>
                  WebBrowser.openBrowserAsync(`https://myrace.fyi/${user.username}`).catch(() => {})
                }
              />
            </View>

            <View style={styles.linksBlock}>
              <LinkRow
                icon="document-text-outline"
                label="Terms of Service"
                onPress={() => WebBrowser.openBrowserAsync(TERMS_URL).catch(() => {})}
              />
              <LinkRow
                icon="lock-closed-outline"
                label="Privacy Policy"
                onPress={() => WebBrowser.openBrowserAsync(PRIVACY_URL).catch(() => {})}
              />
            </View>

            <Pressable
              style={({ pressed }) => [styles.signOut, pressed && styles.signOutPressed]}
              onPress={async () => {
                Alert.alert('Sign out?', 'You can sign back in anytime with the same account.', [
                  { text: 'Cancel', style: 'cancel' },
                  {
                    text: 'Sign out',
                    style: 'destructive',
                    onPress: async () => {
                      await signOut();
                      router.replace('/(tabs)');
                    },
                  },
                ]);
              }}
            >
              <Text style={styles.signOutLabel}>Sign out</Text>
            </Pressable>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function LinkRow({
  icon,
  label,
  hint,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  hint?: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      style={({ pressed }) => [styles.linkRow, pressed && styles.linkRowPressed]}
      onPress={onPress}
    >
      <Ionicons name={icon} size={20} color={colors.ink} />
      <View style={{ flex: 1 }}>
        <Text style={styles.linkLabel}>{label}</Text>
        {hint ? <Text style={styles.linkHint}>{hint}</Text> : null}
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors.muted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  scroll: {
    paddingHorizontal: layout.screenPadding,
    paddingBottom: layout.bottomNavClearance,
    gap: spacing.xxl,
  },
  center: { paddingVertical: 80, alignItems: 'center' },

  linksBlock: {
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    overflow: 'hidden',
  },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 14,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.divider,
  },
  linkRowPressed: { backgroundColor: colors.surfaceAlt },
  linkLabel: { ...type.body, color: colors.ink },
  linkHint: { ...type.caption, color: colors.muted, marginTop: 2 },

  signOut: {
    alignSelf: 'center',
    paddingVertical: 14,
    paddingHorizontal: 24,
  },
  signOutPressed: { opacity: 0.6 },
  signOutLabel: { ...type.body, color: colors.accent, fontWeight: '600' },
});
