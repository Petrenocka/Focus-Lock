import { router } from 'expo-router';
import { useState } from 'react';
import {
  PermissionsAndroid,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';

import { Button, Card, Notice } from '@/components/ui';
import { type Colors, useThemedStyles } from '@/lib/theme';
import { formatDuration } from '@/lib/time';
import { useBlocker } from '@/lib/useBlocker';
import AppBlocker from '@modules/app-blocker';

const PRESETS = [10, 15, 20, 30, 45, 60];
const MAX_INTERVAL = 12 * 60;

/** Shows Android's permission prompt if it is still available. Returns whether we can ring. */
async function ensureCanRing(): Promise<boolean> {
  if (!AppBlocker) return false;
  if (!AppBlocker.getReminderPermissions().notifications && Platform.OS === 'android' && Platform.Version >= 33) {
    await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS);
  }
  return AppBlocker.getReminderPermissions().notifications;
}

export default function Reminder() {
  const styles = useThemedStyles(createStyles);
  const { state, refresh, update } = useBlocker();
  const [enabled, setEnabled] = useState(state?.config.reminderEnabled ?? false);
  const [text, setText] = useState(String(state?.config.reminderIntervalMinutes ?? 30));

  if (!state) return null;
  const { config, status, reminderPermissions } = state;
  const locked = status.locked;

  const interval = Number(text);
  const valid = Number.isInteger(interval) && interval >= 1 && interval <= MAX_INTERVAL;
  const length = config.endMinutes - config.startMinutes;
  const windowMinutes = length > 0 ? length : length + 24 * 60;

  const save = async () => {
    const canRing = !enabled || (await ensureCanRing());
    update({
      reminderEnabled: enabled,
      reminderIntervalMinutes: valid ? interval : config.reminderIntervalMinutes,
    });
    // Otherwise stay here, where the notice explains what is missing.
    if (canRing) router.back();
  };

  const test = async () => {
    if (await ensureCanRing()) AppBlocker?.testReminder();
    refresh();
  };

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      {locked && <Notice>The refocus timer can’t be changed during focus time.</Notice>}

      <Card style={styles.row}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Refocus timer</Text>
          <Text style={styles.detail}>
            Your phone rings like an alarm clock at regular intervals during focus time, in case
            something around you distracted you.
          </Text>
        </View>
        <Switch
          accessibilityLabel="Refocus timer"
          value={enabled}
          disabled={locked}
          onValueChange={setEnabled}
        />
      </Card>

      {enabled && (
        <>
          <Card style={{ gap: 14 }}>
            <Text style={styles.label}>Ring every</Text>
            <View style={styles.inputRow}>
              <TextInput
                accessibilityLabel="Minutes between rings"
                style={[styles.input, locked && { opacity: 0.5 }]}
                value={text}
                onChangeText={(t) => setText(t.replace(/\D/g, ''))}
                editable={!locked}
                keyboardType="number-pad"
                maxLength={3}
                selectTextOnFocus
              />
              <Text style={styles.unit}>minutes</Text>
            </View>
            <View style={styles.presets}>
              {PRESETS.map((m) => {
                const on = interval === m;
                return (
                  <Pressable
                    key={m}
                    accessibilityRole="button"
                    accessibilityState={{ selected: on, disabled: locked }}
                    disabled={locked}
                    onPress={() => setText(String(m))}
                    style={[styles.preset, on && styles.presetOn, locked && { opacity: 0.5 }]}>
                    <Text style={[styles.presetText, on && styles.presetTextOn]}>{formatDuration(m)}</Text>
                  </Pressable>
                );
              })}
            </View>
          </Card>

          {!valid ? (
            <Text style={styles.error}>Enter a whole number from 1 to {MAX_INTERVAL}.</Text>
          ) : interval >= windowMinutes ? (
            <Notice>
              Your focus time lasts {formatDuration(windowMinutes)}, so the timer would never ring.
              Choose a shorter interval.
            </Notice>
          ) : (
            <Text style={styles.hint}>
              First ring {formatDuration(interval)} after focus time starts. Each ring lasts up to a
              minute, or until you tap “I’m focused”. It uses your alarm volume.
            </Text>
          )}

          {!reminderPermissions.notifications && (
            <>
              <Notice>FocusLock needs permission to show notifications, or it can’t ring.</Notice>
              <Button
                title="Open notification settings"
                variant="secondary"
                onPress={() => AppBlocker?.openNotificationSettings()}
              />
            </>
          )}
          {!reminderPermissions.exactAlarms && (
            <>
              <Notice>
                Allow “Alarms & reminders” so it rings on time. Without it, Android may ring several
                minutes late.
              </Notice>
              <Button
                title="Allow alarms & reminders"
                variant="secondary"
                onPress={() => AppBlocker?.openExactAlarmSettings()}
              />
            </>
          )}

          <Button title="Test the alarm now" variant="secondary" onPress={test} />
        </>
      )}

      <Button title="Save" onPress={save} disabled={locked || (enabled && !valid)} />
    </ScrollView>
  );
}

const createStyles = (colors: Colors) =>
  StyleSheet.create({
    container: { padding: 16, gap: 12 },
    row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    title: { fontSize: 16, fontWeight: '600', color: colors.text },
    detail: { fontSize: 13, lineHeight: 18, color: colors.muted, marginTop: 2 },
    label: { fontSize: 13, fontWeight: '600', color: colors.muted, textTransform: 'uppercase' },
    inputRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12 },
    input: {
      width: 110,
      paddingVertical: 8,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.bg,
      color: colors.accent,
      fontSize: 36,
      fontWeight: '700',
      textAlign: 'center',
    },
    unit: { fontSize: 16, color: colors.text },
    presets: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' },
    preset: {
      paddingVertical: 10,
      paddingHorizontal: 14,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.card,
    },
    presetOn: { backgroundColor: colors.primary, borderColor: colors.primary },
    presetText: { fontSize: 14, fontWeight: '600', color: colors.text },
    presetTextOn: { color: colors.primaryText },
    hint: { fontSize: 14, lineHeight: 20, color: colors.muted, textAlign: 'center' },
    error: { fontSize: 14, color: colors.danger, textAlign: 'center' },
  });
