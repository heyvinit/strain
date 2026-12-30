import { LinearGradient } from 'expo-linear-gradient';
import { Image } from 'expo-image';
import { Platform, StyleSheet, Text, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import {
  buildPassportMrz,
  countryToFlag,
  formatRaceTime,
  type PassportStats,
} from '@myrace/shared';

import { PassportTexture } from './PassportTexture';
import { resolveUserTheme, type PassportThemeResolved } from '@/lib/passport-themes';
import type { DbUser } from '@/lib/supabase';

interface Props {
  user: DbUser;
  stats: PassportStats;
  username: string;
  isOwner?: boolean;
  qrUrl?: string;
  theme?: PassportThemeResolved;
  runClub?: { name: string } | null;
}

export function PassportCard({
  user,
  stats,
  username,
  isOwner = false,
  qrUrl,
  theme: themeProp,
  runClub,
}: Props) {
  const theme = themeProp ?? resolveUserTheme(user.passport_theme);
  const { color } = theme;

  const PB_SLOTS = [
    { label: 'Marathon', value: stats.pbs.fm },
    { label: 'Half Marathon', value: stats.pbs.hm },
    { label: 'Hyrox', value: stats.pbs.hyrox },
    { label: '10K', value: stats.pbs['10k'] },
    { label: '5K', value: stats.pbs['5k'] },
  ];
  const ALWAYS_SHOW = new Set(['Marathon', 'Half Marathon', 'Hyrox']);
  const pbRows = isOwner
    ? PB_SLOTS.filter((pb) => ALWAYS_SHOW.has(pb.label) || pb.value)
    : PB_SLOTS.filter((pb) => pb.value);
  const hasPbs = PB_SLOTS.some((pb) => pb.value);

  const flags = stats.countries
    .map((c) => ({ country: c, flag: countryToFlag(c) }))
    .filter((f): f is { country: string; flag: string } => f.flag !== null);
  const extraFlags = flags.length > 5 ? flags.length - 5 : 0;
  const visibleFlags = flags.slice(0, 5);

  const mrz = buildPassportMrz(username);

  return (
    <View style={styles.card}>
      <LinearGradient
        colors={color.gradient.colors}
        locations={color.gradient.locations}
        start={color.gradient.start}
        end={color.gradient.end}
        style={StyleSheet.absoluteFill}
      />
      <PassportTexture texture={theme.textureKey} />

      <View style={styles.body}>
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={[styles.eyebrow, { color: color.accent }]}>Athlete Passport</Text>
            <Text style={styles.brandLine}>MYRACE · MYRACE.FYI</Text>
          </View>
          {qrUrl ? (
            <View style={styles.qrWrap}>
              <QRCode value={qrUrl} size={36} backgroundColor="transparent" color="#ffffff" />
            </View>
          ) : null}
        </View>

        {/* Identity */}
        <View style={styles.identityRow}>
          {user.avatar_url ? (
            <Image source={{ uri: user.avatar_url }} style={styles.avatar} contentFit="cover" />
          ) : (
            <View style={[styles.avatar, styles.avatarPlaceholder]}>
              <Text style={styles.avatarInitial}>{(user.name ?? username).slice(0, 1).toUpperCase()}</Text>
            </View>
          )}
          <View style={{ flex: 1 }}>
            <Text style={styles.name} numberOfLines={1}>
              {user.name ?? username}
            </Text>
            <Text style={styles.handle}>@{username}</Text>
            {runClub ? (
              <Text style={[styles.club, { color: color.accent }]}>{runClub.name}</Text>
            ) : null}
          </View>
        </View>

        {/* Stat cells */}
        <View style={styles.statsRow}>
          <StatCell label="COMPLETED" value={String(stats.completed)} bg={color.cellBg} />
          <StatCell label="UPCOMING" value={String(stats.upcoming)} bg={color.cellBg} />
          <View style={[styles.statCell, { backgroundColor: color.cellBg }]}>
            <Text style={styles.statLabel}>COUNTRIES</Text>
            {visibleFlags.length > 0 ? (
              <View style={styles.flagRow}>
                {visibleFlags.map((f, i) => (
                  <View
                    key={f.country}
                    style={[
                      styles.flag,
                      {
                        marginLeft: i > 0 ? -5 : 0,
                        borderColor: color.flagBorder,
                        zIndex: visibleFlags.length - i,
                      },
                    ]}
                  >
                    <Text style={styles.flagEmoji}>{f.flag}</Text>
                  </View>
                ))}
                {extraFlags > 0 ? (
                  <View
                    style={[
                      styles.flag,
                      styles.flagExtra,
                      { marginLeft: -5, borderColor: color.flagBorder },
                    ]}
                  >
                    <Text style={styles.flagExtraText}>+{extraFlags}</Text>
                  </View>
                ) : null}
              </View>
            ) : (
              <Text style={styles.statValue}>0</Text>
            )}
          </View>
        </View>

        {/* PBs */}
        {(isOwner || hasPbs) && pbRows.length > 0 ? (
          <View style={[styles.pbBlock, { backgroundColor: color.cellBg }]}>
            <Text style={styles.pbHeader}>PERSONAL BESTS</Text>
            {pbRows.map((pb, i) => (
              <View key={pb.label}>
                {i > 0 ? <View style={styles.pbDivider} /> : null}
                <View style={styles.pbRow}>
                  <Text style={[styles.pbLabel, { color: pb.value ? '#666' : '#333' }]}>{pb.label}</Text>
                  <Text style={[styles.pbValue, { color: pb.value ? '#fff' : '#2e2e2e' }]}>
                    {pb.value ? formatRaceTime(pb.value) : '—:——:——'}
                  </Text>
                </View>
              </View>
            ))}
            <View style={{ height: 4 }} />
          </View>
        ) : null}
      </View>

      {/* MRZ */}
      <View
        style={[
          styles.mrz,
          {
            backgroundColor: color.mrzBg,
            borderTopColor: color.mrzBorder,
          },
        ]}
      >
        <Text numberOfLines={1} style={styles.mrzText}>
          {mrz}
        </Text>
      </View>
    </View>
  );
}

function StatCell({ label, value, bg }: { label: string; value: string; bg: string }) {
  return (
    <View style={[styles.statCell, { backgroundColor: bg }]}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statValue}>{value}</Text>
    </View>
  );
}

