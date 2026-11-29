// Gerçek zamanlı arena oyunları (dart, bilardo, bilek güreşi, masa hokeyi): webdeki çizim kodu sunucudaki
// /arena-oyun sayfasında, WebView'de çalışır. Hamleler ve anlık girdiler buradan sunucuya gider.
import { useEffect, useRef } from 'react';
import { Vibration, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { SERVER } from '@/lib/config';
import { useRtBridge, type RtProps } from './rtBridge';

const WV = WebView as unknown as React.ComponentType<any>;
export function RtGame(p: RtProps) {
  const wv = useRef<{ postMessage: (s: string) => void } | null>(null);
  const send = useRef((o: unknown) => wv.current?.postMessage(JSON.stringify(o)));
  const onMsg = useRtBridge(p, o => send.current(o), ms => Vibration.vibrate(Math.max(10, Math.min(60, ms || 15))));
  useEffect(() => () => { wv.current = null; }, []);
  return (
    <View style={{ height: p.height, borderRadius: 16, overflow: 'hidden', backgroundColor: '#0b0b0e' }}>
      <WV ref={wv} source={{ uri: `${SERVER}/arena-oyun` }} style={{ flex: 1, backgroundColor: 'transparent' }} javaScriptEnabled originWhitelist={['*']}
        scrollEnabled={false} bounces={false} overScrollMode="never" setSupportMultipleWindows={false} mediaPlaybackRequiresUserAction={false} allowsInlineMediaPlayback
        onMessage={(e: { nativeEvent: { data: string } }) => { try { onMsg(JSON.parse(e.nativeEvent.data)); } catch {} }} />
    </View>
  );
}
