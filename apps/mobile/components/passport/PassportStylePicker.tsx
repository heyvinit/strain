import * as Haptics from 'expo-haptics';
import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { COLOR_KEYS, TEXTURE_KEYS, buildThemeString, type PassportColorKey, type PassportTextureKey } from '@myrace/shared';

import { PassportCard } from './PassportCard';
import {
  PASSPORT_COLORS,
  PASSPORT_TEXTURES,
  resolveTheme,
} from '@/lib/passport-themes';
import { supabase, type DbUser } from '@/lib/supabase';
import { colors, radii, spacing, type } from '@/lib/theme';
import type { PassportStats } from '@myrace/shared';

interface Props {
  user: DbUser;
  stats: PassportStats;
  onSaved: (next: DbUser) => void;
  onCancel: () => void;
}

export function PassportStylePicker({ user, stats, onSaved, onCancel }: Props) {
  const initial = useMemo(() => {
    const [c, t] = (user.passport_theme ?? 'midnight:none').split(':');
    return {
      colorKey: (COLOR_KEYS.includes(c as PassportColorKey) ? c : 'midnight') as PassportColorKey,
      textureKey: (TEXTURE_KEYS.includes(t as PassportTextureKey)
        ? t
        : 'none') as PassportTextureKey,
    };
  }, [user.passport_theme]);

  const [colorKey, setColorKey] = useState<PassportColorKey>(initial.colorKey);
  const [textureKey, setTextureKey] = useState<PassportTextureKey>(initial.textureKey);
  const [saving, setSaving] = useState(false);

  const theme = resolveTheme(colorKey, textureKey);
  const dirty = colorKey !== initial.colorKey || textureKey !== initial.textureKey;

  const save = async () => {
    if (saving) return;
    setSaving(true);
    const themeString = buildThemeString(colorKey, textureKey);
    const { data, error } = await supabase
      .from('users')
      .update({ passport_theme: themeString })
      .eq('id', user.id)
      .select('*')
      .single();
    setSaving(false);
    if (error) {
      Alert.alert('Save failed', error.message);
      return;
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    onSaved(data as DbUser);
  };

  return (
    <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
      <View style={styles.previewWrap} key={`${colorKey}:${textureKey}`}>
        <PassportCard
          user={user}
          stats={stats}
          username={user.username}
          isOwner
          theme={theme}
        />
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Color</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.swatchRow}
        >
          {COLOR_KEYS.map((key) => {
            const c = PASSPORT_COLORS[key];
            const selected = key === colorKey;
            return (
              <Pressable
                key={key}
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  setColorKey(key);
                }}
                style={[styles.swatch, selected && { borderColor: c.accent }]}
              >
                <LinearGradient
                  colors={c.gradient.colors}
                  locations={c.gradient.locations}
                  start={c.gradient.start}
                  end={c.gradient.end}
                  style={StyleSheet.absoluteFill}
                />
                {selected ? <View style={[styles.swatchRing, { borderColor: c.accent }]} /> : null}
                <Text style={styles.swatchLabel}>{c.name}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Texture</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.swatchRow}
        >
          {TEXTURE_KEYS.map((key) => {
            const t = PASSPORT_TEXTURES[key];
            const selected = key === textureKey;
            return (
              <Pressable
                key={key}
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  setTextureKey(key);
                }}
                style={[styles.textureTile, selected && { borderColor: theme.color.accent }]}
              >
                <Text style={styles.swatchLabel}>{t.name}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <View style={styles.actions}>
        <Pressable
          onPress={save}
          disabled={!dirty || saving}
          style={({ pressed }) => [
            styles.save,
            (!dirty || saving) && styles.saveDisabled,
            pressed && styles.savePressed,
          ]}
        >
          {saving ? <ActivityIndicator color="#000" /> : <Text style={styles.saveLabel}>Save style</Text>}
        </Pressable>
        <Pressable onPress={onCancel} hitSlop={10}>
          <Text style={styles.cancelLabel}>Discard</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingHorizontal: spacing.xxl, paddingBottom: spacing.huge, gap: spacing.xl },
  previewWrap: { alignItems: 'center', paddingVertical: spacing.lg },

  section: { gap: spacing.sm },
  sectionTitle: { ...type.label, color: colors.muted, paddingHorizontal: 2 },
  swatchRow: { gap: spacing.sm, paddingHorizontal: 2, paddingVertical: 4 },

  swatch: {
    width: 86, height: 86, borderRadius: radii.lg, overflow: 'hidden',
    justifyContent: 'flex-end', padding: 8,
    borderWidth: 2, borderColor: 'transparent',
  },
  swatchRing: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: radii.lg - 2,
    borderWidth: 2,
  },
  swatchLabel: { color: '#fff', fontSize: 11, fontWeight: '600' },

  textureTile: {
    width: 92, height: 64, borderRadius: radii.md,
    backgroundColor: colors.surface,
    borderWidth: 2, borderColor: 'transparent',
    alignItems: 'center', justifyContent: 'center',
  },

  actions: { gap: spacing.md, alignItems: 'center', marginTop: spacing.lg },
  save: {
    width: '100%', maxWidth: 360, paddingVertical: 16, borderRadius: radii.lg,
    backgroundColor: colors.ink, alignItems: 'center',
  },
  saveDisabled: { opacity: 0.4 },
  savePressed: { opacity: 0.85 },
  saveLabel: { color: '#000', fontSize: 15, fontWeight: '700' },
  cancelLabel: { ...type.body, color: colors.muted },
});
