import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { computePassportStats, type PassportStats } from '@myrace/shared';

import { PassportCard } from '@/components/passport/PassportCard';
import { StampGrid } from '@/components/passport/StampGrid';
import { TappablePassport } from '@/components/passport/TappablePassport';
import { useAuth, fetchCurrentUser } from '@/lib/auth';
import { supabase, type DbUser, type DbUserRace } from '@/lib/supabase';
import { colors, layout, spacing, type } from '@/lib/theme';

const SIGNED_OUT_USER: DbUser = {
  id: 'demo',
  auth_user_id: null,
  strava_id: null,
  google_id: null,
  username: 'athlete',
  name: 'Your name here',
  avatar_url: null,
  city: null,
  country: null,
  email: null,
  email_pre_race: false,
  email_post_race: false,
  passport_theme: null,
  club_name: null,
  created_at: new Date().toISOString(),
};

const SIGNED_OUT_STATS: PassportStats = {
  completed: 0,
  upcoming: 0,
  countries: [],
  pbs: {},
};

export default function PassportScreen() {
  const { session } = useAuth();
  const [user, setUser] = useState<DbUser | null>(null);
  const [races, setRaces] = useState<DbUserRace[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!session) {
      setUser(null);
      setRaces([]);
      setLoading(false);
      return;
    }
    setError(null);
    const dbUser = await fetchCurrentUser(session.user.id);
    if (!dbUser) {
      setError("We couldn't find your athlete row yet. Try again in a moment.");
      setLoading(false);
      return;
    }
    setUser(dbUser);
    const { data, error: racesErr } = await supabase
      .from('user_races')
      .select('*')
      .eq('user_id', dbUser.id)
      .order('race_date', { ascending: false });
    if (racesErr) {
      setError(racesErr.message);
    } else {
      setRaces((data ?? []) as DbUserRace[]);
    }
    setLoading(false);
  }, [session]);

  useEffect(() => {
    setLoading(true);
    load();
  }, [load]);

  const stats = useMemo(() => computePassportStats(races), [races]);

  const completedRaces = useMemo(
    () => races.filter((r) => r.status === 'completed'),
    [races],
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Passport</Text>
        <Pressable hitSlop={10} onPress={() => router.push('/profile')}>
          <Ionicons name="person-circle-outline" size={26} color={colors.ink} />
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            tintColor={colors.body}
            refreshing={refreshing}
            onRefresh={async () => {
              setRefreshing(true);
              await load();
              setRefreshing(false);
            }}
          />
        }
      >
        {loading ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator color={colors.body} />
          </View>
        ) : !session ? (
          <SignedOutPassport />
        ) : user ? (
          <>
            <TappablePassport
              user={user}
              stats={stats}
              username={user.username}
              isOwner
              qrUrl={`https://myrace.fyi/${user.username}`}
            />
            <View style={styles.stampsHeader}>
              <Text style={styles.stampsTitle}>Stamps</Text>
              <Text style={styles.stampsCount}>{completedRaces.length}</Text>
            </View>
            <StampGrid races={completedRaces} />
          </>
        ) : (
          <View style={styles.loadingWrap}>
            <Text style={styles.error}>{error ?? 'Something went wrong.'}</Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function SignedOutPassport() {
  return (
    <>
      <PassportCard
        user={SIGNED_OUT_USER}
        stats={SIGNED_OUT_STATS}
        username={SIGNED_OUT_USER.username}
        isOwner
      />
      <View style={styles.ctaWrap}>
        <Pressable
          style={({ pressed }) => [styles.cta, pressed && styles.ctaPressed]}
          onPress={() => router.push('/(auth)/sign-in')}
        >
          <Text style={styles.ctaLabel}>Sign in to start your passport</Text>
        </Pressable>
        <Text style={styles.ctaHint}>Apple, Google, or continue as a guest.</Text>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: layout.screenPadding,
    paddingTop: 10,
    paddingBottom: 16,
  },
  headerTitle: { ...type.h1, color: colors.ink },
  scroll: {
    paddingHorizontal: layout.screenPadding,
    paddingBottom: layout.bottomNavClearance + 24,
  },
  loadingWrap: { paddingVertical: 80, alignItems: 'center' },
  error: { color: colors.body, ...type.body, paddingHorizontal: spacing.xl, textAlign: 'center' },

  stampsHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginTop: spacing.xxxl,
    marginBottom: spacing.sm,
  },
  stampsTitle: { ...type.h2, color: colors.ink },
  stampsCount: { ...type.label, color: colors.muted },

  ctaWrap: { alignItems: 'center', marginTop: spacing.xl, gap: spacing.sm },
  cta: {
    width: '100%',
    maxWidth: 360,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: colors.ink,
    alignItems: 'center',
  },
  ctaPressed: { opacity: 0.9 },
  ctaLabel: { color: '#000', fontSize: 15, fontWeight: '700' },
  ctaHint: { ...type.caption, color: colors.muted },
});
