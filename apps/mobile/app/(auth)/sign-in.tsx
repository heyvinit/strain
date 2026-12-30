import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, SafeAreaView, StyleSheet, Text, View } from 'react-native';

import { AppleSignInButton } from '@/components/auth/AppleSignInButton';
import { GoogleSignInButton } from '@/components/auth/GoogleSignInButton';
import { colors, spacing, type } from '@/lib/theme';

export default function SignInScreen() {
  const [error, setError] = useState<string | null>(null);

  const handleError = (err: unknown) => {
    const message = err instanceof Error ? err.message : 'Sign-in failed. Please try again.';
    setError(message);
    Alert.alert('Sign-in failed', message);
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.content}>
        <View style={styles.hero}>
          <Image
            source={require('../../assets/images/rock.png')}
            style={styles.rock}
            contentFit="contain"
          />
          <Text style={styles.title}>Your races, your passport.</Text>
          <Text style={styles.subtitle}>
            Track every race. Build your athlete passport. Sync from Strava, Garmin, or Coros after sign in.
          </Text>
        </View>

        <View style={styles.actions}>
          <AppleSignInButton onError={handleError} />
          <GoogleSignInButton onError={handleError} />

          {error ? <Text style={styles.error}>{error}</Text> : null}

          <Pressable onPress={() => router.back()} hitSlop={12}>
            <Text style={styles.skip}>Maybe later</Text>
          </Pressable>

          <Text style={styles.legal}>
            By continuing you agree to our{'  '}
            <Text style={styles.legalLink} onPress={() => router.push('/profile')}>
              Terms
            </Text>{'  '}
            and{'  '}
            <Text style={styles.legalLink} onPress={() => router.push('/profile')}>
              Privacy Policy
            </Text>
            .
          </Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  content: {
    flex: 1,
    paddingHorizontal: spacing.xxl,
    paddingTop: spacing.xxxl,
    paddingBottom: spacing.xxxl,
    justifyContent: 'space-between',
  },
  hero: { alignItems: 'center', gap: spacing.xl, marginTop: spacing.huge },
  rock: { width: 96, height: 96 },
  title: {
    ...type.display,
    color: colors.ink,
    textAlign: 'center',
    paddingHorizontal: spacing.lg,
  },
  subtitle: {
    ...type.body,
    color: colors.body,
    textAlign: 'center',
    paddingHorizontal: spacing.lg,
  },
  actions: { gap: spacing.md, alignItems: 'center' },
  skip: {
    ...type.label,
    color: colors.muted,
    marginTop: spacing.lg,
    paddingVertical: spacing.sm,
  },
  legal: {
    ...type.caption,
    color: colors.mutedSoft,
    textAlign: 'center',
    paddingHorizontal: spacing.md,
    marginTop: spacing.sm,
  },
  legalLink: { color: colors.body, textDecorationLine: 'underline' },
  error: { ...type.caption, color: colors.accent, textAlign: 'center' },
});
