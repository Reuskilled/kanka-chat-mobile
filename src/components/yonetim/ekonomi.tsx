// Yönetim › Büyüme ve ekonomi: Spark ve Energy basma, beta ve davetler, partner kampanyaları
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, Share, View } from 'react-native';
import { router } from 'expo-router';
import * as Clipboard from 'expo-clipboard';
import { ask, getState, showToast } from '@/lib/kanka';
import { SERVER } from '@/lib/config';
import { fmtAgo } from '@/lib/admin';
import { C, F } from '@/lib/theme';
import { onayla, sayi, tarih, yap } from '@/lib/yonetim';
import { Chips, Empty, Row, Section, ToggleRow } from '../AdminUI';
import { T } from '../ui';
import { Avatar } from '../Avatar';
import { KaydirSatir, KaydirIpucu } from '../KaydirSatir';
import { Baslik, Cubuk, Dugme, Dugmeler, Durum, Ipucu, Kart, Kutu, Sayilar, Yukleniyor } from './parcalar';

const LOG_TR: Record<string, string> = { spark: 'Spark', energy: 'Energy (kişi)', server: 'Energy (sunucu)' };
const lvOf = (t: number, L: number[]) => { let l = 0; for (let i = 1; i < L.length; i++) if (t >= L[i]) l = i; return l; };

