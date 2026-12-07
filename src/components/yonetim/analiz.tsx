// Yönetim › Analiz: kim nereden geldi, kaldı mı (web'deki admAnalytics, telefona göre sadeleşmiş)
import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { ask, showToast } from '@/lib/kanka';
import { SERVER } from '@/lib/config';
import { fmtAgo } from '@/lib/admin';
import { C, F } from '@/lib/theme';
import { sayi } from '@/lib/yonetim';
import { Chips, Empty, Row, Section } from '../AdminUI';
import { T } from '../ui';
import { Avatar } from '../Avatar';
import { Baslik, Cubuk, Dugme, Ipucu, Kart, Kutu, Sayilar, Yukleniyor } from './parcalar';
import { kisiAc } from './operasyon';

const PLAT_TR: Record<string, string> = { app: 'Masaüstü uygulaması', web: 'Bilgisayar (tarayıcı)', android: 'Android', ios: 'iPhone', mob: 'Telefon', bilinmiyor: 'Bilinmiyor' };
const P = (v?: number | null) => (v === null || v === undefined ? '—' : '%' + v);
const gunAd = (d: string) => new Date(d + 'T12:00:00Z').toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });
let durum = { days: 30, src: null as string | null, sort: 'at', q: '' }; // ekrandan çıkıp gelince seçimler kalsın

// Sütun grafik (dokununca o günün değeri)
function Grafik({ seri, k, baslik }: { seri: { d: string; [k: string]: any }[]; k: string; baslik: string }) {
  const [sec, setSec] = useState<number | null>(null);
  const max = Math.max(1, ...seri.map(x => x[k] || 0));
  const s = sec !== null ? seri[sec] : null;
  return (
    <Kart>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <T style={{ flex: 1, fontFamily: F.heavy }}>{baslik}</T>
        <T style={{ fontSize: 12.5, color: C.muted }}>{s ? `${gunAd(s.d)}: ${s[k]}` : `en yüksek ${max}`}</T>
      </View>
      <View accessible accessibilityLabel={`${baslik}: son ${seri.length} gün, en yüksek ${max}`} style={{ height: 110, flexDirection: 'row', alignItems: 'flex-end', gap: seri.length > 60 ? 0 : 2 }}>
        {seri.map((x, i) => (
          <Pressable key={x.d} onPress={() => setSec(i === sec ? null : i)} style={{ flex: 1, height: '100%', justifyContent: 'flex-end' }}>
            <View style={{ height: `${Math.max(x[k] ? 3 : 0, (x[k] || 0) / max * 100)}%`, borderTopLeftRadius: 2, borderTopRightRadius: 2, backgroundColor: i === sec ? '#fff' : C.accent }} />
          </Pressable>
        ))}
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <T style={{ fontSize: 11, color: C.faint }}>{seri[0] ? gunAd(seri[0].d) : ''}</T><T style={{ fontSize: 11, color: C.faint }}>{seri.length ? gunAd(seri[seri.length - 1].d) : ''}</T>
      </View>
    </Kart>
  );
}