const MONO = Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' });

const styles = StyleSheet.create({
  card: {
    width: '100%',
    maxWidth: 360,
    alignSelf: 'center',
    borderRadius: 28,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 12 },
    elevation: 12,
  },
  body: { paddingHorizontal: 20, paddingTop: 20, paddingBottom: 16 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 },
  eyebrow: { fontSize: 10, fontWeight: '700', letterSpacing: 2, textTransform: 'uppercase' },
  brandLine: { fontSize: 10, color: '#444', letterSpacing: 2, textTransform: 'uppercase', marginTop: 2 },
  qrWrap: {
    width: 44, height: 44, borderRadius: 10, padding: 4,
    backgroundColor: 'rgba(255,255,255,0.06)',
    alignItems: 'center', justifyContent: 'center',
  },

  identityRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 18 },
  avatar: { width: 48, height: 48, borderRadius: 16 },
  avatarPlaceholder: { backgroundColor: 'rgba(255,255,255,0.08)', alignItems: 'center', justifyContent: 'center' },
  avatarInitial: { color: '#fff', fontSize: 18, fontWeight: '700' },
  name: { color: '#fff', fontSize: 18, fontWeight: '700', letterSpacing: -0.2 },
  handle: { color: '#555', fontSize: 12, marginTop: 1 },
  club: { fontSize: 10, fontWeight: '600', letterSpacing: 0.6, marginTop: 4 },

  statsRow: { flexDirection: 'row', gap: 10, marginBottom: 14 },
  statCell: { flex: 1, borderRadius: 18, paddingHorizontal: 12, paddingVertical: 12 },
  statLabel: { fontSize: 9, color: '#555', fontWeight: '700', letterSpacing: 1.4, marginBottom: 6 },
  statValue: { color: '#fff', fontSize: 14, fontWeight: '700' },

  flagRow: { flexDirection: 'row', alignItems: 'center' },
  flag: {
    width: 22, height: 22, borderRadius: 11, borderWidth: 1.5,
    backgroundColor: 'rgba(255,255,255,0.06)',
    alignItems: 'center', justifyContent: 'center',
  },
  flagEmoji: { fontSize: 13, lineHeight: 14 },
  flagExtra: { backgroundColor: 'rgba(255,255,255,0.06)' },
  flagExtraText: { fontSize: 8, fontWeight: '700', color: '#666' },

  pbBlock: { borderRadius: 18, overflow: 'hidden' },
  pbHeader: { fontSize: 9, color: '#555', fontWeight: '700', letterSpacing: 1.4, paddingHorizontal: 12, paddingTop: 12, paddingBottom: 8 },
  pbDivider: { height: StyleSheet.hairlineWidth, backgroundColor: 'rgba(255,255,255,0.05)' },
  pbRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 8 },
  pbLabel: { fontSize: 12 },
  pbValue: { fontSize: 12, fontWeight: '700', fontVariant: ['tabular-nums'] },

  mrz: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  mrzText: { color: '#2d2d2d', fontFamily: MONO, fontSize: 9, letterSpacing: 1.1 },
});
