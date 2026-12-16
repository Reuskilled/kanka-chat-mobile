// Takım Bul: oyun ilanları (herkese açık + üyesi olduğun sunucuların ilanları), takımların, ekiplerin, alarmlar.
// ?odak=<ilan> (bildirimden / bağlantıdan), ?srv=<sunucu> (sunucunun Takım Bul şeridinden)
import { useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, Share, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { displayName, useKanka } from '@/lib/kanka';
import {
  alarmKaydet, ekipAyar, EK_EMOJI, oyunRenk, takimAc, takimAyril, takimBirak, takimHazirBaslat, takimHazirim, takimKapat, takimKatil, takimOy, takimUzat, takimYukle,
  tkKalan, TK_KISI, TK_MOD, TK_OYUNLAR, TK_RANK, tkLink, useTakim, type Alarm, type Takim, type TakimMod,
} from '@/lib/takim';
import { C, F } from '@/lib/theme';
import { Screen, Section, Sheet } from '@/components/AdminUI';
import { Button, T } from '@/components/ui';
import { Icon } from '@/components/Icon';
import { Avatar } from '@/components/Avatar';
import type { Dm } from '@/lib/types';

const Kapak = ({ oyun, w = 64, h = 44, emoji }: { oyun: string; w?: number; h?: number; emoji?: string }) => (
  <View style={{ width: w, height: h, borderRadius: 10, backgroundColor: emoji ? C.accentSoft : oyunRenk(oyun), alignItems: 'center', justifyContent: 'center' }}>
    <T style={{ fontFamily: F.black, fontSize: emoji ? 24 : 20, color: '#fff' }}>{emoji || oyun.slice(0, 1)}</T>
  </View>
);
const Chip = ({ t, renk, bg }: { t: string; renk?: string; bg?: string }) => (
  <View style={{ paddingHorizontal: 8, paddingVertical: 2, borderRadius: 99, backgroundColor: bg || 'rgba(255,255,255,0.08)' }}><T style={{ fontSize: 11.5, fontFamily: F.heavy, color: renk || C.ink }}>{t}</T></View>
);
const MOD_RENK: Record<string, [string, string]> = { rekabetci: ['#ff8aa0', 'rgba(255,92,122,0.16)'], turnuva: ['#ffc677', 'rgba(255,179,71,0.16)'], eglence: ['#5eeedf', 'rgba(46,230,214,0.14)'], normal: [C.ink, 'rgba(255,255,255,0.08)'] };
const Kucuk = ({ label, onPress, children, vurgu }: { label: string; onPress: () => void; children: React.ReactNode; vurgu?: boolean }) => (
  <Pressable accessibilityRole="button" accessibilityLabel={label} hitSlop={4} onPress={onPress}
    style={({ pressed }) => ({ minWidth: 40, height: 40, paddingHorizontal: 10, borderRadius: 12, backgroundColor: pressed ? C.hover : vurgu ? C.accentSoft : C.field, alignItems: 'center', justifyContent: 'center' })}>{children}</Pressable>
);

function TakimKart({ t, me, odak, onOy }: { t: Takim; me: string; odak?: boolean; onOy: () => void }) {
  const sahip = t.by === me, hz = t.hazir, hzBen = !!hz?.ok.includes(me), dolu = t.uyeler.length >= t.kisi;
  const [mr, mb] = MOD_RENK[t.mod] || MOD_RENK.normal;
  const oyKalan = !!t.oyAc && t.uyeler.some(n => n !== me && !(t.oyVerdim || []).includes(n));
  const durum = hz ? `⏳ hazır kontrolü · ${hz.ok.length}/${t.uyeler.length}` : t.acik ? tkKalan(t) + ' kaldı' : dolu ? 'takım tamam' : 'kapandı';
  const katil = async () => { const g = await takimKatil(t.id); if (g) router.push({ pathname: '/kanal/[id]', params: { id: g } }); };
  return (
    <View style={{ padding: 12, borderRadius: 16, backgroundColor: C.card, borderWidth: odak ? 2 : 1, borderColor: odak ? C.accent : t.ben ? 'rgba(212,255,0,0.4)' : C.line, opacity: t.acik || hz || t.ben ? 1 : 0.6, gap: 10 }}>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Kapak oyun={t.oyun} />
        <View style={{ flex: 1, minWidth: 0, gap: 5 }}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 5 }}>
            <T style={{ fontFamily: F.black, fontSize: 15 }}>{t.oyun}</T>
            <Chip t={TK_MOD[t.mod] || t.mod} renk={mr} bg={mb} />
            {!!t.rank && <Chip t={t.rank} />}
            {t.mik && <Chip t="🎙" />}
            {!!t.srv && <Chip t={'▦ ' + (t.srvAd || 'Sunucu')} renk="#8cc8ff" bg="rgba(74,168,255,0.15)" />}
            {!!t.ekip && <Chip t={`${t.ekip.emoji} ${t.ekip.ad || 'Ekip'}`} renk={C.accent} bg={C.accentSoft} />}
            {t.ben && !!t.skor && t.skor.w + t.skor.l + t.skor.d > 0 && <Chip t={`🏆 ${t.skor.w}G ${t.skor.l}M`} />}
          </View>
          {!!t.not && <T numberOfLines={1} style={{ fontSize: 13, color: C.ink2 }}>{t.not}</T>}
          <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
            <View style={{ flexDirection: 'row' }}>{t.uyeler.slice(0, 6).map((n, i) => <View key={n} style={{ marginLeft: i ? -6 : 0, borderRadius: 13, borderWidth: 2, borderColor: hz?.ok.includes(n) ? C.online : C.card }}><Avatar name={n} size={22} frame={false} /></View>)}</View>
            <T style={{ fontFamily: F.black, fontSize: 12 }}>{t.uyeler.length}/{t.kisi}</T>
            <T numberOfLines={1} style={{ flexShrink: 1, fontSize: 12, color: hz ? '#ffc677' : C.muted, fontFamily: hz ? F.heavy : F.regular }}>{displayName(t.by)}{t.oy?.[t.by] ? ` · 👍 ${t.oy[t.by]}` : ''} · {durum}{t.ses ? ` · 🔊 ${t.ses} seste` : ''}</T>
          </View>
          {!!t.son?.length && (
            <View accessibilityLabel={`Son ${t.son.length} maç`} style={{ flexDirection: 'row', gap: 3, alignItems: 'center' }}>
              <T style={{ fontSize: 11, color: C.faint, marginRight: 2 }}>Son maçlar</T>
              {t.son.map((r, i) => <View key={i} style={{ width: 16, height: 16, borderRadius: 4, alignItems: 'center', justifyContent: 'center', backgroundColor: r === 'w' ? C.online : r === 'l' ? '#ff5c7a' : '#9aa0aa' }}><T style={{ fontSize: 9.5, fontFamily: F.black, color: r === 'l' ? '#fff' : C.onAccent }}>{r === 'w' ? 'G' : r === 'l' ? 'M' : 'B'}</T></View>)}
            </View>
          )}
        </View>
      </View>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        <View style={{ flex: 1 }}>
          {t.ben ? (hz && !hzBen ? <Button title="Hazırım" onPress={() => takimHazirim(t.id)} />
            : <Button title={t.grup ? 'Takım sohbeti' : 'Katılan bekleniyor'} disabled={!t.grup} onPress={() => t.grup && router.push({ pathname: '/kanal/[id]', params: { id: t.grup } })} />)
            : t.acik ? <Button title="Katıl" onPress={katil} /> : <Button title={dolu ? 'Doldu' : 'Süresi bitti'} kind="ghost" disabled />}
        </View>
        {t.ben && !!t.grup && t.uyeler.length >= 2 && !hz && <Kucuk label="Hazır kontrolü başlat" onPress={() => takimHazirBaslat(t.id)}><Icon name="clock" size={18} /></Kucuk>}
        {oyKalan && <Kucuk label="Takım arkadaşlarına oy ver" onPress={onOy} vurgu><T style={{ fontSize: 17 }}>👍</T></Kucuk>}
        {t.acik && !t.srv && <Kucuk label="İlan bağlantısını paylaş" onPress={() => Share.share({ message: `${t.oyun} için takım arıyorum 🎯 ${tkLink(t.id)}` }).catch(() => {})}><Icon name="share" size={17} /></Kucuk>}
        {sahip && t.acik && <Kucuk label="30 dakika uzat" onPress={() => takimUzat(t.id)}><T style={{ fontFamily: F.black, fontSize: 13 }}>+30</T></Kucuk>}
        {sahip && t.acik && <Kucuk label="İlanı kapat" onPress={() => takimKapat(t.id)}><Icon name="close" size={17} /></Kucuk>}
        {t.ben && !sahip && <Kucuk label="Takımdan çık" onPress={() => takimAyril(t.id)}><Icon name="logout" size={17} /></Kucuk>}
      </View>
    </View>
  );
}