export function Analiz() {
  const [d, setD] = useState(durum), [r, setR] = useState<any>(null), [err, setErr] = useState(''), [etiket, setEtiket] = useState('');
  useEffect(() => { durum = d; }, [d]);
  const degis = (n: typeof d) => { if (n.days !== d.days || n.src !== d.src) setR(null); setD(n); };
  useEffect(() => { ask('adminAnalytics', { days: d.days, src: d.src }).then(x => (x?.error ? setErr(x.error) : setR(x))); }, [d.days, d.src]);
  const kisiler = useMemo(() => {
    if (!r) return [];
    const q = d.q.trim().toLocaleLowerCase('tr');
    const S: Record<string, (a: any, b: any) => number> = { at: (a, b) => b.at - a.at, days: (a, b) => b.days - a.days, msgs: (a, b) => b.msgs - a.msgs, vmin: (a, b) => b.vmin - a.vmin, lvl: (a, b) => b.lvl - a.lvl };
    return r.people.filter((p: any) => !q || `${p.name} ${p.src} ${p.det || ''}`.toLocaleLowerCase('tr').includes(q)).sort(S[d.sort] || S.at);
  }, [r, d.q, d.sort]);
  if (!r) return <><Chips value={d.days} options={[[7, '7 gün'], [30, '30 gün'], [90, '90 gün'], [365, '1 yıl']]} onChange={v => degis({ ...d, days: v })} /><Yukleniyor hata={err} /></>;
  const k = r.kpi, delta = k.regPrev ? Math.round((k.reg - k.regPrev) / k.regPrev * 100) : null, f0 = r.funnel[0]?.[1] || 1;
  const maxPl = Math.max(1, ...Object.values(r.plat as Record<string, number>)), maxH = Math.max(1, ...r.hours);
  const kopyala = async () => { const t = etiket.toLowerCase().replace(/[^a-z0-9_-]/g, ''); if (!t) return showToast('Önce bir ad yaz, ör. youtube-rozet'); await Clipboard.setStringAsync(`${SERVER}/r/${t}`); showToast(`Kopyalandı: ${SERVER.replace(/^https?:\/\//, '')}/r/${t}`); };
  return <>
    <Chips value={d.days} options={[[7, '7 gün'], [30, '30 gün'], [90, '90 gün'], [365, '1 yıl']]} onChange={v => degis({ ...d, days: v })} />
    {d.src ? <Dugme t={`Kaynak: ${d.src} · filtreyi kaldır`} ic="close" on={() => degis({ ...d, src: null })} /> : <Ipucu>Aşağıdan bir kaynağa dokunursan her şey o kaynağa göre süzülür. {sayi(r.total)} toplam hesap · {k.online} çevrimiçi</Ipucu>}
    <Sayilar list={[
      { l: `Yeni kayıt (${r.days} gün)`, v: sayi(k.reg), s: delta === null ? undefined : `${delta >= 0 ? '▲' : '▼'} %${Math.abs(delta)} önceki döneme göre`, c: C.accent },
      { l: 'Bugün giren', v: sayi(k.dau), s: `haftalık ${k.wau} · aylık ${k.mau}` },
      { l: 'Ertesi gün geri geldi', v: P(k.back1), s: `${k.back1n} kişiden` },
      { l: 'İlk hafta içinde döndü', v: P(k.back7), s: `${k.back7n} kişiden` },
      { l: '3+ farklı gün geldi', v: P(k.d3) },
      { l: 'Mesaj attı', v: P(k.msg) },
      { l: 'Sesliye girdi', v: P(k.voice) },
      { l: 'Beta rozeti', v: `${r.beta.used}/${r.beta.cap}`, s: r.beta.on ? 'kapalı beta açık' : 'kayıt herkese açık' },
    ]} />
    <Grafik seri={r.series} k="reg" baslik="Günlük yeni kayıt" />
    <Grafik seri={r.series} k="act" baslik="Günlük aktif kişi" />
    <Baslik>Huni · kayıt olanların yüzde kaçı her adıma geldi</Baslik>
    <Kart>{r.funnel.map(([t, n, base]: [string, number, number]) => { const pc = Math.round(n / (base || f0) * 100); return (
      <View key={t} style={{ gap: 4 }}><View style={{ flexDirection: 'row' }}><T style={{ flex: 1, fontSize: 13.5 }}>{t}</T><T style={{ fontSize: 13, fontFamily: F.black }}>{n} · %{pc}</T></View><Cubuk oran={pc} /></View>); })}</Kart>
    <Baslik>{`Nereden geldiler · son ${r.days} gün`}</Baslik>
    {!r.srcRows.length ? <Empty text="Bu dönemde kayıt yok" /> : <Section>
      {r.srcRows.map((x: any, i: number) => <Row key={x.k} title={`${x.k} · ${x.n} kayıt`} last={i === r.srcRows.length - 1} onPress={() => degis({ ...d, src: d.src === x.k ? null : x.k })}
        sub={`mesaj ${P(x.msg)} · ses ${P(x.voice)} · ertesi gün ${P(x.back1)} · ilk hafta ${P(x.back7)} · 3+ gün ${P(x.d3)} · ort. sv ${x.lvl}${x.det?.length ? '\n' + x.det.map(([a, b]: [string, number]) => `${a} (${b})`).join(' · ') : ''}`} />)}
    </Section>}
    <Kart>
      <T style={{ fontFamily: F.heavy }}>İzlenen link oluştur</T>
      <Ipucu>Video açıklamasına ya da reklama bu linki koy, gelenler tabloda ayrı satır olarak görünür. İlk kelime kaynak, gerisi kampanya: youtube-rozet → kaynak “youtube”, kampanya “rozet”.</Ipucu>
      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}><T style={{ color: C.muted, fontSize: 13 }}>/r/</T><Kutu value={etiket} onChangeText={setEtiket} placeholder="youtube-rozet" autoCapitalize="none" maxLength={50} style={{ flex: 1 }} /><Dugme t="Kopyala" on={kopyala} /></View>
    </Kart>
    <Baslik>Haftalık gruplar · sonraki haftalarda tekrar gelen</Baslik>
    {!r.cohorts.length ? <Ipucu>Henüz yeterli veri yok.</Ipucu> : (
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View style={{ borderRadius: 14, backgroundColor: C.card, padding: 8 }}>
          <View style={{ flexDirection: 'row' }}>{['Hafta', 'Kişi', '1.', '2.', '3.', '4.'].map(h => <T key={h} style={{ width: h === 'Hafta' ? 86 : 54, fontSize: 11.5, color: C.faint, fontFamily: F.black, padding: 4 }}>{h}</T>)}</View>
          {r.cohorts.map((c: any) => (
            <View key={c.from} style={{ flexDirection: 'row' }}>
              <T style={{ width: 86, fontSize: 12.5, padding: 4 }}>{new Date(c.from).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' })}</T>
              <T style={{ width: 54, fontSize: 12.5, padding: 4 }}>{c.n}</T>
              {c.w.map((v: number | null, i: number) => <T key={i} style={{ width: 54, fontSize: 12.5, padding: 4, borderRadius: 6, backgroundColor: v === null ? 'transparent' : `rgba(212,255,0,${(v * 0.0055).toFixed(2)})`, color: v === null ? C.faint : C.ink }}>{v === null ? '—' : '%' + v}</T>)}
            </View>
          ))}
        </View>
      </ScrollView>
    )}
    <Baslik>Hangi cihazdan</Baslik>
    <Kart>{Object.entries(r.plat as Record<string, number>).sort((a, b) => b[1] - a[1]).map(([p, n]) => (
      <View key={p} style={{ gap: 4 }}><View style={{ flexDirection: 'row' }}><T style={{ flex: 1, fontSize: 13.5 }}>{PLAT_TR[p] || p}</T><T style={{ fontSize: 13, fontFamily: F.black }}>{n} · %{Math.round(n / (k.reg || 1) * 100)}</T></View><Cubuk oran={n / maxPl * 100} /></View>
    ))}</Kart>
    <Kart>
      <T style={{ fontFamily: F.heavy }}>Kayıt saatleri (Türkiye saati)</T>
      <View style={{ height: 80, flexDirection: 'row', alignItems: 'flex-end', gap: 2 }}>
        {r.hours.map((n: number, h: number) => <View key={h} style={{ flex: 1, height: `${Math.max(n ? 4 : 0, n / maxH * 100)}%`, borderRadius: 2, backgroundColor: C.accent }} />)}
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>{[0, 6, 12, 18, 23].map(h => <T key={h} style={{ fontSize: 11, color: C.faint }}>{h}</T>)}</View>
    </Kart>
    <Baslik>{`Kayıt olanlar · son ${r.days} gün`}</Baslik>
    <Kutu value={d.q} onChangeText={q => setD({ ...d, q })} placeholder="İsim ya da kaynak ara" autoCapitalize="none" />
    <Chips value={d.sort} options={[['at', 'En yeni'], ['days', 'En çok gün'], ['msgs', 'En çok mesaj'], ['vmin', 'En çok seste'], ['lvl', 'Seviye']]} onChange={v => setD({ ...d, sort: v })} />
    {!kisiler.length ? <Empty text="Kimse yok" /> : <Section>
      {kisiler.slice(0, 80).map((p: any, i: number, a: any[]) => <Row key={p.name} left={<Avatar name={p.name} size={32} />} title={p.name} last={i === a.length - 1} onPress={() => kisiAc(p.name)}
        sub={`${fmtAgo(p.at)} · ${p.src}${p.det ? ' (' + p.det + ')' : ''} · ${PLAT_TR[p.plat] || '—'} · ${p.days} gün · ${p.msgs} mesaj · ${p.vmin} dk ses · Sv ${p.lvl} · ${p.on ? 'şimdi çevrimiçi' : p.seen ? fmtAgo(p.seen) : '—'}`} />)}
    </Section>}
  </>;
}
