// Web önizlemesi: aynı sayfa iframe içinde
import { useEffect, useRef } from 'react';
import { View } from 'react-native';
import { SERVER } from '@/lib/config';
import { useRtBridge, type RtProps } from './rtBridge';

export function RtGame(p: RtProps) {
  const fr = useRef<HTMLIFrameElement | null>(null);
  const onMsg = useRtBridge(p, o => fr.current?.contentWindow?.postMessage(o, '*'), () => {});
  useEffect(() => {
    const h = (e: MessageEvent) => { if (e.source === fr.current?.contentWindow) onMsg(e.data); };
    window.addEventListener('message', h); return () => window.removeEventListener('message', h);
  }, [onMsg]);
  return (
    <View style={{ height: p.height, borderRadius: 16, overflow: 'hidden', backgroundColor: '#0b0b0e' }}>
      <iframe ref={fr} src={`${SERVER}/arena-oyun`} title="Oyun" style={{ border: 0, width: '100%', height: '100%', background: 'transparent' }} />
    </View>
  );
}