function EkipKart({ d, onAyar, onIlan }: { d: Dm & { ekip?: { emoji: string; oyun?: string | null; skor?: { w: number; l: number; d: number } | null } }; onAyar: () => void; onIlan: () => void }) {
  const pres = useKanka(s => s.presence), me = useKanka(s => s.me);
  const e = d.ekip!, on = (d.members || []).filter(n => n === me || (pres[n] && pres[n] !== 'offline')).length;
  return (
    <View style={{ padding: 12, borderRadius: 16, backgroundColor: C.card, borderWidth: 1, borderColor: 'rgba(212,255,0,0.3)', gap: 10 }}>
      <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
        <Kapak oyun="" emoji={e.emoji || '🎯'} />
        <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 5 }}>
            <T numberOfLines={1} style={{ fontFamily: F.black, fontSize: 15 }}>{d.name || 'Ekip'}</T>
            {!!e.oyun && <Chip t={e.oyun} />}
            {!!e.skor && e.skor.w + e.skor.l + e.skor.d > 0 && <Chip t={`🏆 ${e.skor.w}G ${e.skor.l}M`} />}
          </View>
          <T style={{ fontSize: 12, color: C.muted }}>{(d.members || []).length} kişi · {on} çevrimiçi</T>
        </View>
      </View>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        <View style={{ flex: 1 }}><Button title="Eksik ara" onPress={onIlan} /></View>
        <Kucuk label="Ekip sohbeti" onPress={() => router.push({ pathname: '/kanal/[id]', params: { id: d.id } })}><Icon name="chat" size={18} /></Kucuk>
        <Kucuk label="Ekibin adı ve logosu" onPress={onAyar}><Icon name="pen" size={17} /></Kucuk>
      </View>
    </View>
  );
}

