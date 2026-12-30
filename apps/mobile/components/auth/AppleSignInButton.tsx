import * as AppleAuthentication from 'expo-apple-authentication';
import { useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';

import { useAuth } from '@/lib/auth';

interface Props {
  onError?: (err: unknown) => void;
}

export function AppleSignInButton({ onError }: Props) {
  const { signInWithApple } = useAuth();
  const [busy, setBusy] = useState(false);

  if (Platform.OS !== 'ios') return null;

  return (
    <View style={styles.wrap} pointerEvents={busy ? 'none' : 'auto'}>
      <AppleAuthentication.AppleAuthenticationButton
        buttonType={AppleAuthentication.AppleAuthenticationButtonType.SIGN_IN}
        buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.WHITE}
        cornerRadius={14}
        style={styles.button}
        onPress={async () => {
          setBusy(true);
          try {
            await signInWithApple();
          } catch (err: any) {
            // ERR_REQUEST_CANCELED is a user dismissing the sheet; ignore.
            if (err?.code !== 'ERR_REQUEST_CANCELED') onError?.(err);
          } finally {
            setBusy(false);
          }
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { width: '100%' },
  button: { width: '100%', height: 52 },
});
