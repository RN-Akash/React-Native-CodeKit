/**
 * Example app screen for react-native-codekit.
 * Copy into a React Native app that has the peer dependencies installed.
 */
import { useRef, useState } from 'react';
import { Button, Modal, ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  CodeView,
  ScannerScreen,
  parseCodeValue,
  payloads,
  shareCodeValue,
  type CodeViewRef,
  type ScannedCode,
} from 'react-native-codekit';
import { saveCodeToGallery, shareCodeImage } from 'react-native-codekit/share';

export default function App() {
  const [scanning, setScanning] = useState(false);
  const [last, setLast] = useState<ScannedCode | null>(null);
  const qrRef = useRef<CodeViewRef>(null);
  const wifi = payloads.wifi({ ssid: 'Office', password: 'correct-horse' });

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Text style={styles.h1}>Generate</Text>
      <CodeView ref={qrRef} value={wifi} size={220} errorCorrectionLevel="H" color="#111827" />
      <View style={styles.row}>
        <Button title="Share image" onPress={() => shareCodeImage(qrRef, { message: 'Office wifi' })} />
        <Button title="Save to photos" onPress={() => saveCodeToGallery(qrRef, { album: 'Codes' })} />
      </View>
      <CodeView value="5901234123457" format="ean-13" size={280} />
      <CodeView value="ORDER-2026-0042" format="code-128" size={300} showText />

      <Text style={styles.h1}>Scan</Text>
      <Button title="Open scanner" onPress={() => setScanning(true)} />
      {last && (
        <View style={styles.card}>
          <Text>
            {last.format} · {last.contentType}
          </Text>
          <Text selectable style={styles.value}>
            {last.value}
          </Text>
          <Button title="Share text" onPress={() => shareCodeValue(last.value)} />
        </View>
      )}

      <Modal visible={scanning} animationType="slide" onRequestClose={() => setScanning(false)}>
        <ScannerScreen
          formats={['qr-code', 'ean-13', 'code-128']}
          onScan={(code) => {
            setLast(code);
            setScanning(false);
          }}
          onClose={() => setScanning(false)}
          labels={{ title: 'Scan a code', hint: 'Hold steady over the code' }}
          theme={{ primaryColor: '#2563EB' }}
        />
      </Modal>
    </ScrollView>
  );
}

/** Variant: keep scanning and show each result on top of the camera. */
export function ContinuousScanner({ onDone }: { onDone: () => void }) {
  return (
    <ScannerScreen
      mode="single"
      onScan={() => undefined}
      onClose={onDone}
      overlayProps={{ windowAspectRatio: 0.5, windowWidth: 0.85 }}
      renderResult={({ code, rescan }) => {
        const parsed = parseCodeValue(code.value);
        return (
          <View style={styles.card}>
            <Text style={styles.value}>{parsed.type === 'url' ? parsed.url : code.value}</Text>
            <Button title="Scan again" onPress={rescan} />
          </View>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  page: { padding: 24, gap: 16, alignItems: 'center' },
  h1: { fontSize: 22, fontWeight: '700', alignSelf: 'flex-start' },
  row: { flexDirection: 'row', gap: 12 },
  card: { backgroundColor: '#fff', padding: 16, borderRadius: 12, gap: 8, alignSelf: 'stretch' },
  value: { fontSize: 16, fontWeight: '600' },
});
