import DateTimePicker from '@react-native-community/datetimepicker';
import { router } from 'expo-router';
import { useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button, Card, Notice } from '@/components/ui';
import { type Colors, useAppTheme, useThemedStyles } from '@/lib/theme';
import { DAY_LABELS, dateToMinutes, formatMinutes, minutesToDate } from '@/lib/time';
import { useBlocker } from '@/lib/useBlocker';

type Editing = 'start' | 'end' | null;

export default function Schedule() {
  const { theme } = useAppTheme();
  const styles = useThemedStyles(createStyles);
  const { state, update } = useBlocker();
  const [start, setStart] = useState(state?.config.startMinutes ?? 9 * 60);
  const [end, setEnd] = useState(state?.config.endMinutes ?? 17 * 60);
  const [days, setDays] = useState<number[]>(state?.config.days ?? [1, 2, 3, 4, 5]);
  const [editing, setEditing] = useState<Editing>(null);

  if (!state) return null;
  const locked = state.status.locked;

  const toggleDay = (d: number) =>
    setDays((cur) => (cur.includes(d) ? cur.filter((x) => x !== d) : [...cur, d].sort()));

  const save = () => {
    update({ startMinutes: start, endMinutes: end, days });
    router.back();
  };

  // Monday-first for display.
  const dayOrder = [1, 2, 3, 4, 5, 6, 0];

  return (
    <ScrollView contentContainerStyle={styles.container}>
      {locked && <Notice>Focus hours can’t be changed during focus time.</Notice>}

      <Card style={styles.row}>
        <TimeField label="Starts" minutes={start} onPress={() => setEditing('start')} disabled={locked} />
        <TimeField label="Ends" minutes={end} onPress={() => setEditing('end')} disabled={locked} />
      </Card>

      {end <= start && (
        <Text style={styles.hint}>
          {end === start
            ? 'Start and end are the same, so blocking lasts a full 24 hours.'
            : `Runs overnight: from ${formatMinutes(start)} until ${formatMinutes(end)} the next morning.`}
        </Text>
      )}

      {editing && (
        <DateTimePicker
          mode="time"
          is24Hour
          themeVariant={theme}
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          value={minutesToDate(editing === 'start' ? start : end)}
          onChange={(event, date) => {
            if (Platform.OS === 'android') setEditing(null);
            if (event.type !== 'set' || !date) return;
            (editing === 'start' ? setStart : setEnd)(dateToMinutes(date));
          }}
        />
      )}

      <Text style={styles.sectionTitle}>Days</Text>
      <View style={styles.days}>
        {dayOrder.map((d) => {
          const on = days.includes(d);
          return (
            <Pressable
              key={d}
              disabled={locked}
              onPress={() => toggleDay(d)}
              style={[styles.day, on && styles.dayOn, locked && { opacity: 0.5 }]}>
              <Text style={[styles.dayText, on && styles.dayTextOn]}>{DAY_LABELS[d]}</Text>
            </Pressable>
          );
        })}
      </View>

      <Button title="Save" onPress={save} disabled={locked || days.length === 0} style={{ marginTop: 12 }} />
    </ScrollView>
  );
}

function TimeField(props: { label: string; minutes: number; onPress: () => void; disabled: boolean }) {
  const { colors } = useAppTheme();
  const styles = useThemedStyles(createStyles);
  return (
    <Pressable onPress={props.onPress} disabled={props.disabled} style={styles.timeField}>
      <Text style={styles.timeLabel}>{props.label}</Text>
      <Text style={[styles.time, props.disabled && { color: colors.muted }]}>
        {formatMinutes(props.minutes)}
      </Text>
    </Pressable>
  );
}

const createStyles = (colors: Colors) =>
  StyleSheet.create({
    container: { padding: 16, gap: 12 },
    row: { flexDirection: 'row' },
    timeField: { flex: 1, alignItems: 'center', paddingVertical: 8 },
    timeLabel: { fontSize: 13, color: colors.muted, textTransform: 'uppercase', fontWeight: '600' },
    time: { fontSize: 40, fontWeight: '700', color: colors.accent, marginTop: 4 },
    hint: { color: colors.muted, fontSize: 14, textAlign: 'center' },
    sectionTitle: { fontSize: 13, fontWeight: '600', color: colors.muted, marginTop: 8, textTransform: 'uppercase' },
    days: { flexDirection: 'row', justifyContent: 'space-between' },
    day: {
      width: 44,
      height: 44,
      borderRadius: 22,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
    },
    dayOn: { backgroundColor: colors.primary, borderColor: colors.primary },
    dayText: { fontSize: 13, fontWeight: '600', color: colors.text },
    dayTextOn: { color: '#fff' },
  });