// ---------- Spark ve Energy ----------
export function Mint() {
  const [r, setR] = useState<any>(null), [err, setErr] = useState('');
  const [srvQ, setSrvQ] = useState(''), [pick, setPick] = useState<any>(null);
  const [su, setSu] = useState(''), [sm, setSm] = useState(1), [sn, setSn] = useState('');
  const [eu, setEu] = useState(''), [en, setEn] = useState('2'), [enn, setEnn] = useState('');
  const [sv, setSv] = useState('1'), [svn, setSvn] = useState('');
  const qT = useRef<ReturnType<typeof setTimeout> | null>(null);
  const yukle = useCallback((q: string) => ask('adminMint', { act: 'list', server: q }).then(x => (x?.error ? setErr(x.error) : setR(x))), []);
  useEffect(() => { yukle(''); }, [yukle]);
  if (!r) return <Yukleniyor hata={err} />;
  const secili = pick ? [...r.srvs, ...r.boosted].find((x: any) => x.id === pick.id) || pick : null;
  const me = getState().me || '';
  const ara = (t: string) => { setSrvQ(t); if (qT.current) clearTimeout(qT.current); qT.current = setTimeout(() => yukle(t.trim()), 350); };
  const spark = () => { const u = su.trim(); if (!u) return showToast('Kullanıcı adı yaz');
    onayla('Spark ver', `${u}: ${sm} ay Kanka Spark verilsin mi?`, 'Ver', async () => { if (await yap('adminMint', { act: 'spark', user: u, months: sm, note: sn }, `${u}: ${sm} ay Spark verildi ⚡`)) { setSn(''); yukle(srvQ); } }, false); };
  const energy = () => { const u = eu.trim(), k = parseInt(en, 10) || 0; if (!u || !k) return showToast('Kullanıcı ve miktar gir');
    onayla('Energy ver', `${u}: ${k > 0 ? '+' : ''}${k} Energy?`, 'Ver', async () => { if (await yap('adminMint', { act: 'energy', user: u, n: k, note: enn }, `${u}: ${k > 0 ? '+' : ''}${k} Energy`)) { setEnn(''); yukle(srvQ); } }, false); };
  const sunucu = () => { const k = parseInt(sv, 10) || 0; if (!pick || !k) return showToast('Miktar gir');
    onayla('Sunucuya Energy bas', `${pick.name}: ${k > 0 ? '+' : ''}${k} Energy?`, 'Bas', async () => { const x = await yap('adminMint', { act: 'server', server: pick.id, n: k, note: svn }); if (x) { showToast(`${pick.name}: ${x.total} Energy · Level ${x.level} ⚡`); setSvn(''); yukle(srvQ); } }, false); };
  const kisalt = (n: string) => onayla('Aboneliği kısalt', `${n} aboneliği 1 ay kısaltılsın mı?`, 'Kısalt', async () => { if (await yap('adminMint', { act: 'spark', user: n, months: -1 }, 'Abonelik kısaltıldı')) yukle(srvQ); });
  const srvRow = (x: any, i: number, a: any[]) => <Row key={x.id} title={x.name} sub={`${x.members} üye · ⚡ ${x.total} · Level ${x.level}${x.kanka ? ` · ekipten ${x.kanka}` : ''}`} last={i === a.length - 1}
    onPress={() => { setPick(x); setSv(String(Math.max(1, (r.levels[Math.min(x.level + 1, r.levels.length - 1)] || 0) - x.total))); }} right={pick?.id === x.id ? <Durum c={C.accent} t="Seçili" /> : undefined} />;
  const sonra = secili ? Math.max(0, secili.total + (parseInt(sv, 10) || 0)) : 0;
  return <>
    <Kart>
      <T style={{ fontFamily: F.heavy }}>⚡ Kişiye Spark ver</T>
      <View style={{ flexDirection: 'row', gap: 8 }}><Kutu value={su} onChangeText={setSu} placeholder="Kullanıcı adı ya da e-posta" autoCapitalize="none" autoCorrect={false} style={{ flex: 1 }} /><Dugme t="Kendime" on={() => setSu(me)} /></View>
      <Chips value={sm} options={[[1, '1 ay'], [3, '3 ay'], [6, '6 ay'], [12, '12 ay']]} onChange={setSm} />
      <Kutu value={sn} onChangeText={setSn} placeholder="Not (isteğe bağlı, kayıtlarda görünür)" maxLength={120} />
      <Ipucu>Aktif aboneliği varsa üstüne eklenir. Her ay için 2 Energy otomatik gelir. Kısaltmak için aşağıda kişiyi sola kaydır.</Ipucu>
      <Dugme t="Spark ver" ic="zap" tur="primary" on={spark} />
    </Kart>
    <Kart>
      <T style={{ fontFamily: F.heavy }}>⚡ Kişiye Energy ver</T>
      <View style={{ flexDirection: 'row', gap: 8 }}><Kutu value={eu} onChangeText={setEu} placeholder="Kullanıcı adı ya da e-posta" autoCapitalize="none" autoCorrect={false} style={{ flex: 1 }} /><Dugme t="Kendime" on={() => setEu(me)} /></View>
      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
        <Dugme t="−" on={() => setEn(String(Math.max(-100, (parseInt(en, 10) || 0) - 1)))} />
        <Kutu value={en} onChangeText={setEn} keyboardType="numbers-and-punctuation" style={{ flex: 1, textAlign: 'center' }} />
        <Dugme t="+" on={() => setEn(String(Math.min(100, (parseInt(en, 10) || 0) + 1)))} />
      </View>
      <Kutu value={enn} onChangeText={setEnn} placeholder="Not (kişiye giden mesajda görünür)" maxLength={120} />
      <Ipucu>Sadece Spark üyesi olanlara verilebilir; kişi istediği sunucuya gönderir. Geri almak için eksi yaz.</Ipucu>
      <Dugme t="Energy ver" ic="zap" tur="primary" on={energy} />
    </Kart>
    <Kart>
      <T style={{ fontFamily: F.heavy }}>🖥️ Sunucuya doğrudan Energy bas</T>
      <Ipucu>Kimsenin hesabından düşmez, “Kanka Ekibi” adıyla destekçi listesinde görünür. Seviyeler: {r.levels.slice(1).map((t: number, i: number) => `Level ${i + 1} = ${t}`).join(' · ')}</Ipucu>
      <Kutu value={srvQ} onChangeText={ara} placeholder="Sunucu adı, kimliği ya da davet kodu" autoCapitalize="none" autoCorrect={false} />
    </Kart>
    {r.srvs.length > 0 && <Section>{r.srvs.map(srvRow)}</Section>}
    {!r.srvs.length && !!srvQ && <Ipucu>Sunucu bulunamadı.</Ipucu>}
    {secili && <Kart renk={C.accent}>
      <T style={{ fontFamily: F.heavy }}>Seçili: {secili.name} · şu an {secili.total} Energy, Level {secili.level}</T>
      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
        <Dugme t="−" on={() => setSv(String((parseInt(sv, 10) || 0) - 1))} />
        <Kutu value={sv} onChangeText={setSv} keyboardType="numbers-and-punctuation" style={{ flex: 1, textAlign: 'center' }} />
        <Dugme t="+" on={() => setSv(String((parseInt(sv, 10) || 0) + 1))} />
      </View>
      <T style={{ fontSize: 13, color: C.muted }}>Sonra: {sonra} Energy · Level {lvOf(sonra, r.levels)}</T>
      <Dugmeler>{r.levels.slice(1).map((t: number, i: number) => <Dugme key={t} t={`Level ${i + 1}'e çıkar`} on={() => setSv(String(Math.max(t - secili.total, -(secili.kanka || 0))))} />)}</Dugmeler>
      <Kutu value={svn} onChangeText={setSvn} placeholder="Not (sunucu sahibine giden mesajda görünür)" maxLength={120} />
      <Dugme t="Sunucuya bas" ic="zap" tur="primary" on={sunucu} />
    </Kart>}
    {r.boosted.length > 0 && <Section title="Energy'si olan sunucular">{r.boosted.map(srvRow)}</Section>}
    <Baslik>{`Aktif Spark üyeleri · ${r.sparks.length}`}</Baslik>
    {r.sparks.some((x: any) => !x.play) && <KaydirIpucu text="Sola kaydır: aboneliği 1 ay kısalt (Google Play abonelikleri hariç)" />}
    {!r.sparks.length ? <Empty text="Henüz Spark üyesi yok." /> : r.sparks.map((x: any) => (
      <KaydirSatir key={x.name} sol={x.play ? null : { t: '−1 ay', ic: 'clock', c: '#f59e0b', on: () => kisalt(x.name) }}>
        <Row left={<Avatar name={x.name} size={32} />} title={x.name + (x.play ? ' · Google Play' : '')} sub={`${tarih(x.until)} tarihine kadar · ${x.energy} Energy (${x.free} boşta)`} last />
      </KaydirSatir>
    ))}
    <Section title="Son işlemler">
      {!r.log.length ? <Empty text="Henüz işlem yok." /> : r.log.map((x: any, i: number) => <Row key={i} title={`${LOG_TR[x.kind] || x.kind} · ${x.n > 0 ? '+' : ''}${x.n}${x.kind === 'spark' ? ' ay' : ''} → ${x.target}`} sub={`${x.by} · ${fmtAgo(x.at)}${x.note ? ' · ' + x.note : ''}`} last={i === r.log.length - 1} />)}
    </Section>
  </>;
}

