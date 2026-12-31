import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { BackHandler, ScrollView, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { QrScanner } from '@/components/QrScanner';
import { Button } from '@/components/ui';
import { formatTime } from '@/lib/time';
import { useBlocker } from '@/lib/useBlocker';
import AppBlocker from '@modules/app-blocker';

/** Opened by the native accessibility service: focuslock://blocked?pkg=...&label=... */
export default function Blocked() {
  const { pkg, label } = useLocalSearchParams<{ pkg?: string; label?: string }>();
  const { state, refresh } = useBlocker();
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!state) return null;
  const appName = label || pkg || 'This app';
  const { status, config } = state;

  // Leave FocusLock; the user lands on the home screen.
  const close = () => BackHandler.exitApp();

  const onScan = (code: string) => {
    if (code !== config.unlockCode) {
      setError("That's not your unlock code.");
      return false;
    }
    AppBlocker?.unlockCurrentWindow();
    setScanning(false);
    setError(null);
    refresh();
    return true;
  };

  if (!status.locked) {
    return (
      <SafeAreaView style={[styles.screen, styles.unlocked]}>
        <Text style={styles.emoji}>🔓</Text>
        <Text style={styles.title}>Unlocked</Text>
        <Text style={styles.body}>
          {status.inWindow && status.windowEndsAt
            ? `${appName} can be used until focus time ends at ${formatTime(status.windowEndsAt)}.`
            : `${appName} isn't blocked right now.`}
        </Text>
        <Button title="Done" onPress={close} style={styles.wide} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        {!scanning && <Text style={styles.emoji}>🔒</Text>}
        <Text style={styles.title}>{appName} is blocked</Text>
        {status.windowEndsAt && (
          <Text style={styles.body}>Focus time ends at {formatTime(status.windowEndsAt)}.</Text>
        )}

        {scanning ? (
          <>
            <QrScanner onScan={onScan} />
            {error && <Text style={styles.error}>{error}</Text>}
            <Button title="Cancel" variant="secondary" onPress={() => setScanning(false)} style={styles.wide} />
          </>
        ) : (
          <>
            <Button title="Back to focus" onPress={close} style={styles.wide} />
            <Button
              title="Scan QR code to unlock"
              variant="secondary"
              onPress={() => setScanning(true)}
              style={styles.wide}
            />
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#0F172A' },
  unlocked: { alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12 },
  content: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 14 },
  emoji: { fontSize: 64 },
  title: { fontSize: 26, fontWeight: '700', color: '#fff', textAlign: 'center' },
  body: { fontSize: 16, color: '#CBD5E1', textAlign: 'center', marginBottom: 12 },
  error: { color: '#FCA5A5', fontSize: 15 },
  wide: { alignSelf: 'stretch' },
});
