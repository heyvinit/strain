import { Redirect, router } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { computePassportStats, type PassportStats } from '@myrace/shared';

import { PassportStylePicker } from '@/components/passport/PassportStylePicker';
import { ProfileScreenHeader } from '@/components/profile/ProfileScreenHeader';
import { fetchCurrentUser, useAuth } from '@/lib/auth';
import { supabase, type DbUser, type DbUserRace } from '@/lib/supabase';
import { colors } from '@/lib/theme';

export default function PassportStyleScreen() {
  const { session, isLoading } = useAuth();
  const [user, setUser] = useState<DbUser | null>(null);
  const [stats, setStats] = useState<PassportStats | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!session) return;
    const dbUser = await fetchCurrentUser(session.user.id);
    if (!dbUser) {
      setLoading(false);
      return;
    }
    setUser(dbUser);
    const { data } = await supabase
      .from('user_races')
      .select('*')
      .eq('user_id', dbUser.id);
    setStats(computePassportStats((data ?? []) as DbUserRace[]));
    setLoading(false);
  }, [session]);

  useEffect(() => {
    if (session) {
      setLoading(true);
      load();
    }
  }, [load, session]);

  const placeholderStats = useMemo<PassportStats>(
    () => ({ completed: 0, upcoming: 0, countries: [], pbs: {} }),
    [],
  );

  if (!isLoading && !session) return <Redirect href="/(auth)/sign-in" />;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ProfileScreenHeader title="Passport style" />
      {loading || !user ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.body} />
        </View>
      ) : (
        <PassportStylePicker
          user={user}
          stats={stats ?? placeholderStats}
          onSaved={(next) => {
            setUser(next);
            router.back();
          }}
          onCancel={() => router.back()}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
