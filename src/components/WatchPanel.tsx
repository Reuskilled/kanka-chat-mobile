// Birlikte izle (DM ve gruplar): biri YouTube linki açar, oynat/durdur/ileri sar herkese aynı anda uygulanır
import { useEffect, useRef, useState } from 'react';
import { AppState, Pressable, View } from 'react-native';
import { useKanka, watchCtl, watchStop } from '@/lib/kanka';
import { C, F } from '@/lib/theme';
import { T } from './ui';
import { Icon } from './Icon';
import { WatchView, type WatchRef } from './WatchView';
import { watchPos } from './watchHtml';

export function WatchPanel({ chId }: { chId: string }) {
  const st = useKanka(s => s.watch[chId] || null);
  const me = useKanka(s => s.me);
  const users = useKanka(s => s.users);
  const ref = useRef<WatchRef>(null);
  // Başkası oynattı/durdurdu/ileri sardı: bizde de uygula
  useEffect(() => { if (st) ref.current?.apply(st.playing, watchPos(st)); }, [st]);
  const ytKapali = useKanka(s => s.privCfg?.youtube === false);
  // YouTube kuralı: uygulama arka plandayken video/ses çalmaz. Oynatıcıyı kaldırıyoruz; dönünce kaldığı yerden yüklenir.
  const [onde, setOnde] = useState(AppState.currentState !== 'background');
  useEffect(() => { const sub = AppState.addEventListener('change', a => setOnde(a !== 'background')); return () => sub.remove(); }, []);
  if (!st) return null;
  if (ytKapali) return ( // Gizlilik'te YouTube kapalı: oynatıcı hiç yüklenmez
    <View style={{ marginHorizontal: 10, marginTop: 6, borderRadius: 14, padding: 14, backgroundColor: C.card, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <T style={{ fontSize: 15 }}>📺</T>
      <T style={{ flex: 1, fontSize: 12.5, color: C.muted }}>Birlikte izleme açık ama YouTube’u kapattığın için sende oynatılmıyor. Sen › Gizlilik ve güvenlik › YouTube.</T>
      <Pressable accessibilityRole="button" accessibilityLabel="Birlikte izlemeyi bitir" hitSlop={8} onPress={watchStop}><Icon name="close" size={18} color={C.muted} /></Pressable>
    </View>
  );
  return (
    <View style={{ marginHorizontal: 10, marginTop: 6, borderRadius: 14, overflow: 'hidden', backgroundColor: '#000' }}>
      <View style={{ aspectRatio: 16 / 9 }}>
        {onde && <WatchView key={st.videoId} ref={ref} videoId={st.videoId} onMsg={m => {
          if (m.t === 'ready') ref.current?.apply(st.playing, watchPos(st));
          else if (m.t === 'ctl') watchCtl(!!m.playing, m.time || 0);
        }} />}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 8, backgroundColor: C.card }}>
        <T style={{ fontSize: 15 }}>📺</T>
        <T numberOfLines={1} style={{ flex: 1, fontSize: 12.5, color: C.muted }}>Birlikte izliyorsunuz · <T style={{ fontSize: 12.5, fontFamily: F.heavy, color: C.ink2 }}>{st.by === me ? 'sen' : users[st.by]?.displayName || st.by}</T> {st.playing ? 'oynattı' : 'durdurdu'}</T>
        <Pressable accessibilityRole="button" accessibilityLabel="Birlikte izlemeyi bitir" hitSlop={8} onPress={watchStop}><Icon name="close" size={18} color={C.muted} /></Pressable>
      </View>
    </View>
  );
}