function Secim<V extends string>({ deger, secenek, onSec }: { deger: V; secenek: [V, string][]; onSec: (v: V) => void }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
      {secenek.map(([v, ad]) => (
        <Pressable key={v} accessibilityRole="button" accessibilityState={{ selected: deger === v }} onPress={() => onSec(v)}
          style={{ paddingHorizontal: 12, paddingVertical: 8, borderRadius: 99, borderWidth: 1, borderColor: deger === v ? '#ff5c7a' : C.lineStrong, backgroundColor: deger === v ? '#ff5c7a' : 'transparent' }}>
          <T style={{ fontFamily: F.heavy, fontSize: 13, color: deger === v ? '#fff' : C.ink }}>{ad}</T>
        </Pressable>
      ))}
    </View>
  );
}
const Etiket = ({ t }: { t: string }) => <T style={{ fontSize: 12.5, fontFamily: F.heavy, color: C.muted, marginTop: 10, marginBottom: 6 }}>{t}</T>;
const Girdi = (p: React.ComponentProps<typeof TextInput>) => <TextInput placeholderTextColor={C.faint} {...p} style={[{ backgroundColor: C.field, color: C.ink, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 11, fontFamily: F.bold, fontSize: 15, borderWidth: 1, borderColor: C.lineStrong }, p.style]} />;

