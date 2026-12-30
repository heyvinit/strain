import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { Stamp } from './Stamp';
import { colors } from '@/lib/theme';
import type { DbUserRace } from '@/lib/supabase';

interface Props {
  races: DbUserRace[];
}

export function StampGrid({ races }: Props) {
  if (races.length === 0) {
    return <EmptyState />;
  }

  return (
    <View style={styles.grid}>
      {races.map((race) => (
        <Pressable
          key={race.id}
          style={styles.cell}
          onPress={() => {
            Haptics.selectionAsync().catch(() => {});
            router.push(`/race/${race.id}`);
          }}
        >
          <Stamp race={race} />
        </Pressable>
      ))}
    </View>
  );
}

function EmptyState() {
  return (
    <View style={styles.empty}>
      {Array.from({ length: 6 }).map((_, i) => (
        <View key={i} style={styles.emptyCell}>
          <Svg width={88} height={88} viewBox="0 0 100 100">
            <Circle
              cx="50"
              cy="50"
              r="44"
              fill="none"
              stroke="#1F1F1F"
              strokeWidth="2"
              strokeDasharray="4 6"
            />
          </Svg>
        </View>
      ))}
      <Text style={styles.emptyTitle}>Your first stamp lands here</Text>
      <Text style={styles.emptyHint}>Connect Strava or add a race to fill your passport.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 4,
    paddingTop: 8,
    paddingBottom: 32,
  },
  cell: {
    width: '33.3333%',
    alignItems: 'center',
    paddingVertical: 18,
  },
  empty: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 40,
  },
  emptyCell: { width: '33.3333%', alignItems: 'center', paddingVertical: 18 },
  emptyTitle: {
    width: '100%',
    textAlign: 'center',
    color: colors.ink,
    fontSize: 14,
    fontWeight: '600',
    marginTop: 18,
  },
  emptyHint: {
    width: '100%',
    textAlign: 'center',
    color: colors.muted,
    fontSize: 12,
    marginTop: 6,
    paddingHorizontal: 20,
  },
});
