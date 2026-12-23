// Webde kartı olup telefonda boş / eksik görünen mesajlar: maç kartı, doğum günü, günün sorusu, arama kaydı,
// ve bağlantı kartları: Takım Bul ilanı, sesli oda, Android testi. (Webdeki karşılıkları: matchCardHTML, .bday, .calllog, tkCardHTML, roomCardHTML, atCardHTML)
import { useEffect, useState, type ReactNode } from 'react';
import { Alert, Platform, Pressable, TextInput, View } from 'react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { ask, displayName, openUser, react, showToast, useKanka } from '@/lib/kanka';
import { abs } from '@/lib/config';
import { clock } from '@/lib/time';
import { joinVoice, startCall } from '@/lib/voice';
import { oyunRenk, takimKatil, TK_MOD, tkKalan, useTakim, type Takim } from '@/lib/takim';
import type { CallLog, MatchCard, Msg } from '@/lib/types';
import { C, F } from '@/lib/theme';
import { Sheet } from './AdminUI';
import { Avatar } from './Avatar';
import { Icon } from './Icon';
import { Medal } from './Medal';
import { T } from './ui';

const RES = { win: ['ZAFER', '#3fcf8e'], loss: ['BOZGUN', '#ef5a5a'], draw: ['BERABERE', '#c9c9d2'] } as const;
const HIZLI = ['👏', '🔥', '💀', '😂'];
export const macHizli = (e: string) => HIZLI.includes(e); // bu tepkiler kartın kendi düğmelerinde görünür
const gimg = (u?: string | null) => (u && /^https:/.test(u) ? abs('/gimg?u=' + encodeURIComponent(u)) : null);
const sure = (sn: number) => `${Math.floor(sn / 60)} dk`;

