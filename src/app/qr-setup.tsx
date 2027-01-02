import * as Crypto from 'expo-crypto';
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text } from 'react-native';

import { QrImage, type QrImageHandle } from '@/components/QrCode';
import { QrScanner } from '@/components/QrScanner';
import { Button, Card, Notice } from '@/components/ui';
import { type Colors, useThemedStyles } from '@/lib/theme';
import { useBlocker } from '@/lib/useBlocker';

type Mode =
  | { kind: 'overview' }
  | { kind: 'generated'; code: string }
  | { kind: 'scanning' }
  | { kind: 'scanned'; code: string };

export default function QrSetup() {
  const styles = useThemedStyles(createStyles);
  const { state, update } = useBlocker();
  const [mode, setMode] = useState<Mode>({ kind: 'overview' });
  const qr = useRef<QrImageHandle>(null);

  if (!state) return null;
  const current = state.config.unlockCode;
  const locked = state.status.locked;

  const save = (code: string) => {
    const commit = () => {
      update({ unlockCode: code });
      router.back();
    };
    if (current && current !== code) {
      Alert.alert('Replace unlock code?', 'Your current QR code will stop working.', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Replace', style: 'destructive', onPress: commit },
      ]);
    } else {
      commit();
    }
  };

  if (mode.kind === 'generated') {
    return (
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.lead}>
          Print this code, or save it as a PDF, and put it somewhere that takes effort to reach.
        </Text>
        <QrImage ref={qr} value={mode.code} />
        <Button title="Print / save as PDF" variant="secondary" onPress={() => qr.current?.print()} />
        <Button title="Use this code" onPress={() => save(mode.code)} />
        <Button title="Back" variant="secondary" onPress={() => setMode({ kind: 'overview' })} />
      </ScrollView>
    );
  }

  if (mode.kind === 'scanning') {
    return (
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.lead}>
          Point the camera at any QR code you own, such as one on a product box, a poster or a
          card. That code will unlock FocusLock from now on.
        </Text>
        <QrScanner onScan={(code) => setMode({ kind: 'scanned', code })} />
        <Button title="Cancel" variant="secondary" onPress={() => setMode({ kind: 'overview' })} />
      </ScrollView>
    );
  }

  if (mode.kind === 'scanned') {
    return (
      <ScrollView contentContainerStyle={styles.container}>
        <Card>
          <Text style={styles.label}>Scanned code</Text>
          <Text style={styles.code} numberOfLines={3}>
            {mode.code}
          </Text>
        </Card>
        <Notice>
          Keep this QR code. If you lose it, you can’t unlock apps until focus time ends.
        </Notice>
        <Button title="Use this code" onPress={() => save(mode.code)} />
        <Button title="Scan again" variant="secondary" onPress={() => setMode({ kind: 'scanning' })} />
      </ScrollView>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      {locked && <Notice>The unlock code can’t be changed during focus time.</Notice>}

      {current ? (
        <Card style={{ gap: 12 }}>
          <Text style={styles.label}>Your current unlock code</Text>
          <QrImage ref={qr} value={current} size={180} />
          <Button title="Print / save as PDF" variant="secondary" onPress={() => qr.current?.print()} />
        </Card>
      ) : (
        <Text style={styles.lead}>
          During focus time, the only way to open a blocked app is to scan this QR code. Choose
          how to get one:
        </Text>
      )}

      <Button
        title="Generate a code to print"
        disabled={locked}
        onPress={() => setMode({ kind: 'generated', code: `focuslock:${Crypto.randomUUID()}` })}
      />
      <Button
        title="Use a QR code I already have"
        variant="secondary"
        disabled={locked}
        onPress={() => setMode({ kind: 'scanning' })}
      />
    </ScrollView>
  );
}

const createStyles = (colors: Colors) =>
  StyleSheet.create({
    container: { padding: 16, gap: 12 },
    lead: { fontSize: 15, lineHeight: 22, color: colors.text },
    label: { fontSize: 13, fontWeight: '600', color: colors.muted, textTransform: 'uppercase' },
    code: { fontSize: 15, color: colors.text, marginTop: 6, fontFamily: 'monospace' },
  });
