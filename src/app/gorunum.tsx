// Market / Görünüm: avatar çerçevesi, profil efekti, isim afişi ve (site kurucusuna) isim stili.
// Öğeler webdeki Market kataloğundan üretilir (src/lib/kozmetik.gen.ts); açılma kuralları da webdekiyle aynı.
import { useState } from 'react';
import { Alert, Pressable, View } from 'react-native';
import { Image } from 'expo-image';
import { C, F } from '@/lib/theme';
import { abs } from '@/lib/config';
import { updateProfile, useKanka } from '@/lib/kanka';
import type { NameStyle } from '@/lib/types';
import { Screen, Chips, Section } from '@/components/AdminUI';
import { T, Button } from '@/components/ui';
import { Avatar } from '@/components/Avatar';
import { Icon } from '@/components/Icon';
import { MF_LIST, MfOrnek } from '@/components/MsgExtras';
import { AFISLER, AfisArka, CERCEVELER, CerceveKatmani, EFEKTLER, ProfilEfekti, SAHIP_EFEKTLERI, StilliIsim } from '@/components/Kozmetik';

function Card({ on, locked, note, onPress, children, title, wide }: { on: boolean; locked: boolean; note?: string; onPress: () => void; children: React.ReactNode; title: string; wide?: boolean }) {
  return (
    <Pressable accessibilityRole="radio" accessibilityState={{ selected: on, disabled: locked }} accessibilityLabel={`${title}${locked ? ', kilitli' : ''}${note ? ', ' + note : ''}`} onPress={onPress}
      style={({ pressed }) => ({ width: wide ? '48.5%' : '31.5%', borderRadius: 14, padding: 8, gap: 6, alignItems: 'center', backgroundColor: on ? C.accentSoft : pressed ? C.hover : C.card, borderWidth: 1.5, borderColor: on ? C.accent : 'transparent', opacity: locked ? 0.55 : 1 })}>
      <View style={{ width: '100%', height: 74, alignItems: 'center', justifyContent: 'center' }}>{children}</View>
      <T numberOfLines={1} style={{ fontSize: 12.5, fontFamily: F.heavy }}>{title}</T>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3, height: 16 }}>
        {locked && <Icon name="lock" size={11} color={C.muted} />}
        {!!note && <T style={{ fontSize: 11, color: on ? C.accent : C.muted, fontFamily: F.heavy }}>{note}</T>}
      </View>
    </Pressable>
  );
}

const NS_FONTS: [string, string][] = [['default', 'Varsayılan'], ['serif', 'Klasik'], ['cinzel', 'Kraliyet'], ['rounded', 'Yuvarlak'], ['script', 'El Yazısı'], ['pixel', 'Piksel'], ['cyber', 'Siber'], ['mono', 'Kod']];
const NS_MODES: [NonNullable<NameStyle['mode']>, string][] = [['none', 'Yok'], ['solid', 'Düz renk'], ['gradient', 'Gradyan']];
const NS_ANIMS: [NonNullable<NameStyle['anim']>, string][] = [['none', 'Yok'], ['flow', 'Akış'], ['shimmer', 'Parıltı'], ['glow', 'Işıltı'], ['rainbow', 'Gökkuşağı']];
const NS_PRESETS: [string, string, string][] = [['#d4ff00', '#00f5d4', 'Asit Neon'], ['#ff6b6b', '#ffd166', 'Gün Batımı'], ['#a855f7', '#22d3ee', 'Siber'], ['#fde047', '#f59e0b', 'Altın'], ['#f472b6', '#c084fc', 'Sakura'], ['#38bdf8', '#818cf8', 'Buzul']];

