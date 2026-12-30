import { Image } from 'expo-image';
import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';

import { supabase, type DbUser } from '@/lib/supabase';
import { colors, radii, spacing, type } from '@/lib/theme';

interface Props {
  user: DbUser;
  onUpdated: (next: DbUser) => void;
}

// Editable profile fields. Writes go straight to Supabase via the RLS-protected
// `users` row (auth_user_id = auth.uid()). Avatar upload uses Supabase Storage.
export function ProfileForm({ user, onUpdated }: Props) {
  const [name, setName] = useState(user.name ?? '');
  const [clubName, setClubName] = useState(user.club_name ?? '');
  const [email, setEmail] = useState(user.email ?? '');
  const [emailPreRace, setEmailPreRace] = useState(user.email_pre_race);
  const [emailPostRace, setEmailPostRace] = useState(user.email_post_race);
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [saveBusy, setSaveBusy] = useState(false);

  const saveProfile = async () => {
    if (saveBusy) return;
    setSaveBusy(true);
    Haptics.selectionAsync().catch(() => {});
    const update = {
      name: name.trim() || null,
      club_name: clubName.trim() || null,
      email: email.trim() || null,
      email_pre_race: emailPreRace,
      email_post_race: emailPostRace,
    };
    const { data, error } = await supabase
      .from('users')
      .update(update)
      .eq('id', user.id)
      .select('*')
      .single();
    setSaveBusy(false);
    if (error) {
      Alert.alert('Save failed', error.message);
      return;
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    onUpdated(data as DbUser);
  };

  const pickAvatar = async () => {
    if (avatarBusy) return;
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Permission needed', 'Allow photo library access to update your avatar.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.85,
      base64: true,
    });
    if (result.canceled || !result.assets[0]) return;
    const asset = result.assets[0];
    if (!asset.base64) {
      Alert.alert('Upload failed', 'Could not read image data.');
      return;
    }
    setAvatarBusy(true);
    try {
      const ext = (asset.uri.split('.').pop() ?? 'jpg').toLowerCase();
      const path = `${user.id}/avatar-${Date.now()}.${ext}`;
      const bytes = decodeBase64(asset.base64);
      const { error: uploadErr } = await supabase.storage
        .from('avatars')
        .upload(path, bytes, {
          contentType: asset.mimeType ?? `image/${ext === 'jpg' ? 'jpeg' : ext}`,
          upsert: true,
        });
      if (uploadErr) throw uploadErr;
      const { data: publicUrl } = supabase.storage.from('avatars').getPublicUrl(path);
      const { data, error } = await supabase
        .from('users')
        .update({ avatar_url: publicUrl.publicUrl })
        .eq('id', user.id)
        .select('*')
        .single();
      if (error) throw error;
      onUpdated(data as DbUser);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    } catch (err: any) {
      Alert.alert('Upload failed', err?.message ?? 'Unknown error');
    } finally {
      setAvatarBusy(false);
    }
  };

  return (
    <View style={styles.container}>
      {/* Avatar */}
      <Pressable style={styles.avatarRow} onPress={pickAvatar}>
        <View style={styles.avatarWrap}>
          {user.avatar_url ? (
            <Image source={{ uri: user.avatar_url }} style={styles.avatar} contentFit="cover" />
          ) : (
            <View style={[styles.avatar, styles.avatarPlaceholder]}>
              <Text style={styles.avatarInitial}>
                {(user.name ?? user.username).slice(0, 1).toUpperCase()}
              </Text>
            </View>
          )}
          {avatarBusy ? (
            <View style={styles.avatarOverlay}>
              <ActivityIndicator color={colors.ink} />
            </View>
          ) : null}
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.label}>Photo</Text>
          <Text style={styles.hint}>Tap to upload</Text>
        </View>
      </Pressable>

      <Field label="Display name">
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder="Your name"
          placeholderTextColor={colors.mutedSoft}
          style={styles.input}
          maxLength={60}
          returnKeyType="done"
        />
      </Field>

      <Field label="Email" hint="Used for race reminders.">
        <TextInput
          value={email}
          onChangeText={setEmail}
          placeholder="you@email.com"
          placeholderTextColor={colors.mutedSoft}
          autoCapitalize="none"
          keyboardType="email-address"
          style={styles.input}
          returnKeyType="done"
        />
      </Field>

      <Field label="Run club" hint="Shows on your passport.">
        <TextInput
          value={clubName}
          onChangeText={setClubName}
          placeholder="e.g. Sunrise Runners DXB"
          placeholderTextColor={colors.mutedSoft}
          style={styles.input}
          maxLength={48}
          returnKeyType="done"
        />
      </Field>

      <View style={styles.notifBlock}>
        <Text style={styles.label}>Email reminders</Text>
        <ToggleRow
          label="Two days before a race"
          value={emailPreRace}
          onChange={setEmailPreRace}
          disabled={!email.trim()}
        />
        <ToggleRow
          label="When results land"
          value={emailPostRace}
          onChange={setEmailPostRace}
          disabled={!email.trim()}
        />
        {!email.trim() ? (
          <Text style={styles.hint}>Add an email above to enable reminders.</Text>
        ) : null}
      </View>

      <Pressable
        onPress={saveProfile}
        style={({ pressed }) => [styles.save, (pressed || saveBusy) && styles.savePressed]}
      >
        {saveBusy ? (
          <ActivityIndicator color="#000" />
        ) : (
          <Text style={styles.saveLabel}>Save changes</Text>
        )}
      </Pressable>
    </View>
  );
}

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      {children}
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
}

