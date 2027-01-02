import { CameraView, useCameraPermissions } from 'expo-camera';
import { useRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { type Colors, useThemedStyles } from '@/lib/theme';

import { Button } from './ui';

type Props = {
  /** Return false to reject the code; scanning resumes after a short pause. */
  onScan: (data: string) => boolean | void;
};

const RETRY_DELAY_MS = 1500;

export function QrScanner({ onScan }: Props) {
  const styles = useThemedStyles(createStyles);
  const [permission, requestPermission] = useCameraPermissions();
  // A ref, not state: the camera fires many events per second for the same code.
  const busy = useRef(false);

  if (!permission) return <View style={styles.frame} />;

  if (!permission.granted) {
    return (
      <View style={[styles.frame, styles.center]}>
        <Text style={styles.text}>FocusLock needs the camera to scan your unlock QR code.</Text>
        <Button title="Allow camera" onPress={requestPermission} />
      </View>
    );
  }

  return (
    <View style={styles.frame}>
      <CameraView
        style={StyleSheet.absoluteFill}
        facing="back"
        barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
        onBarcodeScanned={({ data }) => {
          if (busy.current) return;
          busy.current = true;
          const accepted = onScan(data);
          if (accepted === false) {
            setTimeout(() => (busy.current = false), RETRY_DELAY_MS);
          }
        }}
      />
    </View>
  );
}

const createStyles = (colors: Colors) =>
  StyleSheet.create({
    frame: {
      width: '100%',
      aspectRatio: 1,
      borderRadius: 16,
      overflow: 'hidden',
      backgroundColor: '#000',
    },
    center: {
      alignItems: 'center',
      justifyContent: 'center',
      gap: 16,
      padding: 24,
      backgroundColor: colors.card,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.border,
    },
    text: { textAlign: 'center', color: colors.text, fontSize: 15 },
  });
