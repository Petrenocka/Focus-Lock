import * as Print from 'expo-print';
import { useImperativeHandle, useRef, type Ref } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';

type SvgRef = { toDataURL: (cb: (base64: string) => void) => void };

export type QrImageHandle = {
  /** Opens the system print dialog (which also offers "Save as PDF"). */
  print: () => void;
};

const printHtml = (base64Png: string) => `
<html>
  <body style="font-family: sans-serif; text-align: center; padding-top: 48px;">
    <h1>FocusLock unlock code</h1>
    <img src="data:image/png;base64,${base64Png}" style="width: 320px; height: 320px;" />
    <p>Scan this code to unlock your apps during focus time.<br/>
    Put it somewhere that takes some effort to reach.</p>
  </body>
</html>`;

type Props = { value: string; size?: number; ref?: Ref<QrImageHandle> };

export function QrImage({ value, size = 220, ref }: Props) {
  const svg = useRef<SvgRef | null>(null);

  useImperativeHandle(ref, () => ({
    print: () =>
      svg.current?.toDataURL((base64) => {
        Print.printAsync({ html: printHtml(base64) }).catch((e: unknown) =>
          Alert.alert('Could not print', String(e)),
        );
      }),
  }));

  return (
    <View style={styles.frame}>
      <QRCode value={value} size={size} getRef={(c) => (svg.current = c as unknown as SvgRef)} />
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { alignSelf: 'center', padding: 12, backgroundColor: '#fff', borderRadius: 12 },
});