function IlanSheet({ acik, onClose, srv, ekip }: { acik: boolean; onClose: () => void; srv?: { id: string; name: string } | null; ekip?: (Dm & { ekip?: { emoji: string; oyun?: string | null } }) | null }) {
  const oyunum = useKanka(s => (s.me ? (s.users[s.me] as any)?.activities?.game?.name : '') || '');
  const pres = useKanka(s => s.presence), me = useKanka(s => s.me);
  const ekOn = ekip ? (ekip.members || []).filter(n => n === me || (pres[n] && pres[n] !== 'offline')).length : 1;
  const [oyun, setOyun] = useState(''), [mod, setMod] = useState<TakimMod>('rekabetci'), [rank, setRank] = useState(''), [kisi, setKisi] = useState(5), [mik, setMik] = useState(true), [not, setNot] = useState(''), [busy, setBusy] = useState(false);
  const [acik0, setAcik0] = useState(acik);
  if (acik !== acik0) { setAcik0(acik); if (acik) { const o = ekip?.ekip?.oyun || oyunum || ''; setOyun(o); setRank(''); setKisi(Math.max(TK_KISI[o] || 4, ekOn + 1)); setNot(''); setMod('rekabetci'); setMik(true); } }
  const oyunSec = (o: string) => { setOyun(o); setRank(''); if (TK_KISI[o]) setKisi(Math.max(TK_KISI[o], ekOn + 1)); };
  const ranks = TK_RANK[oyun];
  const gonder = async () => {
    if (!oyun.trim()) return; setBusy(true);
    const r = await takimAc({ oyun: oyun.trim(), mod, rank, kisi, mik, not, srv: srv?.id, ekip: ekip?.id }); setBusy(false);
    if (r.error) return Alert.alert(r.error);
    onClose(); if (r.takim && !srv) Share.share({ message: `${r.takim.oyun} için takım arıyorum 🎯 ${tkLink(r.takim.id)}` }).catch(() => {});
  };
  return (
    <Sheet open={acik} onClose={onClose} title={ekip ? 'Ekibe eksik ara' : 'Takım ilanı ver'} buyur>
      <T style={{ fontSize: 13, color: C.muted, lineHeight: 18 }}>{ekip ? `${ekOn > 1 ? `Sen ve çevrimiçi ${ekOn - 1} ekip arkadaşın takımda başlıyorsunuz` : 'Takımda sen başlıyorsun'}; katılanlar ekip sohbetine girer.` : srv ? `İlanı sadece ${srv.name} üyeleri görür. 30 dakika açık kalır.` : 'İlan 30 dakika açık kalır. Takım dolunca herkese "Hazır mısın?" sorulur.'}</T>
      <Etiket t="Oyun" />
      <Girdi value={oyun} onChangeText={setOyun} placeholder="Hangi oyun?" maxLength={40} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, paddingTop: 8 }}>
        {TK_OYUNLAR.map(o => <Pressable key={o} onPress={() => oyunSec(o)} style={{ paddingHorizontal: 10, paddingVertical: 6, borderRadius: 99, backgroundColor: oyun === o ? C.accent : C.field }}><T style={{ fontSize: 12.5, fontFamily: F.heavy, color: oyun === o ? C.onAccent : C.ink }}>{o}</T></Pressable>)}
      </ScrollView>
      <Etiket t="Mod" />
      <Secim deger={mod} secenek={Object.entries(TK_MOD) as [TakimMod, string][]} onSec={setMod} />
      <Etiket t="Rank" />
      {ranks ? <Secim deger={rank} secenek={[['', 'Farketmez'], ...ranks.map(r => [r, r] as [string, string])]} onSec={setRank} /> : <Girdi value={rank} onChangeText={setRank} placeholder="Farketmez (ör. seviye 40+)" maxLength={24} />}
      <Etiket t="Takım kaç kişi (sen dahil)" />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <Kucuk label="Azalt" onPress={() => setKisi(k => Math.max(2, k - 1))}><T style={{ fontSize: 20 }}>−</T></Kucuk>
        <T style={{ fontFamily: F.black, fontSize: 20, minWidth: 24, textAlign: 'center' }}>{kisi}</T>
        <Kucuk label="Artır" onPress={() => setKisi(k => Math.min(10, k + 1))}><T style={{ fontSize: 20 }}>+</T></Kucuk>
        <View style={{ flex: 1 }} />
        <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: mik }} onPress={() => setMik(!mik)} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <View style={{ width: 22, height: 22, borderRadius: 6, borderWidth: 2, borderColor: mik ? C.accent : C.lineStrong, backgroundColor: mik ? C.accent : 'transparent', alignItems: 'center', justifyContent: 'center' }}>{mik && <Icon name="check" size={14} color={C.onAccent} stroke={3} />}</View>
          <T style={{ fontFamily: F.bold, fontSize: 14 }}>Mikrofon şart</T>
        </Pressable>
      </View>
      <Etiket t="Not (isteğe bağlı)" />
      <Girdi value={not} onChangeText={setNot} placeholder="ör. sakin oyuncu arıyorum, Türkçe" maxLength={80} />
      <View style={{ height: 14 }} />
      <Button title="İlanı yayınla" busy={busy} disabled={!oyun.trim()} onPress={gonder} />
    </Sheet>
  );
}

