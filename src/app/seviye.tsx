// Seviye paneli (webdeki seviyePanel ile aynı): sıradaki seviyeye kalan XP, bugün (ses XP'si, seri, mesaj XP'si),
// ödül yolu (seviye çerçeveleri + kademeler) ve XP nasıl kazanılır. Başkasının seviyesi için ?ad=<kullanıcı>.
// XP_YOL sunucudaki addXp çağrılarıyla aynı tutulmalı.
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { C, F } from '@/lib/theme';
import { ask, useKanka, useReady } from '@/lib/kanka';
import { Screen, Section } from '@/components/AdminUI';
import { T } from '@/components/ui';
import { Avatar } from '@/components/Avatar';
import { Icon } from '@/components/Icon';
import { CERCEVELER, CerceveKatmani } from '@/components/Kozmetik';
import { KADEME, kademe, taban } from '@/lib/seviye';

type Bilgi = { name: string; xp: number; level: number; rank: number | null; toplam: number | null; seri: number; enIyi: number; ses?: number; sesMax?: number; seriBugun?: boolean; mesajHazir?: boolean };

const sayi = (v: number) => Number(v || 0).toLocaleString('tr-TR');
const XP_YOL: [string, string, string, string][] = [
  ['💬', 'Sohbet et', '3-6 XP', 'Dakikada bir kez. En az 3 harf, aynı mesajı tekrar yazmak sayılmaz; sunucuda en az 3 üye olmalı.'],
  ['🎧', 'Seste kal', '2 XP / dk', 'Odada en az 2 kişi varken. Mikrofon kapalıysa 1 XP; sağırlaştırılmış ya da AFK odasındaysan XP yok. Günde en çok 240.'],
  ['🔥', 'Her gün gel', '7-25 XP', 'Günün ilk mesajında seri bonusu. Seri uzadıkça artar (10 günde en yükseğe çıkar).'],
  ['🎮', 'Arena oyunları', '10-30 XP', 'Oyun bitince herkese 10, kazanana 30.'],
  ['🤝', 'Arkadaşını davet et', '50 XP', 'Davet kodunla katılan her yeni kanka için.'],
];
type Odul = { L: number; ad: string; alt: string; fr?: string; renk?: string };
const ODULLER: Odul[] = [
  ...CERCEVELER.filter(f => f.lvl > 0).map(f => ({ L: f.lvl, ad: `${f.ad} çerçevesi`, alt: 'Profil fotoğrafının çevresinde', fr: f.id })),
  ...KADEME.filter(k => k[0] > 1).map(k => ({ L: k[0], ad: `${k[1]} kademe`, alt: 'Seviye rozetinin rengi değişir', renk: k[2] })),
].sort((a, b) => a.L - b.L);

function Bar({ pct, renk, h = 8 }: { pct: number; renk: string; h?: number }) {
  return <View style={{ height: h, borderRadius: h / 2, backgroundColor: C.field, overflow: 'hidden' }}><View style={{ width: `${Math.max(0, Math.min(100, pct))}%`, height: '100%', backgroundColor: renk, borderRadius: h / 2 }} /></View>;
}