type Tab = 'cerceve' | 'efekt' | 'afis' | 'stil' | 'yazi';
export default function Gorunum() {
  const me = useKanka(s => s.me)!;
  const u = useKanka(s => s.meUser) as any;
  const [tab, setTab] = useState<Tab>('cerceve');
  const staff = useKanka(s => s.staff);
  const [ns, setNs] = useState<NameStyle | null>(null);
  if (!u) return null;
  const lvl = u.level || 1, pisago = me.toLowerCase() === 'pisago';
  const set = async (p: Record<string, unknown>, ok: boolean, why: string) => {
    if (!ok) return Alert.alert('Kilitli', why);
    const e = await updateProfile(p as any); if (e) Alert.alert('Olmadı', e);
  };
  const nsCur: NameStyle = ns || u.nameStyle || { font: 'default', mode: 'none', c1: '#d4ff00', c2: '#00f5d4', anim: 'none' };
  const nsSet = (p: Partial<NameStyle>) => setNs({ ...nsCur, ...p });
  const tabs: [Tab, string][] = [['cerceve', 'Çerçeve'], ['efekt', 'Profil efekti'], ['afis', 'İsim afişi'], ['yazi', 'Yazı tipi'], ...(pisago ? [['stil', 'İsim stili'] as [Tab, string]] : [])];
  const spark = !!u.sp || staff === 'owner';
  return (
    <Screen title="Market" sub="Profil görünümün · her yerde aynı görünür">
      {/* canlı önizleme: seçili efekt, çerçeve, afiş ve stil birlikte */}
      <View style={{ borderRadius: 18, overflow: 'hidden', backgroundColor: C.card, paddingTop: 26, paddingBottom: 14, alignItems: 'center', gap: 10 }}>
        <ProfilEfekti id={u.effect} h={170} />
        <Avatar name={me} size={84} />
        <View style={{ alignSelf: 'stretch', marginHorizontal: 14, height: 44, borderRadius: 12, justifyContent: 'center', paddingHorizontal: 12, backgroundColor: C.field }}>
          <AfisArka id={u.nameBanner} radius={12} />
          <StilliIsim text={u.displayName || me} ns={tab === 'stil' ? nsCur : u.nameStyle} style={{ fontFamily: F.black, fontSize: 17, color: C.ink }} />
        </View>
        <T style={{ fontSize: 12.5, color: C.muted }}>Seviye {lvl}</T>
      </View>
      <Chips value={tab} onChange={setTab} options={tabs} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {tab === 'cerceve' && CERCEVELER.filter(f => (f.lvl !== -2 || pisago) && (f.lvl !== -3 || !!u.bhCer)).map(f => { // henüz çıkmamış ("yakında") öğeler gösterilmez: mağazalar yarım özelliği kabul etmiyor
          const open = f.id === 'none' || (f.lvl === -2 ? pisago : f.lvl === -3 ? !!u.bhCer : f.lvl === -1 ? !!u.kurucu : lvl >= f.lvl);
          const on = (u.frame || 'none') === f.id;
          const note = on ? 'Kullanılıyor' : f.lvl === -2 ? '' : f.lvl === -1 ? 'Kurucu' : f.lvl > 0 && !open ? `Sv ${f.lvl}` : '';
          return (
            <Card key={f.id} title={f.ad} on={on} locked={!open} note={note} onPress={() => set({ frame: f.id }, open, f.lvl === -1 ? 'Kurucu rozeti olanlara özel.' : `Seviye ${f.lvl} olunca açılır. Şu an seviye ${lvl}.`)}>
              <View style={{ width: 44, height: 44 }}><Avatar name={me} size={44} frame={false} /><CerceveKatmani id={f.id} size={44} /></View>
            </Card>
          );
        })}
        {tab === 'yazi' && [['none', 'Normal'] as [string, string], ...MF_LIST].map(([id, ad]) => {
          // kalıcı mesaj yazı tipi (Spark): bir kez seçilir, bütün mesajlar bu yazı tipiyle görünür
          const on = (u.mf || 'none') === id;
          return (
            <Card key={id} wide title={ad} on={on} locked={id !== 'none' && !spark} note={on ? 'Kullanılıyor' : id !== 'none' && !spark ? 'Spark' : ''} onPress={() => set({ msgFont: id }, id === 'none' || spark, 'Mesaj yazı tipi Kanka Spark abonelerine özel. Seçtiğin yazı tipi bütün mesajlarında görünür.')}>
              <MfOrnek f={id === 'none' ? null : id} text="Selam kanka, bu gece sese gelen var mı?" />
            </Card>
          );
        })}
        {tab === 'efekt' && [...EFEKTLER, ...(pisago ? SAHIP_EFEKTLERI : [])].map(e => {
          const on = (u.effect || 'none') === e.id;
          return (
            <Card key={e.id} title={e.ad} on={on} locked={false} note={on ? 'Kullanılıyor' : e.sahip ? 'Kurucu' : ''} onPress={() => set({ effect: e.id }, true, '')}>
              <View style={{ width: '100%', height: 70, borderRadius: 10, overflow: 'hidden', backgroundColor: '#0d0d10', alignItems: 'center', justifyContent: 'center' }}>
                {e.poster ? <Image source={{ uri: abs(e.poster) || undefined }} style={{ position: 'absolute', inset: 0 }} contentFit="cover" contentPosition="top" />
                  : <><View style={{ position: 'absolute', inset: 0, backgroundColor: e.bg }} /><T style={{ fontSize: 26, color: e.renk }}>{e.ic}</T></>}
              </View>
            </Card>
          );
        })}
        {tab === 'afis' && AFISLER.filter(b => !b.soon || pisago).map(b => {
          const open = !b.soon || pisago, on = (u.nameBanner || 'none') === b.id;
          return (
            <Card key={b.id} wide title={b.ad} on={on} locked={!open} note={on ? 'Kullanılıyor' : ''} onPress={() => set({ nameBanner: b.id }, open, '')}>
              <View style={{ width: '100%', height: 44, borderRadius: 10, backgroundColor: C.field, justifyContent: 'center', paddingHorizontal: 8 }}>
                <AfisArka id={b.id} radius={10} />
                <T numberOfLines={1} style={{ fontSize: 12.5, fontFamily: F.black, color: '#fff' }}>{u.displayName || me}</T>
              </View>
            </Card>
          );
        })}
      </View>
      {tab === 'stil' && pisago && (
        <>
          <Section title="Yazı tipi">
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, padding: 10 }}>
              {NS_FONTS.map(([id, ad]) => (
                <Pressable key={id} accessibilityRole="radio" accessibilityState={{ selected: (nsCur.font || 'default') === id }} onPress={() => nsSet({ font: id })}
                  style={{ paddingHorizontal: 10, height: 36, borderRadius: 10, justifyContent: 'center', backgroundColor: (nsCur.font || 'default') === id ? C.accentSoft : C.field, borderWidth: 1, borderColor: (nsCur.font || 'default') === id ? C.accent : 'transparent' }}>
                  <StilliIsim text={ad} ns={{ font: id }} style={{ fontSize: 14, color: C.ink, fontFamily: F.heavy }} />
                </Pressable>
              ))}
            </View>
          </Section>
          <T style={{ fontFamily: F.heavy, color: C.muted, fontSize: 12.5 }}>Renk</T>
          <Chips value={nsCur.mode || 'none'} onChange={v => nsSet({ mode: v })} options={NS_MODES} />
          {(nsCur.mode || 'none') !== 'none' && (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {NS_PRESETS.map(([a, b, ad]) => {
                const on = nsCur.c1?.toLowerCase() === a && (nsCur.mode === 'solid' || nsCur.c2?.toLowerCase() === b);
                return (
                  <Pressable key={ad} accessibilityRole="radio" accessibilityLabel={ad} accessibilityState={{ selected: on }} onPress={() => nsSet({ c1: a, c2: b })}
                    style={{ paddingHorizontal: 10, height: 34, borderRadius: 17, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: on ? C.accentSoft : C.field, borderWidth: 1, borderColor: on ? C.accent : 'transparent' }}>
                    <View style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: a }} />{nsCur.mode === 'gradient' && <View style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: b, marginLeft: -9 }} />}
                    <T style={{ fontSize: 12.5, fontFamily: F.heavy }}>{ad}</T>
                  </Pressable>
                );
              })}
            </View>
          )}
          <T style={{ fontFamily: F.heavy, color: C.muted, fontSize: 12.5 }}>Animasyon (telefonda duruk görünür, webde hareketli)</T>
          <Chips value={nsCur.anim || 'none'} onChange={v => nsSet({ anim: v })} options={NS_ANIMS} />
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <View style={{ flex: 1 }}><Button title="Kaydet" disabled={!ns} onPress={async () => { await set({ nameStyle: nsCur }, true, ''); setNs(null); }} /></View>
            <View style={{ flex: 1 }}><Button title="Stili kaldır" kind="ghost" onPress={async () => { await set({ nameStyle: null }, true, ''); setNs(null); }} /></View>
          </View>
        </>
      )}
      <T style={{ fontSize: 12, color: C.faint, textAlign: 'center' }}>Hareketli videolu efektler webde oynar; telefonda afişi ve posteri görünür.</T>
    </Screen>
  );
}