function AlarmSheet({ acik, onClose, ilk }: { acik: boolean; onClose: () => void; ilk?: string }) {
  const kayitli = useTakim(s => s.alarm);
  const [list, setList] = useState<Alarm[]>([]), [yeni, setYeni] = useState(''), [busy, setBusy] = useState(false);
  const [acik0, setAcik0] = useState(acik);
  if (acik !== acik0) { setAcik0(acik); if (acik) { const l = kayitli.map(a => ({ ...a, rank: [...a.rank] })); if (ilk && !l.some(a => a.oyun.toLowerCase() === ilk.toLowerCase()) && l.length < 5) l.push({ oyun: ilk, mod: '', rank: [] }); setList(l); setYeni(''); } }
  const ekle = (o: string) => { o = o.trim(); if (!o || list.length >= 5 || list.some(a => a.oyun.toLowerCase() === o.toLowerCase())) return; const g = TK_OYUNLAR.find(x => x.toLowerCase() === o.toLowerCase()); setList([...list, { oyun: g || o, mod: '', rank: [] }]); setYeni(''); };
  const kaydet = async () => { setBusy(true); const r = await alarmKaydet(yeni.trim() ? [...list, { oyun: yeni.trim(), mod: '', rank: [] }] : list); setBusy(false); if (r.error) return Alert.alert(r.error); onClose(); };
  return (
    <Sheet open={acik} onClose={onClose} title="Takım alarmı" buyur>
      <T style={{ fontSize: 13, color: C.muted, lineHeight: 18 }}>Seçtiğin oyunda uygun ilan açılınca bildirim gelir. En fazla 5 oyun; aynı oyun için 10 dakikada bir.</T>
      <View style={{ gap: 10, marginTop: 12 }}>
        {list.map((a, i) => { const ranks = TK_RANK[a.oyun]; const guncel = (p: Partial<Alarm>) => setList(list.map((x, j) => (j === i ? { ...x, ...p } : x)));
          return (
            <View key={a.oyun} style={{ padding: 10, borderRadius: 14, backgroundColor: C.field, gap: 8 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Kapak oyun={a.oyun} w={40} h={28} />
                <T style={{ flex: 1, fontFamily: F.black, fontSize: 14.5 }}>{a.oyun}</T>
                <Kucuk label="Alarmı sil" onPress={() => setList(list.filter((_, j) => j !== i))}><Icon name="close" size={16} /></Kucuk>
              </View>
              <Secim deger={a.mod} secenek={[['', 'Her mod'], ...(Object.entries(TK_MOD) as [TakimMod, string][])]} onSec={v => guncel({ mod: v })} />
              {!!ranks && (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 5 }}>
                  {ranks.map(r => { const on = a.rank.includes(r); return <Pressable key={r} onPress={() => guncel({ rank: on ? a.rank.filter(x => x !== r) : [...a.rank, r] })} style={{ paddingHorizontal: 9, paddingVertical: 5, borderRadius: 99, borderWidth: 1, borderColor: on ? C.accent : C.lineStrong, backgroundColor: on ? C.accentSoft : 'transparent' }}><T style={{ fontSize: 12, fontFamily: F.heavy, color: on ? C.accent : C.ink }}>{r}</T></Pressable>; })}
                </View>
              )}
              {!!ranks && <T style={{ fontSize: 11.5, color: C.faint }}>{a.rank.length ? 'Seçtiğin rank\'lerin ilanları (rank yazmayanlar da gelir)' : 'Rank seçmezsen bütün ilanlar gelir'}</T>}
            </View>
          ); })}
        {!list.length && <T style={{ color: C.muted, fontSize: 13 }}>Henüz alarm yok. Aşağıdan oyun ekle.</T>}
      </View>
      {list.length < 5 && (
        <>
          <Etiket t="Oyun ekle" />
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Girdi style={{ flex: 1 }} value={yeni} onChangeText={setYeni} placeholder="ör. Valorant" maxLength={40} onSubmitEditing={() => ekle(yeni)} />
            <Kucuk label="Ekle" onPress={() => ekle(yeni)}><Icon name="plus" size={18} /></Kucuk>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, paddingTop: 8 }}>
            {TK_OYUNLAR.filter(o => !list.some(a => a.oyun === o)).map(o => <Pressable key={o} onPress={() => ekle(o)} style={{ paddingHorizontal: 10, paddingVertical: 6, borderRadius: 99, backgroundColor: C.field }}><T style={{ fontSize: 12.5, fontFamily: F.heavy }}>+ {o}</T></Pressable>)}
          </ScrollView>
        </>
      )}
      <View style={{ height: 14 }} />
      <Button title="Kaydet" busy={busy} onPress={kaydet} />
    </Sheet>
  );
}

