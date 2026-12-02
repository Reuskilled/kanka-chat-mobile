// Sunucu etiketi: üyelerin isimlerinin yanına takabildiği küçük rozet (ör. 🦝 KNK). Webdeki ayarla aynı kurallar:
// 2-4 harf/rakam; Neon/Çift renk stilleri ve canlı efektler sunucuda 2 Energy ister (Kanka HQ ve yıldızlı sunucularda serbest).
import { useState } from 'react';
import { Alert, Pressable, TextInput, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useKanka } from '@/lib/kanka';
import { act, can } from '@/lib/admin';
import { Screen, Section, ToggleRow, Empty, Chips } from '@/components/AdminUI';
import { T, Button } from '@/components/ui';
import { TagView } from '@/components/TagChip';
import { C, F } from '@/lib/theme';

const ICONS = ['🦝', '🔥', '⚡', '🎮', '👑', '💎', '🌙', '⭐', '🍀', '🐺', '🦊', '🐉', '🎧', '🎯', '🏆', '🚀', '💀', '❤️', '🌊', '🍕', '🎵', '🌸', '🛡️', '⚔️'];
const COLORS = ['#c8ff00', '#ff7a59', '#4aa8ff', '#b07cff', '#ff6b9a', '#2fd3c3', '#f6c445', '#4cc38a', '#e5484d', '#e4e4e7'];
const STYLES: [string, string, number][] = [['soft', 'Klasik Cam', 0], ['neon', 'Neon Hat', 2], ['duo', 'Çift Renk', 2]];
const FX: [string, string, number][] = [['none', 'Sade', 0], ['shimmer', 'Parıltı', 2], ['pulse', 'Nabız', 2], ['bounce', 'Hover', 2]];

export default function SunucuEtiketi() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const s = useKanka(st => st.servers.find(x => x.id === id) || null);
  const cur = s?.tag;
  const [d, setD] = useState(() => ({ t: cur?.t || '', i: cur?.i || '🦝', c: cur?.c || COLORS[0], st: cur?.st || 'soft', fx: cur?.fx || 'none', on: cur?.on !== false }));
  const [busy, setBusy] = useState(false);
  if (!s) return <Screen title="Sunucu etiketi"><Empty text="Sunucu bulunamadı." /></Screen>;
  if (!can(s, 'manageServer')) return <Screen title="Sunucu etiketi"><Empty text="Bunun için sunucuyu yönetme yetkin olmalı." /></Screen>;
  if (!s.tagAllowed) return <Screen title="Sunucu etiketi"><Empty text="Sunucu etiketi şimdilik test aşamasında; sadece izin verilen sunucularda açık." /></Screen>;
  const en = s.energy?.total || 0;
  const free = s.id === 's1' || !!s.siteAdmin || ((s as any).badges || []).some((b: any) => (b?.id || b) === 'yildiz');
  const ok = (cost: number) => free || !cost || en >= cost;
  const px = d.i.startsWith('px:');
  const save = async () => {
    setBusy(true); const e = await act('srvTagSave', { serverId: s.id, ...d, t: d.t.trim() }); setBusy(false);
    Alert.alert(e ? 'Kaydedilemedi' : 'Kaydedildi', e || 'Sunucu etiketi güncellendi; üyeler artık takabilir.');
  };
  const pick = (cost: number, fn: () => void, what: string) => ok(cost) ? fn() : Alert.alert('Kilitli', `${what} için sunucuda en az ${cost} Energy gerekli (şu an ${en}).`);
  return (
    <Screen title="Sunucu etiketi" sub={s.name}>
      <T style={{ color: C.muted, fontSize: 13.5 }}>Üyeler bu etiketi isimlerinin yanına takabilir; herkes etikete dokunup sunucunu görür.</T>
      <View style={{ alignItems: 'center', paddingVertical: 14, borderRadius: 16, backgroundColor: C.card }}>
        {d.t.trim().length >= 2 ? <TagView d={{ ...d, t: d.t.trim().toLocaleUpperCase('tr'), ad: s.name }} big /> : <T style={{ color: C.faint }}>Önizleme için en az 2 harf yaz</T>}
      </View>
      <Section>
        <ToggleRow title="Etiket açık" sub="Kapatırsan kimse takamaz; takanlarda da görünmez" value={d.on} onChange={v => setD({ ...d, on: v })} last />
      </Section>
      <T style={{ fontFamily: F.heavy, color: C.muted, fontSize: 12.5 }}>Etiket (2-4 harf ya da rakam)</T>
      <TextInput value={d.t} onChangeText={v => setD({ ...d, t: v.replace(/\s+/g, '').slice(0, 4).toLocaleUpperCase('tr') })} autoCapitalize="characters" maxLength={4} placeholder="KNK" placeholderTextColor={C.faint}
        accessibilityLabel="Etiket metni" style={{ height: 48, borderRadius: 12, backgroundColor: C.field, color: C.ink, fontSize: 18, fontFamily: F.black, paddingHorizontal: 14, letterSpacing: 2 }} />
      <T style={{ fontFamily: F.heavy, color: C.muted, fontSize: 12.5 }}>Simge{px ? ' (webde seçilmiş piksel simge kullanılıyor; değiştirmek için birini seç)' : ''}</T>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        {ICONS.map(x => (
          <Pressable key={x} accessibilityRole="radio" accessibilityLabel={`Simge ${x}`} accessibilityState={{ selected: d.i === x }} onPress={() => setD({ ...d, i: x })}
            style={{ width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: d.i === x ? C.accentSoft : C.field, borderWidth: 1.5, borderColor: d.i === x ? C.accent : 'transparent' }}>
            <T style={{ fontSize: 22 }}>{x}</T>
          </Pressable>
        ))}
      </View>
      <T style={{ fontFamily: F.heavy, color: C.muted, fontSize: 12.5 }}>Renk</T>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {COLORS.map(x => (
          <Pressable key={x} accessibilityRole="radio" accessibilityLabel={`Renk ${x}`} accessibilityState={{ selected: d.c === x }} onPress={() => setD({ ...d, c: x })}
            style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: x, borderWidth: 3, borderColor: d.c === x ? C.ink : 'transparent' }} />
        ))}
      </View>
      <T style={{ fontFamily: F.heavy, color: C.muted, fontSize: 12.5 }}>Stil</T>
      <Chips value={d.st} options={STYLES.map(([k, l, c]) => [k, ok(c) ? l : l + ' 🔒'] as [string, string])} onChange={v => { const x = STYLES.find(y => y[0] === v)!; pick(x[2], () => setD({ ...d, st: v }), 'Özel çerçeve stilleri'); }} />
      <T style={{ fontFamily: F.heavy, color: C.muted, fontSize: 12.5 }}>Efekt (webde hareketli)</T>
      <Chips value={d.fx} options={FX.map(([k, l, c]) => [k, ok(c) ? l : l + ' 🔒'] as [string, string])} onChange={v => { const x = FX.find(y => y[0] === v)!; pick(x[2], () => setD({ ...d, fx: v }), 'Canlı efektler'); }} />
      <Button title="Kaydet" busy={busy} disabled={d.t.trim().length < 2} onPress={save} style={{ marginTop: 6 }} />
    </Screen>
  );
}