// ---------- Beta ve davetler ----------
export function Beta() {
  const [r, setR] = useState<any>(null), [err, setErr] = useState('');
  const [cap, setCap] = useState(''), [cn, setCn] = useState('5'), [cnote, setCnote] = useState(''), [wn, setWn] = useState('10');
  const [sonuc, setSonuc] = useState<string | null>(null), [busy, setBusy] = useState<string | null>(null);
  const yukle = () => ask('adminBeta').then(x => { if (x?.error) return setErr(x.error); setR(x); setCap(String(x.cap)); });
  useEffect(() => { yukle(); }, []);
  if (!r) return <Yukleniyor hata={err} />;
  const link = (c: string) => `${SERVER}/kod/${c}`;
  const uret = async () => {
    setBusy('kod'); const x = await yap('adminCodes', { n: parseInt(cn, 10) || 1, note: cnote }); setBusy(null);
    if (!x) return;
    await Clipboard.setStringAsync(x.codes.map(link).join('\n'));
    showToast(`${x.codes.length} kod üretildi, linkler panoya kopyalandı`); setCnote(''); yukle();
  };
  const davet = () => onayla('Bekleme listesi', `Sıradaki ${wn} kişiye davet gönderilsin mi?`, 'Gönder', async () => {
    setBusy('wait'); const x = await yap('adminInviteWait', { n: parseInt(wn, 10) || 1 }); setBusy(null);
    if (!x) return;
    if (!x.sent.length) return showToast('Sırada bekleyen kimse yok');
    const manual = x.sent.filter((s: any) => !s.sent);
    setSonuc(`${x.sent.length - manual.length} davet e-postayla gitti${manual.length ? `, ${manual.length} tanesini elle göndermelisin:\n${manual.map((s: any) => `${s.email} → ${link(s.code)}`).join('\n')}` : ''}`);
    yukle();
  }, false);
  return <>
    <Sayilar list={[
      { l: 'Kullanıcı', v: `${sayi(r.users)} / ${sayi(r.cap)}` },
      { l: 'Bekleme listesi', v: sayi(r.waiting), s: 'kişi sırada' },
      { l: 'Davet kodu', v: `${r.codes.used} / ${r.codes.total}`, s: 'kullanıldı' },
    ]} />
    <Cubuk oran={r.users / r.cap * 100} />
    <Section>
      <ToggleRow title="Kapalı beta" sub="Açıkken kayıt için davet kodu ya da sunucu daveti gerekir. Kapatırsan herkes kayıt olabilir." value={!!r.on} last
        onChange={async v => { if (await yap('adminBetaSet', { on: v }, v ? 'Kapalı beta açık' : 'Kayıt herkese açıldı')) setR({ ...r, on: v }); }} />
    </Section>
    <Kart>
      <T style={{ fontFamily: F.heavy }}>Kullanıcı sınırı</T>
      <View style={{ flexDirection: 'row', gap: 8 }}><Kutu value={cap} onChangeText={setCap} keyboardType="number-pad" style={{ flex: 1 }} /><Dugme t="Kaydet" on={async () => { if (await yap('adminBetaSet', { cap: parseInt(cap, 10) || 1 }, 'Sınır kaydedildi')) yukle(); }} /></View>
    </Kart>
    <Kart>
      <T style={{ fontFamily: F.heavy }}>Davet kodu üret</T>
      <View style={{ flexDirection: 'row', gap: 8 }}><Kutu value={cn} onChangeText={setCn} keyboardType="number-pad" style={{ width: 70, textAlign: 'center' }} /><Kutu value={cnote} onChangeText={setCnote} placeholder="Not (örn. YouTube çekilişi)" maxLength={40} style={{ flex: 1 }} /></View>
      <Dugme t="Üret ve linkleri kopyala" tur="primary" busy={busy === 'kod'} on={uret} />
    </Kart>
    {r.adminCodes.length > 0 && <Section title="Son kodlar">
      {r.adminCodes.slice(0, 12).map((c: any, i: number, a: any[]) => <Row key={c.code} title={c.code} sub={c.usedBy ? `${c.usedBy} kullandı` : c.note || 'Boşta'} last={i === a.length - 1}
        left={c.usedBy ? <Avatar name={c.usedBy} size={30} /> : undefined} onPress={c.usedBy ? undefined : () => Share.share({ message: link(c.code) }).catch(() => {})} />)}
    </Section>}
    <Kart>
      <T style={{ fontFamily: F.heavy }}>Bekleme listesi</T>
      <Ipucu>{r.mail ? 'Davet kodu e-postayla gider.' : '⚠️ E-posta kurulmadı, kodları elle göndermen gerekir (E-posta bölümü).'}</Ipucu>
      <View style={{ flexDirection: 'row', gap: 8 }}><Kutu value={wn} onChangeText={setWn} keyboardType="number-pad" style={{ width: 70, textAlign: 'center' }} /><Dugme t="Sıradakileri davet et" tur="primary" busy={busy === 'wait'} on={davet} /></View>
      {!!sonuc && <T selectable style={{ fontSize: 13, color: C.ink2 }}>{sonuc}</T>}
    </Kart>
    {r.waitlist.length > 0 && <Section>
      {r.waitlist.slice(0, 60).map((w: any, i: number, a: any[]) => <Row key={w.email + i} title={w.email} sub={`${fmtAgo(w.at)}${w.ref ? ' · davet linkinden' : ''} · ${w.joined ? '✓ ' + w.joined : w.invited ? 'Davet edildi' : 'Bekliyor'}`} last={i === a.length - 1} />)}
    </Section>}
    {r.top.length > 0 && <Section title="En çok davet edenler">
      {r.top.map(([n, c]: [string, number], i: number) => <Row key={n} left={<Avatar name={n} size={30} />} title={`${i + 1}. ${n}`} sub={`${c} kişi`} last={i === r.top.length - 1} />)}
    </Section>}
  </>;
}

