import { Ionicons } from '@expo/vector-icons';
import { Redirect } from 'expo-router';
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

import { ProfileScreenHeader } from '@/components/profile/ProfileScreenHeader';
import { StravaConnectButton } from '@/components/auth/StravaConnectButton';
import { apiFetch, ApiError } from '@/lib/api';
import { fetchCurrentUser, useAuth } from '@/lib/auth';
import { supabase, type DbProviderConnection, type DbUser } from '@/lib/supabase';
import { colors, layout, radii, spacing, type } from '@/lib/theme';

interface SyncResult {
  imported: number;
  skipped: number;
}

export default function ConnectionsScreen() {
  const { session, isLoading } = useAuth();
  const [user, setUser] = useState<DbUser | null>(null);
  const [connections, setConnections] = useState<DbProviderConnection[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);

  const refresh = useCallback(async () => {
    if (!session) return;
    const dbUser = await fetchCurrentUser(session.user.id);
    if (!dbUser) {
      setLoading(false);
      return;
    }
    setUser(dbUser);
    const { data } = await supabase
      .from('provider_connections')
      .select('*')
      .eq('user_id', dbUser.id);
    setConnections((data ?? []) as DbProviderConnection[]);
    setLoading(false);
  }, [session]);

  useEffect(() => {
    if (session) {
      setLoading(true);
      refresh();
    }
  }, [refresh, session]);

  const stravaConnected = connections.some((c) => c.provider === 'strava');

  const handleSync = async () => {
    if (syncing) return;
    setSyncing(true);
    try {
      const res = await apiFetch<SyncResult>('/api/strava/sync', { method: 'POST' });
      Alert.alert(
        'Sync complete',
        `Imported ${res.imported} race${res.imported === 1 ? '' : 's'} from Strava.`,
      );
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Sync failed.';
      Alert.alert('Sync failed', msg);
    } finally {
      setSyncing(false);
    }
  };

  const handleDisconnect = async (provider: DbProviderConnection['provider']) => {
    Alert.alert(
      `Disconnect ${labelFor(provider)}?`,
      'Past races stay in your passport. Future syncs will stop.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Disconnect',
          style: 'destructive',
          onPress: async () => {
            if (!user) return;
            await supabase
              .from('provider_connections')
              .delete()
              .eq('user_id', user.id)
              .eq('provider', provider);
            refresh();
          },
        },
      ],
    );
  };

  if (!isLoading && !session) return <Redirect href="/(auth)/sign-in" />;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ProfileScreenHeader title="Connections" />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator color={colors.body} />
          </View>
        ) : (
          <>
            <Text style={styles.intro}>
              Connect Strava, Garmin, or Coros to auto-import every race from your watch into your
              passport. We never write back to your accounts.
            </Text>

            <ProviderCard
              icon="flash"
              tint="#FC4C02"
              name="Strava"
              connected={stravaConnected}
              onDisconnect={() => handleDisconnect('strava')}
            >
              <StravaConnectButton
                connected={stravaConnected}
                onConnected={refresh}
                onError={(err) => Alert.alert('Strava connect failed', String(err))}
              />
              {stravaConnected ? (
                <Pressable
                  style={({ pressed }) => [styles.syncBtn, pressed && { opacity: 0.85 }]}
                  onPress={handleSync}
                >
                  {syncing ? (
                    <ActivityIndicator color={colors.ink} />
                  ) : (
                    <Text style={styles.syncLabel}>Sync past races</Text>
                  )}
                </Pressable>
              ) : null}
            </ProviderCard>

            <ProviderCard
              icon="watch-outline"
              tint="#1FB0FF"
              name="Garmin"
              connected={false}
              comingSoon
            >
              <Text style={styles.soon}>Coming next. Same flow as Strava.</Text>
            </ProviderCard>

            <ProviderCard
              icon="watch-outline"
              tint="#FFB000"
              name="Coros"
              connected={false}
              comingSoon
            >
              <Text style={styles.soon}>Coming next. Same flow as Strava.</Text>
            </ProviderCard>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function ProviderCard({
  icon,
  tint,
  name,
  connected,
  comingSoon,
  onDisconnect,
  children,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  tint: string;
  name: string;
  connected: boolean;
  comingSoon?: boolean;
  onDisconnect?: () => void;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.card}>
      <View style={styles.cardHead}>
        <View style={[styles.iconWrap, { backgroundColor: `${tint}22` }]}>
          <Ionicons name={icon} size={20} color={tint} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.cardTitle}>{name}</Text>
          <Text style={styles.cardStatus}>
            {comingSoon ? 'Coming soon' : connected ? 'Connected' : 'Not connected'}
          </Text>
        </View>
        {connected && onDisconnect ? (
          <Pressable onPress={onDisconnect} hitSlop={10}>
            <Text style={styles.disconnect}>Disconnect</Text>
          </Pressable>
        ) : null}
      </View>
      <View style={styles.cardBody}>{children}</View>
    </View>
  );
}

function labelFor(provider: DbProviderConnection['provider']): string {
  return provider.charAt(0).toUpperCase() + provider.slice(1);
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  scroll: {
    paddingHorizontal: layout.screenPadding,
    paddingBottom: layout.bottomNavClearance,
    gap: spacing.lg,
  },
  center: { paddingVertical: 80, alignItems: 'center' },

  intro: { ...type.body, color: colors.body },

  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    padding: spacing.lg,
    gap: spacing.md,
  },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconWrap: {
    width: 40, height: 40, borderRadius: 12,
    alignItems: 'center', justifyContent: 'center',
  },
  cardTitle: { ...type.h2, color: colors.ink },
  cardStatus: { ...type.caption, color: colors.muted, marginTop: 2 },
  disconnect: { ...type.label, color: colors.accent },

  cardBody: { gap: spacing.sm },

  syncBtn: {
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    borderRadius: radii.md,
    paddingVertical: 12,
    alignItems: 'center',
  },
  syncLabel: { ...type.label, color: colors.ink },

  soon: { ...type.caption, color: colors.muted },
});
