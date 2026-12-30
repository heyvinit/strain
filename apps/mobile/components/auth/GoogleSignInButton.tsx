import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { useAuth } from '@/lib/auth';

interface Props {
  onError?: (err: unknown) => void;
}

export function GoogleSignInButton({ onError }: Props) {
  const { signInWithGoogle } = useAuth();
  const [busy, setBusy] = useState(false);

  return (
    <Pressable
      style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}
      onPress={async () => {
        if (busy) return;
        setBusy(true);
        Haptics.selectionAsync().catch(() => {});
        try {
          await signInWithGoogle();
        } catch (err: any) {
          if (err?.code !== '-5' && err?.code !== 'SIGN_IN_CANCELLED') onError?.(err);
        } finally {
          setBusy(false);
        }
      }}
    >
      <View style={styles.inner}>
        {busy ? (
          <ActivityIndicator size="small" color="#1F1F1F" />
        ) : (
          <Ionicons name="logo-google" size={20} color="#1F1F1F" />
        )}
        <Text style={styles.label}>Continue with Google</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: '100%',
    height: 52,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  buttonPressed: { opacity: 0.85 },
  inner: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  label: { color: '#1F1F1F', fontSize: 16, fontWeight: '600', letterSpacing: -0.2 },
});
