import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, layout, type } from '@/lib/theme';

interface Props {
  title: string;
  right?: React.ReactNode;
}

export function ProfileScreenHeader({ title, right }: Props) {
  return (
    <View style={styles.row}>
      <Pressable hitSlop={12} onPress={() => router.back()} style={styles.back}>
        <Ionicons name="chevron-back" size={22} color={colors.ink} />
      </Pressable>
      <Text style={styles.title}>{title}</Text>
      <View style={styles.right}>{right}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: layout.screenPadding,
    paddingTop: 8,
    paddingBottom: 16,
    gap: 12,
  },
  back: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  title: { ...type.h1, color: colors.ink, flex: 1 },
  right: { minWidth: 32, alignItems: 'flex-end' },
});
