import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { Button, Notice } from '@/components/ui';
import { type Colors, useAppTheme, useThemedStyles } from '@/lib/theme';
import { useBlocker } from '@/lib/useBlocker';
import AppBlocker, { type InstalledApp } from '@modules/app-blocker';

export default function Apps() {
  const { colors } = useAppTheme();
  const styles = useThemedStyles(createStyles);
  const { state, update } = useBlocker();
  const [apps, setApps] = useState<InstalledApp[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<Set<string>>(
    () => new Set(state?.config.blockedPackages ?? []),
  );

  useEffect(() => {
    AppBlocker?.getInstalledApps(96)
      .then(setApps)
      .catch((e: unknown) => setError(String(e)));
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!apps) return [];
    const list = q ? apps.filter((a) => a.label.toLowerCase().includes(q)) : apps;
    // Selected apps first, so the current choice is easy to review.
    return [...list].sort((a, b) => Number(selected.has(b.packageName)) - Number(selected.has(a.packageName)));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- re-sort only when the list or query changes, not on every tap
  }, [apps, query]);

  if (!state) return null;
  const locked = state.status.locked;

  const toggle = (pkg: string) =>
    setSelected((cur) => {
      const next = new Set(cur);
      if (next.has(pkg)) next.delete(pkg);
      else next.add(pkg);
      return next;
    });

  const save = () => {
    update({ blockedPackages: [...selected] });
    router.back();
  };

  return (
    <View style={styles.container}>
      {locked && (
        <View style={styles.pad}>
          <Notice>The app list can’t be changed during focus time.</Notice>
        </View>
      )}
      <TextInput
        style={styles.search}
        placeholder="Search apps"
        placeholderTextColor={colors.muted}
        value={query}
        onChangeText={setQuery}
        autoCorrect={false}
      />
      {error ? (
        <Text style={styles.error}>Could not load apps: {error}</Text>
      ) : !apps ? (
        <ActivityIndicator style={{ marginTop: 32 }} />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(a) => a.packageName}
          contentContainerStyle={{ paddingBottom: 100 }}
          renderItem={({ item }) => {
            const on = selected.has(item.packageName);
            return (
              <Pressable
                disabled={locked}
                onPress={() => toggle(item.packageName)}
                style={({ pressed }) => [styles.row, pressed && { opacity: 0.6 }]}>
                <Image source={{ uri: item.icon }} style={styles.icon} />
                <Text style={styles.label} numberOfLines={1}>
                  {item.label}
                </Text>
                <View style={[styles.box, on && styles.boxOn]}>
                  {on && <Text style={styles.boxMark}>✓</Text>}
                </View>
              </Pressable>
            );
          }}
        />
      )}
      <View style={styles.footer}>
        <Button title={`Save (${selected.size} selected)`} onPress={save} disabled={locked} />
      </View>
    </View>
  );
}

const createStyles = (colors: Colors) =>
  StyleSheet.create({
    container: { flex: 1 },
    pad: { paddingHorizontal: 16, paddingTop: 8 },
    search: {
      margin: 16,
      marginBottom: 8,
      paddingHorizontal: 14,
      paddingVertical: 10,
      borderRadius: 12,
      backgroundColor: colors.card,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.border,
      fontSize: 16,
      color: colors.text,
    },
    row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10, gap: 14 },
    icon: { width: 40, height: 40 },
    label: { flex: 1, fontSize: 16, color: colors.text },
    box: {
      width: 26,
      height: 26,
      borderRadius: 7,
      borderWidth: 2,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    boxOn: { backgroundColor: colors.primary, borderColor: colors.primary },
    boxMark: { color: '#fff', fontWeight: '700' },
    error: { margin: 16, color: colors.danger },
    footer: { position: 'absolute', left: 16, right: 16, bottom: 24 },
  });