export function MacKart({ m, me }: { m: Msg; me: string | null }) {
  const g = m.match as MatchCard, ps = g.players || [], [ad, renk] = RES[g.result] || RES.draw;
  const baslik = g.game === 'League of Legends' ? (ps.length > 1 ? `${ps.length} kanka aynı maçta` : ps[0]?.champ || g.game) : g.map || g.game;
  const alt = [g.mode, g.dur ? sure(g.dur) : null].filter(Boolean).join(' · ');
  return (
    <View style={{ marginTop: 4, maxWidth: 340, borderRadius: 16, overflow: 'hidden', backgroundColor: C.card, borderWidth: 1, borderColor: C.lineStrong, borderLeftWidth: 4, borderLeftColor: renk, padding: 12, gap: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <View style={{ width: 9, height: 9, borderRadius: 3, backgroundColor: oyunRenk(g.game) }} />
        <T numberOfLines={1} style={{ flexShrink: 1, fontSize: 12.5, fontFamily: F.heavy }}>{g.game}</T>
        {!!alt && <T numberOfLines={1} style={{ flex: 1, textAlign: 'right', fontSize: 12, color: C.muted }}>{alt}</T>}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <T style={{ fontSize: 12, fontFamily: F.black, color: renk, letterSpacing: 1 }}>{ad}</T>
          <T numberOfLines={1} style={{ fontSize: 17, fontFamily: F.black }}>{baslik}</T>
        </View>
        {!!g.score && <T style={{ fontSize: 24, fontFamily: F.black }}>{g.score[0]}<T style={{ fontSize: 24, color: C.faint }}> : </T>{g.score[1]}</T>}
      </View>
      {ps.map(p => {
        const res = gimg(p.img), r = p.rank?.after;
        return (
          <Pressable key={p.n} accessibilityRole="button" accessibilityLabel={`${displayName(p.n)} profilini aç`} onPress={() => openUser(p.n)} style={{ flexDirection: 'row', alignItems: 'center', gap: 9 }}>
            <View>
              <Avatar name={p.n} size={32} frame={false} />
              {res && <Image source={{ uri: res }} style={{ position: 'absolute', right: -5, bottom: -4, width: 18, height: 18, borderRadius: 6 }} contentFit="cover" />}
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <T numberOfLines={1} style={{ fontSize: 14, fontFamily: F.heavy }}>{displayName(p.n)}</T>
              <T numberOfLines={1} style={{ fontSize: 12, color: C.muted }}>{[p.champ, r ? `${r}${p.rank?.delta ? ` (${p.rank.delta > 0 ? '+' : ''}${p.rank.delta})` : ''}` : null, ...(p.extra || [])].filter(Boolean).join(' · ')}</T>
            </View>
            {!!p.kda && <T style={{ fontSize: 15, fontFamily: F.black }}>{p.kda[0]}<T style={{ color: C.faint }}> / </T><T style={{ fontSize: 15, fontFamily: F.black, color: '#ef7a7a' }}>{p.kda[1]}</T><T style={{ color: C.faint }}> / </T>{p.kda[2]}</T>}
          </Pressable>
        );
      })}
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {HIZLI.map(e => {
          const w = m.reactions?.[e] || [], on = !!me && w.includes(me);
          return (
            <Pressable key={e} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={`${e} tepkisi, ${w.length} kişi`} onPress={() => react(m.id, e)}
              style={{ height: 32, minWidth: 40, paddingHorizontal: 9, borderRadius: 16, flexDirection: 'row', gap: 4, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? C.accentSoft : C.field }}>
              <T style={{ fontSize: 14 }}>{e}</T>{!!w.length && <T style={{ fontSize: 12.5, fontFamily: F.heavy }}>{w.length}</T>}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export function DogumGunu({ ad }: { ad: string }) {
  return (
    <View style={{ marginVertical: 8, marginHorizontal: 16, padding: 16, borderRadius: 18, alignItems: 'center', gap: 4, backgroundColor: 'rgba(255,138,76,0.12)', borderWidth: 1, borderColor: 'rgba(255,138,76,0.4)' }}>
      <T style={{ fontSize: 32 }}>🎂</T>
      <T onPress={() => openUser(ad)} style={{ fontFamily: F.black, fontSize: 16, textAlign: 'center' }}>Bugün {displayName(ad)} kankamızın doğum günü!</T>
      <T style={{ fontSize: 13, color: C.muted, textAlign: 'center' }}>İyi ki doğdun {displayName(ad)} 🎉 Kutlamayı unutmayın!</T>
    </View>
  );
}
export function GununSorusu({ text }: { text: string }) {
  return (
    <View style={{ marginVertical: 8, marginHorizontal: 16, padding: 14, borderRadius: 16, gap: 4, backgroundColor: C.card, borderWidth: 1, borderColor: C.lineStrong }}>
      <T style={{ fontSize: 11.5, fontFamily: F.black, color: C.accent, letterSpacing: 0.6 }}>☀️ GÜNÜN SORUSU</T>
      <T style={{ fontSize: 16, fontFamily: F.heavy, lineHeight: 22 }}>{text}</T>
    </View>
  );
}

// Arama kaydı: başladı / ne kadar konuşuldu / cevapsız + geri ara
const konusma = (ms: number) => { const s = Math.max(1, Math.round(ms / 1000)), d = Math.floor(s / 60), h = Math.floor(d / 60); return h ? `${h} sa ${d % 60} dk` : d ? `${d} dk ${s % 60 ? `${s % 60} sn` : ''}`.trim() : `${s} sn`; };
export function AramaKaydi({ m, chId }: { m: Msg; chId?: string }) {
  const me = useKanka(s => s.me), ch = chId || m.channelId || '', c = (m.call || {}) as CallLog;
  // Bitişi / cevapsız kaydı olan aramanın "başladı" satırı gösterilmez (webdeki gibi tek satır kalır)
  const bitmis = useKanka(s => { if (c.state !== 'start') return false; const l = s.msgs[ch] || []; return l.some(x => x.kind === 'call' && x.time >= m.time && x.id !== m.id && x.call?.by === c.by && (x.call?.state === 'end' || x.call?.state === 'missed')); });
  const grup = ch.startsWith('g:'), karsi = grup ? '' : ch.replace(/^dm:/, '').split('|').find(n => n !== me) || c.members?.[0] || '';
  const burada = useKanka(s => s.myVoice === 'call:' + ch), [mesgul, setMesgul] = useState(false);
  if (bitmis) return null;
  const ben = c.by === me, kim = c.by ? displayName(c.by) : 'Biri', kacti = c.state === 'missed', bitti = c.state === 'end', sur = c.ms ? konusma(c.ms) : '';
  const baslik = bitti ? (grup ? 'Grup araması' : `${displayName(karsi) || 'Karşı taraf'} ile arama`) : kacti ? (ben ? 'Cevapsız arama' : `${kim} seni aradı`) : ben ? 'Aramayı sen başlattın' : `${kim} arama başlattı`;
  const alt = bitti ? `${sur ? `${sur} konuştunuz` : 'Görüşme bitti'}${grup && c.members?.length ? ` · ${c.members.length + 1} kişi` : ''}` : kacti ? (ben ? (grup ? 'Kimse açmadı' : `${displayName(karsi) || 'Karşı taraf'} açmadı`) : 'Cevapsız') : 'Sesli arama';
  const ara = async () => { if (mesgul) return; if (burada) return router.push('/ses'); setMesgul(true); const r = await startCall(ch); setMesgul(false); if (r.error) Alert.alert('Arama başlatılamadı', r.error); else router.push('/ses'); };
  return (
    <View style={{ marginVertical: 5, marginHorizontal: 14, padding: 10, borderRadius: 14, flexDirection: 'row', alignItems: 'center', gap: 11, backgroundColor: C.card, borderWidth: 1, borderColor: C.line }}>
      <View style={{ width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: kacti ? 'rgba(239,90,90,0.16)' : 'rgba(63,207,142,0.16)' }}><Icon name="phone" size={18} color={kacti ? '#ef5a5a' : '#3fcf8e'} /></View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <T numberOfLines={1} style={{ fontSize: 14.5, fontFamily: F.heavy, color: kacti && !ben ? '#ef7a7a' : C.ink }}>{baslik}</T>
        <T numberOfLines={1} style={{ fontSize: 12.5, color: C.muted }}>{alt} · {clock(m.time)}</T>
      </View>
      {(bitti || kacti) && !!ch && <Pressable accessibilityRole="button" onPress={ara} disabled={mesgul} style={{ height: 34, paddingHorizontal: 12, borderRadius: 11, justifyContent: 'center', backgroundColor: C.field, opacity: mesgul ? 0.6 : 1 }}><T style={{ fontSize: 13, fontFamily: F.black }}>{burada ? 'Aramadasın' : bitti ? 'Tekrar ara' : 'Geri ara'}</T></Pressable>}
    </View>
  );
}

// ---- Bağlantı kartları ----
function Kart({ sol, ust, baslik, alt, dugme, onPress, soluk }: { sol: ReactNode; ust: string; baslik: string; alt?: string; dugme?: string; onPress?: () => void; soluk?: boolean }) {
  return (
    <View style={{ marginTop: 6, maxWidth: 340, padding: 12, borderRadius: 16, flexDirection: 'row', alignItems: 'center', gap: 11, backgroundColor: C.card, borderWidth: 1, borderColor: C.lineStrong }}>
      {sol}
      <View style={{ flex: 1, minWidth: 0 }}>
        <T numberOfLines={1} style={{ fontSize: 11.5, color: C.muted, fontFamily: F.heavy }}>{ust}</T>
        <T numberOfLines={2} style={{ fontSize: 15, fontFamily: F.black }}>{baslik}</T>
        {!!alt && <T numberOfLines={2} style={{ fontSize: 12.5, color: C.muted }}>{alt}</T>}
      </View>
      {!!dugme && <Pressable accessibilityRole="button" accessibilityLabel={`${baslik}: ${dugme}`} onPress={onPress} disabled={!onPress} style={{ height: 36, paddingHorizontal: 13, borderRadius: 12, justifyContent: 'center', backgroundColor: soluk || !onPress ? C.field : C.accent }}><T style={{ fontSize: 13.5, fontFamily: F.black, color: soluk || !onPress ? C.ink : C.onAccent }}>{dugme}</T></Pressable>}
    </View>
  );
}
const Kutu = ({ e, bg = C.field }: { e: string; bg?: string }) => <View style={{ width: 44, height: 44, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: bg }}><T style={{ fontSize: 21 }}>{e}</T></View>;

const TK_RE = /kankahq\.com\/takim\/([a-z0-9]{6,24})(?![\w-])|[?&]takim=([a-z0-9]{6,24})/i, ODA_RE = /[?&]oda=([A-Za-z0-9_-]{1,40})/, AT_RE = /kankahq\.com\/android-test\b|[?&]androidtest\b/i;
const EK_OYUN = 'rgba(255,255,255,0.08)';
function TakimLink({ id }: { id: string }) {
  const [ilk, setIlk] = useState<Takim | null | undefined>(undefined), canli = useTakim(s => s.list.find(x => x.id === id));
  useEffect(() => { let on = true; ask<{ takim?: Takim }>('takimGetir', id).then(r => { if (on) setIlk(r?.takim || null); }, () => { if (on) setIlk(null); }); return () => { on = false; }; }, [id]);
  const t = canli || ilk, git = () => router.push({ pathname: '/takim' as any, params: { odak: id } });
  if (t === undefined) return <Kart sol={<Kutu e="🎯" bg={EK_OYUN} />} ust="Takım Bul" baslik="İlan yükleniyor…" />;
  if (!t) return <Kart sol={<Kutu e="🎯" bg={EK_OYUN} />} ust="Takım Bul" baslik="Bu ilanın süresi doldu" alt="Yeni ilanlara göz at" dugme="İlanlar" soluk onPress={() => router.push('/takim' as any)} />;
  const dolu = t.uyeler.length >= t.kisi;
  const katil = async () => { const g = await takimKatil(id); if (g) router.push({ pathname: '/kanal/[id]', params: { id: g } }); };
  return <Kart sol={<Kutu e="🎯" bg={oyunRenk(t.oyun)} />} ust={`Takım Bul · ${displayName(t.by)}`} baslik={`${t.oyun} · ${TK_MOD[t.mod] || ''}${t.rank ? ' · ' + t.rank : ''}`} alt={`${t.uyeler.length}/${t.kisi} kişi${t.mik ? ' · mikrofon şart' : ''}${t.acik ? ` · ${tkKalan(t)} kaldı` : ''}`}
    dugme={t.ben ? 'Aç' : t.acik ? 'Katıl' : dolu ? 'Doldu' : 'Bitti'} soluk={t.ben} onPress={t.ben ? git : t.acik ? katil : undefined} />;
}
function OdaLink({ id }: { id: string }) {
  const s = useKanka(x => x.servers.find(sv => sv.channels.some(c => c.id === id))), icerde = useKanka(x => x.voice[id]), burada = useKanka(x => x.myVoice === id);
  const c = s?.channels.find(x => x.id === id);
  if (!s || !c) return <Kart sol={<Kutu e="🔒" />} ust="Oda bağlantısı" baslik="Bu odayı göremiyorsun" alt="Sunucuda değilsin ya da oda silinmiş" />;
  const ses = c.type === 'voice' || c.type === 'stage', n = icerde?.length || 0;
  const git = async () => {
    if (!ses) return router.push({ pathname: '/kanal/[id]', params: { id } });
    if (!burada) { const r = await joinVoice(id); if (r.error) return Alert.alert('Odaya girilemedi', r.error); }
    router.push('/ses');
  };
  return <Kart sol={<Kutu e={ses ? '🔊' : '💬'} />} ust={`${c.type === 'stage' ? 'Sahne' : ses ? 'Sesli oda' : 'Yazılı oda'} · ${s.name}`} baslik={`${ses ? '' : '#'}${c.name}`} alt={ses ? (n ? `${n} kişi seste` : 'Şu an kimse yok, ilk sen gir') : undefined} dugme={burada ? 'Buradasın' : ses ? 'Katıl' : 'Git'} soluk={burada || !ses} onPress={git} />;
}
type At = { on?: boolean; cap?: number; count?: number; mine?: { mail?: string; added?: boolean; bitti?: boolean; gun?: number } | null; error?: string };
// Android testi: iPhone'da gösterilmez (App Store kuralı: başka platform tanıtılmaz)
function AndroidTest() {
  const [a, setA] = useState<At | null>(null), [ac, setAc] = useState(false), [mail, setMail] = useState(''), [onay, setOnay] = useState(false), [hata, setHata] = useState(''), [mesgul, setMesgul] = useState(false);
  useEffect(() => { let on = true; ask<At>('atDurum').then(r => { if (on && r) setA(r); }, () => {}); return () => { on = false; }; }, []);
  const m = a?.mine, dolu = !!a && !m && (a.count || 0) >= (a.cap || 25), kapali = !!a && !a.on && !m;
  const katil = async () => {
    const x = mail.trim(); if (!/^[^\s@<>]+@[^\s@<>]+\.[a-z]{2,}$/i.test(x)) return setHata('Geçerli bir e-posta adresi yaz');
    if (!onay) return setHata('14 gün kutusunu işaretle');
    setMesgul(true); const r = await ask<At>('atKatil', { mail: x, onay: true }).catch((): At => ({ error: 'Bağlantı yok, tekrar dene' })); setMesgul(false);
    if (r?.error) return setHata(r.error); setA(r); setAc(false); showToast('Kaydın alındı 📱');
  };
  return (
    <>
      <Kart sol={<View style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><Medal k="android" size={40} /></View>} ust="Kanka Chat · Android" baslik="Android testine katıl"
        alt={m?.bitti ? 'Testi tamamladın, teşekkürler!' : m?.added ? `Listedesin · ${m.gun || 0}/14 gün` : m ? 'Kaydın alındı, link Kanka Bot\'tan gelecek' : kapali ? 'Test şu an kapalı' : dolu ? 'Kontenjan doldu' : `14 günlük test · ${a?.count ?? 0}/${a?.cap ?? 25} kişi`}
        dugme={m || kapali || dolu ? undefined : 'Katıl'} onPress={() => setAc(true)} />
      <Sheet open={ac} onClose={() => setAc(false)} title="Android testine katıl">
        <T style={{ color: C.ink2, fontSize: 14, lineHeight: 21 }}>1. Play Store&apos;da kullandığın Gmail adresini yaz.{'\n'}2. Ekip seni listeye ekleyince Kanka Bot link gönderir.{'\n'}3. Linkte &quot;Testçi Olun&quot; düğmesine bas, uygulamayı kur.{'\n'}4. 14 gün testten çıkma; sonunda Android Öncüsü rozeti senin.</T>
        <TextInput value={mail} onChangeText={x => { setMail(x); setHata(''); }} maxLength={120} placeholder="ornek@gmail.com" placeholderTextColor={C.faint} accessibilityLabel="Gmail adresin" keyboardType="email-address" autoCapitalize="none" autoCorrect={false}
          style={{ height: 50, borderRadius: 12, backgroundColor: C.card, borderWidth: 1, borderColor: C.lineStrong, color: C.ink, paddingHorizontal: 14, fontSize: 15 }} />
        <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: onay }} onPress={() => { setOnay(!onay); setHata(''); }} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 }}>
          <View style={{ width: 24, height: 24, borderRadius: 7, borderWidth: 2, borderColor: onay ? C.accent : C.lineStrong, backgroundColor: onay ? C.accent : 'transparent', alignItems: 'center', justifyContent: 'center' }}>{onay && <Icon name="check" size={15} color={C.onAccent} stroke={3} />}</View>
          <T style={{ flex: 1, fontSize: 14 }}>14 gün testten çıkmayacağım, arada uygulamayı açacağım</T>
        </Pressable>
        {!!hata && <T style={{ color: C.danger, fontSize: 13.5 }}>{hata}</T>}
        <Pressable accessibilityRole="button" onPress={katil} disabled={mesgul} style={{ height: 50, borderRadius: 14, backgroundColor: C.accent, alignItems: 'center', justifyContent: 'center', opacity: mesgul ? 0.6 : 1 }}><T style={{ fontFamily: F.black, fontSize: 16, color: C.onAccent }}>Katıl</T></Pressable>
        <T style={{ fontSize: 12, color: C.muted }}>Adresini sadece Kanka ekibi görür ve sadece Play test listesine eklenir.</T>
      </Sheet>
    </>
  );
}

// Mesaj sadece kartı çıkan bir bağlantıysa yazısı gizlenir (webdeki gibi)
export const tekKart = (t: string) => /^\s*\S+\s*$/.test(t) && (TK_RE.test(t) || /kankahq\.com\/(?:app)?\?(?:[^\s#]*&)?oda=/.test(t) || (Platform.OS !== 'ios' && AT_RE.test(t)));

export function KankaLinkKartlari({ text }: { text: string }) {
  if (!/kankahq\.com|[?&](takim|oda|androidtest)/i.test(text)) return null;
  const tk = TK_RE.exec(text), oda = ODA_RE.exec(text);
  return <>{!!tk && <TakimLink id={tk[1] || tk[2]} />}{!!oda && <OdaLink id={oda[1]} />}{Platform.OS !== 'ios' && AT_RE.test(text) && <AndroidTest />}</>;
}
