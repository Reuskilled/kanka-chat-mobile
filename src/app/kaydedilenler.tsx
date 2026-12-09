// Kaydedilenler: sonra bakmak için kaydettiğin mesajlar ve hatırlatmalar (her cihazda aynı)
import { useMemo, useState } from 'react';
import { Alert, Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { displayName, savedDel, type Saved } from '@/lib/kanka';
import { remindLabel, useSaved } from '@/lib/saved';
import { C, F } from '@/lib/theme';
import { Screen, Section } from '@/components/AdminUI';
import { T } from '@/components/ui';
import { Icon } from '@/components/Icon';
import { Avatar } from '@/components/Avatar';
import { HatirlatSheet } from '@/components/Hatirlat';
import { when } from '@/lib/time';

const duz = (t: string) => t.replace(/(\*\*|__|~~|\|\||`)/g, '').replace(/^#+\s|^>\s/gm, '');

function Satir({ x, onRemind, simdi }: { x: Saved; onRemind: () => void; simdi: number }) {
  const a = x.snap?.author, yakin = !!x.remind && x.remind > simdi;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${a ? displayName(a) : 'Mesaj'}: ${x.snap?.text || ''}. Mesaja gitmek için dokun`}
      onPress={() => router.push({ pathname: '/kanal/[id]', params: { id: x.ch, m: x.mid } })}
      style={({ pressed }) => ({ flexDirection: 'row', gap: 12, padding: 12, borderRadius: 16, backgroundColor: pressed ? C.hover : C.card, alignItems: 'center' })}>
      {a ? <Avatar name={a} size={40} /> : <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: C.field, alignItems: 'center', justifyContent: 'center' }}><Icon name="bookmark" size={18} color={C.muted} /></View>}
      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
          <T numberOfLines={1} style={{ flexShrink: 1, fontFamily: F.black, fontSize: 14.5 }}>{a ? displayName(a) : 'Mesaj'}</T>
          <T numberOfLines={1} style={{ flexShrink: 2, fontSize: 11.5, color: C.faint }}>{x.where}{x.snap?.time ? ' · ' + when(x.snap.time) : ''}</T>
        </View>
        <T numberOfLines={2} style={{ fontSize: 13.5, color: x.gone ? C.faint : C.ink2, fontStyle: x.gone ? 'italic' : 'normal' }}>{x.gone ? 'Bu mesaj silinmiş' : duz(x.snap?.text || '') || (x.snap?.enc ? '🔒 Şifreli mesaj' : 'Mesaj')}</T>
        {yakin ? <T style={{ fontSize: 12, fontFamily: F.heavy, color: C.accent }}>⏰ {remindLabel(x.remind!)} hatırlatılacak</T>
          : x.fired ? <T style={{ fontSize: 12, color: C.faint }}>✓ Hatırlatıldı</T> : null}
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="Hatırlatma" hitSlop={6} onPress={onRemind} style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: C.field, alignItems: 'center', justifyContent: 'center' }}><Icon name="clock" size={17} color={yakin ? C.accent : C.ink} /></Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="Kaydedilenlerden çıkar" hitSlop={6} onPress={() => savedDel(x.id)} style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: C.field, alignItems: 'center', justifyContent: 'center' }}><Icon name="close" size={17} /></Pressable>
    </Pressable>
  );
}

export default function Kaydedilenler() {
  const list = useSaved();
  const [simdi] = useState(() => Date.now());
  const [h, setH] = useState<{ ch: string; mid: string; var?: number | null } | null>(null);
  const [up, rest] = useMemo(() => { const n = simdi; return [list.filter(x => x.remind && x.remind > n).sort((a, b) => a.remind! - b.remind!), list.filter(x => !(x.remind && x.remind > n))]; }, [list, simdi]);
  const hepsi = () => Alert.alert('Bütün kaydedilen mesajlar silinsin mi?', undefined, [{ text: 'Vazgeç', style: 'cancel' }, { text: 'Hepsini sil', style: 'destructive', onPress: () => savedDel('*') }]);
  const kart = (x: Saved) => <Satir key={x.id} x={x} simdi={simdi} onRemind={() => setH({ ch: x.ch, mid: x.mid, var: x.remind && x.remind > simdi ? x.remind : null })} />;
  return (
    <Screen title="Kaydedilenler" sub="Sonra bakacağın mesajlar ve hatırlatmalar"
      right={list.length > 1 ? <Pressable accessibilityRole="button" onPress={hepsi} style={{ paddingHorizontal: 12, height: 36, justifyContent: 'center' }}><T style={{ color: '#f87171', fontFamily: F.heavy, fontSize: 13.5 }}>Tümünü sil</T></Pressable> : undefined}>
      {!!up.length && <Section title={`Yaklaşan hatırlatmalar · ${up.length}`}><View style={{ gap: 8, padding: 8 }}>{up.map(kart)}</View></Section>}
      {!!rest.length && <Section title={`Kaydedilenler · ${rest.length}`}><View style={{ gap: 8, padding: 8 }}>{rest.map(kart)}</View></Section>}
      {!list.length && (
        <View style={{ alignItems: 'center', gap: 8, paddingVertical: 48, paddingHorizontal: 24 }}>
          <Icon name="bookmark" size={34} color={C.faint} />
          <T style={{ fontFamily: F.heavy, fontSize: 15 }}>Henüz kaydettiğin mesaj yok</T>
          <T style={{ color: C.muted, fontSize: 13, textAlign: 'center', lineHeight: 18 }}>Bir mesaja basılı tut, {'“Kaydet”'} ya da {'“Bana hatırlat”'} de. Hatırlatma zamanı gelince bildirim gelir.</T>
        </View>
      )}
      <HatirlatSheet hedef={h} onClose={() => setH(null)} />
    </Screen>
  );
}