export default function Seviye() {
  const p = useLocalSearchParams<{ ad?: string }>();
  const ready = useReady(), me = useKanka(s => s.me);
  const ad = p.ad || me || '', mine = ad === me;
  const u = useKanka(s => s.users[ad]);
  const [d, setD] = useState<Bilgi | null>(null);
  useEffect(() => { if (ready && ad) ask<Bilgi | null>('seviyeBilgi', ad).then(setD).catch(() => {}); }, [ready, ad]);
  const L = d?.level ?? u?.level ?? 1, xp = d?.xp ?? u?.xp ?? 0, k = kademe(L);
  const lo = taban(L), hi = taban(L + 1), pct = Math.round(((xp - lo) / (hi - lo)) * 100), kalan = Math.max(0, hi - xp);
  const acik = ODULLER.filter(o => L >= o.L), kapali = ODULLER.filter(o => L < o.L), sonraki = kapali[0];
  return (
    <Screen title={mine ? 'Seviyen' : `${u?.displayName || ad} · seviye`} sub={`${k[1]} kademe`}>
      <View accessible accessibilityLabel={`Seviye ${L}, ${k[1]} kademe, ${L + 1}. seviyeye ${kalan} XP`} style={{ borderRadius: 18, backgroundColor: C.card, padding: 16, gap: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <View style={{ width: 66, height: 66, borderRadius: 18, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: k[2] + '66', backgroundColor: k[2] + '22' }}>
            <T style={{ fontSize: 9.5, fontFamily: F.black, letterSpacing: 1.2, color: k[2] }}>SEVİYE</T>
            <T style={{ fontSize: 27, fontFamily: F.black, color: k[2], lineHeight: 30 }}>{L}</T>
          </View>
          <View style={{ flex: 1, gap: 3 }}>
            <T style={{ fontFamily: F.black, fontSize: 18 }}>{mine ? 'Seviyen' : u?.displayName || ad}</T>
            <T style={{ color: C.muted, fontSize: 13 }}>{k[1]} kademe{d?.rank ? ` · Kanka'da ${d.rank}.${d.toplam ? ` / ${d.toplam}` : ''}` : ''}{d?.seri ? ` · 🔥 ${d.seri} gün seri` : ''}</T>
          </View>
        </View>
        <Bar pct={pct} renk={k[2]} h={12} />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <T style={{ fontSize: 12.5, color: C.muted }}>{sayi(xp)} XP</T>
          <T style={{ fontSize: 12.5, color: C.muted }}>{`Sv ${L + 1}'e `}<T style={{ fontSize: 12.5, fontFamily: F.black, color: C.ink }}>{sayi(kalan)} XP</T></T>
        </View>
        {mine && kalan > 0 && <T style={{ fontSize: 12, color: C.muted }}>Yaklaşık {Math.ceil(kalan / 4.5)} dk sohbet ya da {Math.ceil(kalan / 2)} dk seste</T>}
      </View>

      {mine && (d ? (
        <Section title="Bugün">
          <View style={{ padding: 12, gap: 8 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Icon name="headphones" size={16} color={C.muted} /><T style={{ flex: 1, fontFamily: F.heavy }}>{"Ses XP'si"}</T><T style={{ color: C.muted }}>{d.ses ?? 0} / {d.sesMax ?? 240}</T></View>
            <Bar pct={((d.ses ?? 0) / (d.sesMax || 240)) * 100} renk={C.accent} h={6} />
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, borderTopWidth: 1, borderTopColor: C.line }}>
            <T style={{ fontSize: 15 }}>🔥</T><T style={{ flex: 1, fontFamily: F.heavy }}>Seri bonusu</T><T style={{ color: d.seriBugun ? C.online : C.muted, fontFamily: F.heavy }}>{d.seriBugun ? `alındı · ${d.seri} gün` : 'bir mesaj at, al'}</T>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, borderTopWidth: 1, borderTopColor: C.line }}>
            <Icon name="chat" size={16} color={d.mesajHazir ? C.online : C.muted} /><T style={{ flex: 1, fontFamily: F.heavy }}>{"Mesaj XP'si"}</T><T style={{ color: d.mesajHazir ? C.online : C.muted, fontFamily: F.heavy }}>{d.mesajHazir ? 'hazır' : '1 dk içinde hazır'}</T>
          </View>
        </Section>
      ) : <ActivityIndicator color={C.accent} />)}

      <Section title={`Ödül yolu${sonraki ? ` · sıradaki Sv ${sonraki.L}` : ''}`}>
        {!!acik.length && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12 }}>
            <View style={{ width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: C.online + '22' }}><Icon name="check" size={17} color={C.online} /></View>
            <View style={{ flex: 1 }}><T style={{ fontFamily: F.heavy }}>{acik.length} ödül açıldı</T><T style={{ fontSize: 12, color: C.muted }}>{acik.map(o => o.ad).join(' · ')}</T></View>
            {mine && acik.some(o => o.fr) && <Pressable accessibilityRole="button" onPress={() => router.push('/gorunum' as any)} hitSlop={8} style={{ paddingHorizontal: 10, height: 32, borderRadius: 9, backgroundColor: C.field, justifyContent: 'center' }}><T style={{ fontSize: 12.5, fontFamily: F.heavy }}>Çerçeve seç</T></Pressable>}
          </View>
        )}
        {kapali.map((o, i) => (
          <View key={o.ad} accessible accessibilityLabel={`Seviye ${o.L}: ${o.ad}, ${sayi(taban(o.L) - xp)} XP kaldı`}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderTopWidth: acik.length || i ? 1 : 0, borderTopColor: C.line, backgroundColor: o === sonraki ? k[2] + '14' : 'transparent', opacity: o === sonraki ? 1 : 0.75 }}>
            <View style={{ minWidth: 46, height: 24, paddingHorizontal: 6, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: (o.renk || C.muted) + '26' }}><T style={{ fontSize: 11.5, fontFamily: F.black, color: o.renk || C.ink }}>Sv {o.L}</T></View>
            {o.fr ? <View style={{ width: 34, height: 34 }}><Avatar name={ad} size={34} frame={false} /><CerceveKatmani id={o.fr} size={34} /></View>
              : <View style={{ width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: C.field }}><Icon name="star" size={16} color={o.renk || C.muted} /></View>}
            <View style={{ flex: 1 }}><T style={{ fontFamily: F.heavy }}>{o.ad}</T><T style={{ fontSize: 12, color: C.muted }}>{sayi(taban(o.L) - xp)} XP kaldı · {o.alt}</T></View>
          </View>
        ))}
        {!kapali.length && <T style={{ padding: 12, color: C.muted }}>Bütün ödülleri açtın. Efsanesin kanka.</T>}
      </Section>

      {mine && (
        <Section title="XP nasıl kazanılır" hint="Spam ve tek başına beklemek XP getirmez.">
          {XP_YOL.map(([e, baslik, x, alt], i) => (
            <View key={baslik} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderTopWidth: i ? 1 : 0, borderTopColor: C.line }}>
              <T style={{ fontSize: 20, width: 30, textAlign: 'center' }}>{e}</T>
              <View style={{ flex: 1 }}><T style={{ fontFamily: F.heavy }}>{baslik}</T><T style={{ fontSize: 12, color: C.muted }}>{alt}</T></View>
              <T style={{ fontFamily: F.black, fontSize: 12.5, color: k[2] }}>{x}</T>
            </View>
          ))}
        </Section>
      )}
    </Screen>
  );
}