function OySheet({ t, onClose }: { t: Takim | null; onClose: () => void }) {
  const me = useKanka(s => s.me) || '';
  const [sec, setSec] = useState<string[]>([]), [busy, setBusy] = useState(false);
  const [id0, setId0] = useState<string | null>(null);
  if ((t?.id || null) !== id0) { setId0(t?.id || null); setSec([]); }
  if (!t) return <Sheet open={false} onClose={onClose}><View /></Sheet>;
  const ver = t.oyVerdim || [], dig = t.uyeler.filter(n => n !== me);
  const gonder = async () => { setBusy(true); const r = await takimOy(t.id, sec).catch(() => ({ error: 'Bağlantı yok' })); setBusy(false); if ((r as any).error) return Alert.alert((r as any).error); onClose(); };
  return (
    <Sheet open={!!t} onClose={onClose} title="İyi takım arkadaşı">
      <T style={{ fontSize: 13, color: C.muted, lineHeight: 18, marginBottom: 10 }}>{t.oyun} takımında kimlerle iyi oynadın? Sadece olumlu oy var; sayı profillerinde ve ilan kartlarında görünür.</T>
      <View style={{ gap: 8 }}>
        {dig.map(n => { const verdi = ver.includes(n), on = verdi || sec.includes(n);
          return (
            <Pressable key={n} disabled={verdi} accessibilityRole="checkbox" accessibilityState={{ checked: on, disabled: verdi }} onPress={() => setSec(sec.includes(n) ? sec.filter(x => x !== n) : [...sec, n])}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, borderRadius: 14, borderWidth: 1, borderColor: on ? C.online : C.lineStrong, backgroundColor: on ? 'rgba(61,220,132,0.1)' : C.field, opacity: verdi ? 0.6 : 1 }}>
              <Avatar name={n} size={34} />
              <T style={{ flex: 1, fontFamily: F.heavy, fontSize: 15 }}>{displayName(n)}</T>
              <T style={{ fontFamily: F.black }}>{verdi ? 'Oy verdin' : on ? '👍 ✓' : '👍'}</T>
            </Pressable>
          ); })}
      </View>
      <View style={{ height: 14 }} />
      <Button title="Oy ver" busy={busy} disabled={!sec.length} onPress={gonder} />
    </Sheet>
  );
}