function ToggleRow({
  label,
  value,
  onChange,
  disabled,
}: {
  label: string;
  value: boolean;
  onChange: (next: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <View style={styles.toggleRow}>
      <Text style={[styles.toggleLabel, disabled && { opacity: 0.4 }]}>{label}</Text>
      <Switch
        value={value}
        onValueChange={onChange}
        disabled={disabled}
        trackColor={{ false: colors.toggleTrack, true: colors.accent }}
        thumbColor="#fff"
      />
    </View>
  );
}

// Minimal base64 → Uint8Array (RN doesn't ship atob universally).
function decodeBase64(b64: string): Uint8Array {
  const binary = globalThis.atob ? globalThis.atob(b64) : nodeAtob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function nodeAtob(b64: string): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=';
  let str = '';
  let bc = 0;
  let bs = 0;
  let buffer: number;
  for (let i = 0; i < b64.length; i++) {
    buffer = chars.indexOf(b64[i]);
    if (buffer === -1) continue;
    bs = bc % 4 ? bs * 64 + buffer : buffer;
    if (bc++ % 4) str += String.fromCharCode(255 & (bs >> ((-2 * bc) & 6)));
  }
  return str;
}

const styles = StyleSheet.create({
  container: { gap: spacing.lg },
  avatarRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  avatarWrap: {
    width: 72, height: 72, borderRadius: radii.xl, overflow: 'hidden',
    backgroundColor: colors.surface,
  },
  avatar: { width: '100%', height: '100%' },
  avatarPlaceholder: { alignItems: 'center', justifyContent: 'center' },
  avatarInitial: { color: colors.ink, fontSize: 28, fontWeight: '700' },
  avatarOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center', justifyContent: 'center',
  },

  field: { gap: 6 },
  label: { ...type.label, color: colors.ink },
  hint: { ...type.caption, color: colors.muted },
  input: {
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    paddingHorizontal: 14,
    paddingVertical: 14,
    color: colors.ink,
    fontSize: 15,
  },

  notifBlock: { gap: spacing.sm },
  toggleRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingVertical: 8,
  },
  toggleLabel: { ...type.body, color: colors.ink },

  save: {
    marginTop: spacing.md,
    backgroundColor: colors.ink,
    borderRadius: radii.lg,
    paddingVertical: 16,
    alignItems: 'center',
  },
  savePressed: { opacity: 0.85 },
  saveLabel: { color: '#000', fontSize: 15, fontWeight: '700' },
});
