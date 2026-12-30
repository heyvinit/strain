import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { apiFetch } from '@/lib/api';
import { startStravaAuth } from '@/lib/strava';
import { colors, radii, type } from '@/lib/theme';

interface Props {
  connected: boolean;
  onConnected: () => void;
  onError?: (err: unknown) => void;
}

export function StravaConnectButton({ connected, onConnected, onError }: Props) {
  const [busy, setBusy] = useState(false);

  const handleConnect = async () => {
    if (busy) return;
    Haptics.selectionAsync().catch(() => {});
    setBusy(true);
    try {
      const result = await startStravaAuth();
      if (!result) return; // user cancelled
      await apiFetch('/api/strava/connect/mobile', {
        method: 'POST',
        body: { code: result.code, scope: result.scope },
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      onConnected();
    } catch (err) {
      onError?.(err);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Pressable
      onPress={handleConnect}
      style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}
    >
      <View style={styles.inner}>
        {busy ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Ionicons name="flash" size={18} color="#fff" />
        )}
        <Text style={styles.label}>
          {connected ? 'Reconnect Strava' : 'Connect Strava'}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: '100%',
    paddingVertical: 14,
    borderRadius: radii.lg,
    backgroundColor: '#FC4C02',
    alignItems: 'center',
  },
  buttonPressed: { opacity: 0.9 },
  inner: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  label: { ...type.h3, color: '#fff', fontWeight: '700' },
});
