// Görünmez ses motoru: sesli odadayken açık durur, gelen ve çalınan notaları WebAudio ile seslendirir
import { useEffect, useRef } from 'react';
import { View } from 'react-native';
import { WebView } from 'react-native-webview';
import { INSTR_HTML, setInstrSink } from '@/lib/instrEngine';

const WV = WebView as unknown as React.ComponentType<any>;
export function InstrHost() {
  const wv = useRef<{ postMessage: (s: string) => void } | null>(null);
  useEffect(() => { setInstrSink((i, n, v) => wv.current?.postMessage(JSON.stringify({ i, n, v }))); return () => setInstrSink(null); }, []);
  return (
    <View pointerEvents="none" style={{ position: 'absolute', width: 1, height: 1, opacity: 0, left: -10, top: -10 }}>
      <WV ref={wv} source={{ html: INSTR_HTML, baseUrl: 'https://kankahq.com' }} style={{ width: 1, height: 1 }}
        javaScriptEnabled originWhitelist={['*']} mediaPlaybackRequiresUserAction={false} allowsInlineMediaPlayback />
    </View>
  );
}
