// Açık kaynak lisansları: uygulamanın kullandığı kütüphaneler (src/lib/lisanslar.gen.json, scripts/lisans-uret.js ile üretilir)
import { useMemo, useState } from 'react';
import { FlatList, Pressable, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Screen } from '@/components/AdminUI';
import { T } from '@/components/ui';
import { C, F } from '@/lib/theme';
import veri from '@/lib/lisanslar.gen.json';

type Paket = { ad: string; s: string; l: string; t: string[]; m: string | null; u: string | null };
const PAKETLER = (veri as { paketler: Paket[] }).paketler, METINLER = (veri as { metinler: Record<string, string> }).metinler;

// Uygulamanın içinde gelen, npm paketi olmayan parçalar
const EK: Paket[] = [
  { ad: 'Kanka sesleri', s: '', l: 'Kanka Chat', t: ['Uygulamadaki sesler Kanka Chat için üretildi.'], m: null, u: null },
];

export default function Lisanslar() {
  const insets = useSafeAreaInsets();
  const [q, setQ] = useState(''), [acik, setAcik] = useState<string | null>(null);
  const liste = useMemo(() => { const k = q.trim().toLocaleLowerCase('tr'); const t = [...PAKETLER, ...EK]; return k ? t.filter(p => p.ad.toLowerCase().includes(k) || p.l.toLowerCase().includes(k)) : t; }, [q]);
  return (
    <Screen title="Açık kaynak lisansları" sub={`${PAKETLER.length} kütüphane`} scroll={false}>
      <FlatList
        data={liste} keyExtractor={p => p.ad + p.s} keyboardShouldPersistTaps="handled" initialNumToRender={30}
        contentContainerStyle={{ padding: 14, paddingBottom: insets.bottom + 30, gap: 6 }}
        ListHeaderComponent={
          <View style={{ gap: 10, marginBottom: 6 }}>
            <T style={{ fontSize: 13, color: C.muted, lineHeight: 19 }}>Kanka Chat bu açık kaynak yazılımlarla yapıldı. Hepsine teşekkürler. Bir kütüphaneye dokununca lisans metni açılır.</T>
            <TextInput value={q} onChangeText={setQ} placeholder="Kütüphane ara" placeholderTextColor={C.faint} accessibilityLabel="Kütüphane ara"
              style={{ backgroundColor: C.field, color: C.ink, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10, fontFamily: F.bold, fontSize: 14.5 }} />
          </View>
        }
        renderItem={({ item: p }) => {
          const key = p.ad + p.s, on = acik === key;
          return (
            <Pressable onPress={() => setAcik(on ? null : key)} accessibilityRole="button" accessibilityState={{ expanded: on }} accessibilityLabel={`${p.ad}, ${p.l} lisansı`}
              style={{ backgroundColor: C.card, borderRadius: 12, padding: 12, gap: 4 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <T numberOfLines={1} style={{ flex: 1, fontFamily: F.heavy, fontSize: 14 }}>{p.ad}{p.s ? <T style={{ color: C.faint, fontSize: 12 }}>  {p.s}</T> : null}</T>
                <T style={{ fontSize: 12, color: C.muted, fontFamily: F.bold }}>{p.l}</T>
              </View>
              {on && <View style={{ gap: 6, marginTop: 4 }}>
                {p.t.map((x, i) => <T key={i} selectable style={{ fontSize: 12.5, color: C.ink }}>{x}</T>)}
                {!!p.u && <T selectable style={{ fontSize: 12, color: C.faint }}>{p.u.replace(/^git\+/, '').replace(/\.git$/, '')}</T>}
                {p.m ? <T selectable style={{ fontSize: 11.5, color: C.muted, lineHeight: 16 }}>{METINLER[p.m]}</T>
                  : !p.t.length && <T style={{ fontSize: 12, color: C.muted }}>Bu paket lisans dosyası içermiyor; lisansı: {p.l}.</T>}
              </View>}
            </Pressable>
          );
        }}
      />
    </Screen>
  );
}