function EkipSheet({ d, onClose }: { d: (Dm & { ekip?: { emoji: string } }) | null; onClose: () => void }) {
  const [ad, setAd] = useState(''), [em, setEm] = useState('🎯'), [busy, setBusy] = useState(false);
  const [id0, setId0] = useState<string | null>(null);
  if ((d?.id || null) !== id0) { setId0(d?.id || null); if (d) { setAd(d.name || ''); setEm(d.ekip?.emoji || '🎯'); } }
  const kaydet = async () => { if (!d) return; setBusy(true); const r = await ekipAyar(d.id, em, ad).catch(() => ({ error: 'Bağlantı yok' })); setBusy(false); if ((r as any)?.error) return Alert.alert((r as any).error); onClose(); };
  return (
    <Sheet open={!!d} onClose={onClose} title={`${em} Ekip`}>
      <Etiket t="Ekip adı" />
      <Girdi value={ad} onChangeText={setAd} placeholder="ör. Gece Kurtları" maxLength={40} />
      <Etiket t="Logo" />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        {EK_EMOJI.map(e => <Pressable key={e} accessibilityRole="button" accessibilityState={{ selected: e === em }} onPress={() => setEm(e)} style={{ width: 46, height: 46, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: C.field, borderWidth: 2, borderColor: e === em ? C.accent : 'transparent' }}><T style={{ fontSize: 22 }}>{e}</T></Pressable>)}
      </View>
      <View style={{ height: 14 }} />
      <Button title="Kaydet" busy={busy} onPress={kaydet} />
    </Sheet>
  );
}