// ---------- Partnerler ----------
const iso = (t?: number) => { const d = new Date(t || Date.now()); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
type Camp = { start: number; end: number; rate: number; bonusAt: number; bonus: number; minDays: number; onlyNew: boolean };
const DEF = (): Camp => ({ start: Date.now(), end: Date.now() + 30 * 864e5, rate: 40, bonusAt: 50, bonus: 700, minDays: 3, onlyNew: true });

function KampanyaFormu({ ilk, onKaydet, dugme, rozet }: { ilk: Camp; onKaydet: (c: Record<string, unknown>) => void; dugme: string; rozet?: boolean }) {
  const [v, setV] = useState({ s: iso(ilk.start), e: iso(ilk.end), r: String(ilk.rate), ba: String(ilk.bonusAt), b: String(ilk.bonus), m: String(ilk.minDays), n: ilk.onlyNew, badge: true });
  const alan = (k: keyof typeof v, l: string, num = true) => (
    <View style={{ flexBasis: '47%', flexGrow: 1, gap: 4 }}>
      <T style={{ fontSize: 12, color: C.muted }}>{l}</T>
      <Kutu value={String(v[k])} onChangeText={t => setV(o => ({ ...o, [k]: t }))} keyboardType={num ? 'number-pad' : 'numbers-and-punctuation'} placeholder={num ? '' : 'YYYY-AA-GG'} />
    </View>
  );
  return (
    <View style={{ gap: 8 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {alan('s', 'Başlangıç', false)}{alan('e', 'Bitiş', false)}{alan('r', 'Üye başı (TL)')}{alan('ba', 'Bonus eşiği (üye)')}{alan('b', 'Bonus (TL)')}{alan('m', 'En az aktif gün')}
      </View>
      <View style={{ borderRadius: 12, overflow: 'hidden' }}>
        <ToggleRow title="Sadece Kanka'ya yeni katılanlar sayılsın" value={v.n} onChange={x => setV(o => ({ ...o, n: x }))} last={!rozet} />
        {rozet && <ToggleRow title="Partner rozetini de ver" value={v.badge} onChange={x => setV(o => ({ ...o, badge: x }))} last />}
      </View>
      <Dugme t={dugme} tur="primary" on={() => onKaydet({ start: v.s + 'T00:00:00+03:00', end: v.e + 'T23:59:59+03:00', rate: v.r, bonusAt: v.ba, bonus: v.b, minDays: v.m, onlyNew: v.n, ...(rozet ? { badge: v.badge } : {}) })} />
    </View>
  );
}

export function Partnerler() {
  const [x, setX] = useState<any>(null), [err, setErr] = useState('');
  const [q, setQ] = useState(''), [bulunan, setBulunan] = useState<any>(null), [bulHata, setBulHata] = useState('');
  const [acik, setAcik] = useState<string | null>(null);
  const yukle = () => ask('partnerList', null).then(r => (r?.ok ? setX(r) : setErr(r?.error || 'Açılamadı')));
  useEffect(() => { yukle(); }, []);
  if (!x) return <Yukleniyor hata={err} />;
  const bul = async () => { setBulHata(''); setBulunan(null); const r = await ask('partnerFind', q); if (!r?.ok) return setBulHata(r?.error || 'Bulunamadı'); setBulunan(r.server); };
  const kaydet = async (id: string, camp: unknown, msg: string) => { if (await yap('partnerCampSet', { serverId: id, camp }, msg)) { setBulunan(null); setAcik(null); setQ(''); yukle(); } };
  return <>
    <Kart>
      <T style={{ fontFamily: F.heavy }}>Yeni kampanya</T>
      <Ipucu>Partnerin sunucu davet linkini yapıştır. Kampanyayı sadece Kanka yönetimi başlatır ve bitirir; sunucu sahibi sadece analizi görür.</Ipucu>
      <View style={{ flexDirection: 'row', gap: 8 }}><Kutu value={q} onChangeText={setQ} placeholder="kankahq.com/davet/… ya da davet kodu" autoCapitalize="none" autoCorrect={false} style={{ flex: 1 }} onSubmitEditing={bul} /><Dugme t="Bul" tur="primary" on={bul} /></View>
      {!!bulHata && <T style={{ color: '#f87171', fontSize: 13 }}>{bulHata}</T>}
      {bulunan && <View style={{ gap: 8 }}>
        <T style={{ fontFamily: F.bold }}>{bulunan.name} · sahibi {bulunan.owner} · {bulunan.members} üye{bulunan.partner ? ' · Partner' : ''}</T>
        {bulunan.camp ? <Ipucu>Bu sunucuda zaten kampanya var; aşağıdaki listeden aç.</Ipucu> : <KampanyaFormu ilk={DEF()} rozet={!bulunan.partner} dugme="Kampanyayı başlat" onKaydet={c => kaydet(bulunan.id, c, `${bulunan.name}: kampanya başladı`)} />}
      </View>}
    </Kart>
    <Baslik>{`Partnerler · ${x.list.length}`}</Baslik>
    {!x.list.length ? <Empty text="Henüz partner yok." /> : x.list.map((p: any) => (
      <Kart key={p.id}>
        <Pressable onPress={() => setAcik(a => (a === p.id ? null : p.id))} accessibilityRole="button" accessibilityLabel={`${p.name}, düzenlemek için dokun`} style={{ gap: 3 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <T style={{ flex: 1, fontFamily: F.black }}>{p.name}{p.partner ? '' : ' (rozetsiz)'}</T>
            {p.camp && <Durum c={p.ended ? C.muted : C.online} t={p.ended ? 'bitti' : 'sürüyor'} />}
          </View>
          <T style={{ fontSize: 12.5, color: C.muted }}>sahibi {p.owner || '—'}{p.camp ? ` · ${tarih(p.camp.start)} – ${tarih(p.camp.end)}` : ' · kampanya yok'}</T>
          {p.sum && <T style={{ fontSize: 13, fontFamily: F.bold }}>{p.sum.paid} aktif / {p.sum.joined} katılan · {p.sum.total.toLocaleString('tr-TR')} TL</T>}
        </Pressable>
        {acik === p.id && <View style={{ gap: 8, borderTopWidth: 1, borderTopColor: C.line, paddingTop: 10 }}>
          <Dugme t="Analizi aç" on={() => router.push({ pathname: '/sunucu/[id]/partner', params: { id: p.id } })} />
          <KampanyaFormu ilk={p.camp || DEF()} dugme={p.camp ? 'Kaydet' : 'Kampanyayı başlat'} onKaydet={c => kaydet(p.id, c, 'Kampanya kaydedildi')} />
          <Dugmeler>
            {p.camp && !p.ended && <Dugme t="Şimdi sonlandır" on={() => onayla('Kampanyayı sonlandır', 'Sayılar donar, emin misin?', 'Sonlandır', () => kaydet(p.id, { endNow: true }, 'Kampanya sonlandırıldı'))} />}
            {p.camp && <Dugme t="Sil" tur="danger" on={() => onayla('Kampanyayı sil', 'Tüm kayıtlar silinir!', 'Sil', () => kaydet(p.id, null, 'Kampanya silindi'))} />}
          </Dugmeler>
        </View>}
      </Kart>
    ))}
  </>;
}
