import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useState, type ComponentProps } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { PassportCard } from './PassportCard';
import { colors } from '@/lib/theme';

type PassportProps = ComponentProps<typeof PassportCard>;

// Wraps PassportCard with a tap-to-reveal "Customize style" button. Matches the
// overshoot spring + reveal animation from apps/web/components/TappablePassport.tsx.
export function TappablePassport(props: PassportProps) {
  const [expanded, setExpanded] = useState(false);

  const height = useSharedValue(0);
  const opacity = useSharedValue(0);
  const scale = useSharedValue(0.9);

  const setExpandedTo = (next: boolean) => {
    setExpanded(next);
    const overshoot = Easing.bezier(0.34, 1.56, 0.64, 1);
    height.value = withTiming(next ? 52 : 0, { duration: 280, easing: overshoot });
    opacity.value = withTiming(next ? 1 : 0, { duration: 220 });
    scale.value = withTiming(next ? 1 : 0.9, { duration: 250, easing: overshoot });
  };

  const buttonStyle = useAnimatedStyle(() => ({
    height: height.value,
    opacity: opacity.value,
    transform: [{ scale: scale.value }],
  }));

  return (
    <>
      <Pressable
        onPress={() => {
          Haptics.selectionAsync().catch(() => {});
          setExpandedTo(!expanded);
        }}
      >
        <PassportCard {...props} />
      </Pressable>

      <Animated.View style={[styles.buttonWrap, buttonStyle]} pointerEvents={expanded ? 'auto' : 'none'}>
        <Pressable
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
            setExpandedTo(false);
            router.push('/profile/passport-style');
          }}
          style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}
        >
          <Text style={styles.buttonLabel}>Customize style</Text>
        </Pressable>
      </Animated.View>
    </>
  );
}

const styles = StyleSheet.create({
  buttonWrap: { overflow: 'hidden', alignItems: 'center', justifyContent: 'flex-end' },
  button: {
    width: '100%',
    maxWidth: 360,
    paddingVertical: 12,
    borderRadius: 14,
    backgroundColor: colors.surface,
    alignItems: 'center',
    marginTop: 8,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.surfaceBorder,
  },
  buttonPressed: { opacity: 0.85, transform: [{ scale: 0.99 }] },
  buttonLabel: { color: colors.ink, fontSize: 13, fontWeight: '600', letterSpacing: -0.1 },
});
