// Mesaj istekleri: arkadaşın olmayanlardan gelen mesajlar burada bekler (bildirim gelmez)
import { useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { ask, displayName, useKanka } from '@/lib/kanka';
import { C, F } from '@/lib/theme';
import { Screen } from '@/components/AdminUI';
import { T } from '@/components/ui';
import { Icon } from '@/components/Icon';
import { Avatar } from '@/components/Avatar';
import { istekIslem } from '@/components/IstekKart';
import { when } from '@/lib/time';
import type { Dm } from '@/lib/types';

type Mut = { servers?: { id: string; name: string }[]; friends?: string[] };

function IstekSatir({ d }: { d: Dm }) {
  const w = d.with || '';
  const [m, setM] = useState<Mut | null>(null);
  useEffect(() => { ask<Mut>('mutuals', w).then(setM).catch(() => {}); }, [w]);
  const sv = (m?.servers || []).filter(x => x.id !== 's1'), fr = m?.friends || [];
  const ortak = m ? [fr.length ? `${fr.length} ortak arkadaş` : '', sv.length ? `${sv.length} ortak sunucu` : ''].filter(Boolean).join(' · ') || 'Ortak arkadaşınız ya da sunucunuz yok' : '';
  const prev = d.prev?.e ? 'Şifreli mesaj' : d.prev?.t || 'Mesaj';
  const ac = () => router.push({ pathname: '/kanal/[id]', params: { id: d.id } });
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${displayName(w)} kişisinden gelen istek, açmak için dokun`} onPress={ac}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 16, backgroundColor: pressed ? C.hover : C.card })}>
      <Avatar name={w} size={46} />
      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
          <T numberOfLines={1} style={{ flexShrink: 1, fontFamily: F.black, fontSize: 15 }}>{displayName(w)}</T>
          <T style={{ fontSize: 11.5, color: C.faint }}>{d.last ? when(d.last) : ''}</T>
        </View>
        <T numberOfLines={1} style={{ fontSize: 13.5, color: C.ink2 }}>{prev}</T>
        {!!ortak && <T numberOfLines={1} style={{ fontSize: 12, color: fr.length || sv.length ? C.muted : '#ffb86b' }}>{ortak}</T>}
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="Kabul et" hitSlop={6} onPress={() => istekIslem(d.id, 'kabul').then(ok => ok && ac())}
        style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: C.accent, alignItems: 'center', justifyContent: 'center' }}><Icon name="check" size={19} color={C.onAccent} stroke={2.6} /></Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="Sil" hitSlop={6} onPress={() => istekIslem(d.id, 'sil')}
        style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: C.field, alignItems: 'center', justifyContent: 'center' }}><Icon name="close" size={18} /></Pressable>
    </Pressable>
  );
}

export default function Istekler() {
  const dms = useKanka(s => s.dms);
  const reqs = useMemo(() => dms.filter(d => d.req).sort((a, b) => (b.last || 0) - (a.last || 0)), [dms]);
  const hepsi = () => Alert.alert('Bütün mesaj istekleri silinsin mi?', undefined, [{ text: 'Vazgeç', style: 'cancel' }, { text: 'Hepsini sil', style: 'destructive', onPress: () => istekIslem('', 'hepsiniSil') }]);
  return (
    <Screen title="Mesaj istekleri" sub={reqs.length ? `${reqs.length} istek` : 'Arkadaşın olmayanlardan'}
      right={reqs.length ? <Pressable accessibilityRole="button" onPress={hepsi} style={{ paddingHorizontal: 12, height: 36, justifyContent: 'center' }}><T style={{ color: '#f87171', fontFamily: F.heavy, fontSize: 13.5 }}>Tümünü sil</T></Pressable> : undefined}>
      <View style={{ flexDirection: 'row', gap: 12, padding: 14, borderRadius: 16, backgroundColor: 'rgba(212,255,0,0.08)', borderWidth: 1, borderColor: 'rgba(212,255,0,0.2)' }}>
        <Icon name="shield" size={20} color={C.accent} />
        <T style={{ flex: 1, fontSize: 13, lineHeight: 18, color: C.ink2 }}>Arkadaşın olmayanlardan gelen mesajlar burada bekler, bildirim gelmez. Kabul edene kadar karşı taraf en fazla 3 mesaj atabilir ve seni arayamaz.</T>
      </View>
      {reqs.map(d => <IstekSatir key={d.id} d={d} />)}
      {!reqs.length && (
        <View style={{ alignItems: 'center', gap: 8, paddingVertical: 40 }}>
          <Icon name="mail" size={34} color={C.faint} />
          <T style={{ fontFamily: F.heavy, fontSize: 15 }}>Bekleyen mesaj isteği yok</T>
          <T style={{ color: C.muted, fontSize: 13, textAlign: 'center' }}>Arkadaşın olmayan biri yazınca burada görünür.</T>
        </View>
      )}
      <Pressable accessibilityRole="button" onPress={() => router.push('/gizlilik' as any)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, borderRadius: 16, backgroundColor: C.card, marginTop: 6 }}>
        <Icon name="lock" size={18} color={C.muted} />
        <T style={{ flex: 1, fontFamily: F.heavy, fontSize: 14 }}>Gizlilik ayarları</T>
        <Icon name="chevron" size={16} color={C.muted} />
      </Pressable>
    </Screen>
  );
}