export default function TakimBul() {
  const p = useLocalSearchParams<{ odak?: string; srv?: string }>();
  const me = useKanka(s => s.me) || '';
  const servers = useKanka(s => s.servers), dms = useKanka(s => s.dms);
  const list = useTakim(s => s.list), alarm = useTakim(s => s.alarm), yuklendi = useTakim(s => s.yuklendi);
  const [srvId, setSrvId] = useState<string | null>(typeof p.srv === 'string' ? p.srv : null);
  const [suz, setSuz] = useState(''), [ilan, setIlan] = useState<{ ekip?: Dm } | null>(null), [alarmAc, setAlarmAc] = useState<string | null>(null);
  const [oyT, setOyT] = useState<string | null>(null), [ekD, setEkD] = useState<string | null>(null);
  useEffect(() => { takimYukle(true); return () => takimBirak(); }, []);
  const sv = srvId ? servers.find(s => s.id === srvId) : null;
  const ekipler = useMemo(() => (srvId ? [] : dms.filter(d => d.ekip)), [dms, srvId]);
  const { benim, benimler, acikTum, oyunlar } = useMemo(() => {
    const gor = (t: Takim) => (srvId ? t.srv === srvId : true);
    const acikTum = list.filter(t => t.acik && gor(t) && t.by !== me), oy: Record<string, number> = {};
    for (const t of acikTum) oy[t.oyun] = (oy[t.oyun] || 0) + 1;
    return { benim: list.find(t => t.by === me && t.acik), benimler: list.filter(t => t.ben && !(t.by === me && t.acik) && gor(t)), acikTum, oyunlar: Object.entries(oy).sort((a, b) => b[1] - a[1]) };
  }, [list, me, srvId]);
  const acik = suz ? acikTum.filter(t => t.oyun === suz) : acikTum;
  const alarmVar = !!suz && alarm.some(a => a.oyun.toLowerCase() === suz.toLowerCase());
  const oyTakim = oyT ? list.find(t => t.id === oyT) || null : null, ekDm = ekD ? (dms.find(d => d.id === ekD) as any) || null : null;
  const kart = (t: Takim) => <TakimKart key={t.id} t={t} me={me} odak={p.odak === t.id} onOy={() => setOyT(t.id)} />;
  return (
    <Screen title={sv ? `${sv.name} · Takım Bul` : 'Takım Bul'} sub={sv ? 'Sadece sunucunun üyeleri görür' : 'Oyun arkadaşı bul, tek dokunuşla sesli takım'}>
      <View style={{ padding: 14, borderRadius: 18, backgroundColor: C.card, borderWidth: 1, borderColor: C.line, gap: 10 }}>
        <T style={{ fontSize: 13, color: C.ink2, lineHeight: 18 }}>İlan 30 dakika açık kalır. Takım dolunca herkese {'"Hazır mısın?"'} sorulur; herkes hazırsa takımın araması kendiliğinden başlar.</T>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <View style={{ flex: 1 }}><Button title={benim ? 'Açık ilanın var' : '+ İlan ver'} disabled={!!benim} onPress={() => setIlan({})} /></View>
          <Kucuk label={`Alarmlar${alarm.length ? ', ' + alarm.length : ''}`} onPress={() => setAlarmAc('')} vurgu={!!alarm.length}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Icon name="bell" size={17} />{!!alarm.length && <T style={{ fontFamily: F.black, fontSize: 13 }}>{alarm.length}</T>}</View></Kucuk>
        </View>
        {!!sv && <Pressable onPress={() => setSrvId(null)}><T style={{ color: C.accent, fontFamily: F.heavy, fontSize: 13 }}>← Herkese açık ilanlar</T></Pressable>}
      </View>
      {!!benim && <Section title="İlanın"><View style={{ padding: 8 }}>{kart(benim)}</View></Section>}
      {!!benimler.length && <Section title="Takımların"><View style={{ padding: 8, gap: 8 }}>{benimler.map(kart)}</View></Section>}
      {!!ekipler.length && <Section title={`Ekiplerin · ${ekipler.length}`}><View style={{ padding: 8, gap: 8 }}>{ekipler.map(d => <EkipKart key={d.id} d={d as any} onAyar={() => setEkD(d.id)} onIlan={() => setIlan({ ekip: d })} />)}</View></Section>}
      <Section title={`Açık ilanlar · ${acik.length}`}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, padding: 8 }}>
          {[['', acikTum.length] as [string, number], ...oyunlar].map(([o, n]) => (
            <Pressable key={o || '_'} accessibilityRole="button" accessibilityState={{ selected: suz === o }} onPress={() => setSuz(o)} style={{ paddingHorizontal: 12, paddingVertical: 7, borderRadius: 99, backgroundColor: suz === o ? C.ink : C.field }}>
              <T style={{ fontFamily: F.heavy, fontSize: 13, color: suz === o ? C.bg : C.ink }}>{o || 'Hepsi'} <T style={{ opacity: 0.6, fontSize: 12, color: suz === o ? C.bg : C.ink }}>{n}</T></T>
            </Pressable>
          ))}
        </ScrollView>
        {!!suz && !alarmVar && alarm.length < 5 && (
          <Pressable onPress={() => setAlarmAc(suz)} style={{ marginHorizontal: 8, marginBottom: 6, padding: 10, borderRadius: 12, borderWidth: 1, borderStyle: 'dashed', borderColor: 'rgba(212,255,0,0.5)', flexDirection: 'row', gap: 8, alignItems: 'center' }}>
            <Icon name="bell" size={16} color={C.accent} /><T style={{ fontFamily: F.heavy, fontSize: 13 }}>{suz} ilanı açılınca haber ver</T>
          </Pressable>
        )}
        <View style={{ padding: 8, gap: 8 }}>
          {acik.map(kart)}
          {!acik.length && (
            <View style={{ alignItems: 'center', gap: 8, paddingVertical: 32, paddingHorizontal: 20 }}>
              <Icon name="users" size={32} color={C.faint} />
              <T style={{ fontFamily: F.heavy, fontSize: 15 }}>{!yuklendi ? 'Yükleniyor…' : suz ? `${suz} için şu an ilan yok` : 'Şu an açık ilan yok'}</T>
              <T style={{ color: C.muted, fontSize: 13, textAlign: 'center' }}>İlk ilanı sen ver ya da alarm kur: ilan açılınca haber verelim.</T>
            </View>
          )}
        </View>
      </Section>
      <IlanSheet acik={!!ilan} onClose={() => setIlan(null)} srv={sv ? { id: sv.id, name: sv.name } : null} ekip={(ilan?.ekip as any) || null} />
      <AlarmSheet acik={alarmAc !== null} ilk={alarmAc || undefined} onClose={() => setAlarmAc(null)} />
      <OySheet t={oyTakim} onClose={() => setOyT(null)} />
      <EkipSheet d={ekDm} onClose={() => setEkD(null)} />
    </Screen>
  );
}
