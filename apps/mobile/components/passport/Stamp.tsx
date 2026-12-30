import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Path } from 'react-native-svg';

import type { DbUserRace } from '@/lib/supabase';
import { SPORT_STAMPS, shortStampDate, stampRotationFor } from '@/lib/stamps';

interface Props {
  race: DbUserRace;
  size?: number;
}

// Generic per-sport stamp: dashed outer ring, glyph, race name + date.
// Procedurally rotated -4..+4° so a row of stamps looks hand-applied.
export function Stamp({ race, size = 110 }: Props) {
  const stamp = SPORT_STAMPS[race.sport] ?? SPORT_STAMPS.other;
  const rotation = stampRotationFor(race.id);

  return (
    <View style={[styles.wrap, { width: size, transform: [{ rotate: `${rotation}deg` }] }]}>
      <Svg width={size} height={size} viewBox="0 0 100 100">
        {/* Outer dashed ring */}
        <Circle
          cx="50"
          cy="50"
          r="46"
          fill="none"
          stroke={stamp.accent}
          strokeWidth="2"
          strokeDasharray="3 4"
          opacity={0.85}
        />
        {/* Inner solid ring */}
        <Circle cx="50" cy="50" r="40" fill="none" stroke={stamp.accent} strokeWidth="1" opacity={0.5} />

        <G opacity={0.9}>
          <Path d={stamp.glyph} fill={stamp.accent} />
        </G>
      </Svg>

      <View style={styles.caption}>
        <Text numberOfLines={1} style={[styles.name, { color: stamp.accent }]}>
          {race.race_name}
        </Text>
        <Text style={styles.meta}>
          {race.distance.toUpperCase()} · {shortStampDate(race.race_date)}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: 6 },
  caption: { alignItems: 'center', paddingHorizontal: 4 },
  name: { fontSize: 11, fontWeight: '700', letterSpacing: 0.4, textAlign: 'center' },
  meta: { fontSize: 9, color: '#666', letterSpacing: 0.4, textAlign: 'center', marginTop: 2 },
});
