// Yönetim › Sistem ve altyapı: güvenlik olayları, yedekler, e-posta, mobil bildirim ve servis anahtarları, GIF
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { ask, showToast } from '@/lib/kanka';
import { fmtAgo } from '@/lib/admin';
import { C, F } from '@/lib/theme';
import { onayla, tarih, yap } from '@/lib/yonetim';
import { Chips, Empty, Row, Section, ToggleRow } from '../AdminUI';
import { T } from '../ui';
import { Baslik, Cubuk, Dugme, Dugmeler, Ipucu, Kart, Kutu, Yukleniyor } from './parcalar';

const Durum = ({ ok, kotu, baslik, alt }: { ok?: boolean; kotu?: boolean; baslik: string; alt?: string }) => (
  <Kart renk={ok ? C.online : kotu ? C.danger : '#ffc04d'}>
    <T style={{ fontFamily: F.black, color: ok ? C.online : kotu ? '#f87171' : '#ffc04d' }}>{baslik}</T>
    {!!alt && <T style={{ fontSize: 13, color: C.muted }}>{alt}</T>}
  </Kart>
);
const kb = (n: number) => (n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB');

// ---------- Güvenlik ----------
const OLAY: Record<string, [string, string]> = {
  'davet-tahmini': ['Davet kodu tahmini', 'Kısa sürede çok sayıda geçersiz davet kodu denendi; 1 saat engellendi.'],
  'giris-denemesi': ['Toplu giriş denemesi', 'Aynı bağlantıdan çok sayıda hatalı şifre denendi; 15 dakika engellendi.'],
  'istek-seli': ['İstek seli', 'Bir bağlantı olağandışı hızda istek gönderdi; bağlantısı kesildi.'],
};
export function Guvenlik() {
  const [r, setR] = useState<any>(null), [err, setErr] = useState('');
  useEffect(() => { ask('adminSec').then(x => (x?.error ? setErr(x.error) : setR(x))); }, []);
  if (!r) return <Yukleniyor hata={err} />;
  return <>
    <Ipucu>Kanka davet kodlarını tahmin etmeye, şifre denemeye ya da sunucuyu boğmaya çalışanları kendiliğinden yavaşlatıyor ve engelliyor. Bir şey yapman gerekmez; aynı kişi sık çıkıyorsa Kullanıcılar’dan yasaklayabilirsin.</Ipucu>
    {!r.log.length ? <Durum ok baslik="Şüpheli bir olay yok" alt="Kimse davet kodu tahmin etmeye ya da şifre denemeye çalışmadı." /> : <Section>
      {r.log.map((x: any, i: number) => <Row key={i} title={`${OLAY[x.kind]?.[0] || x.kind}${x.n > 1 ? ` · ${x.n} kez` : ''}`} sub={`${x.who} · ${x.detail || OLAY[x.kind]?.[1] || ''} · ${fmtAgo(x.at)}`} last={i === r.log.length - 1} />)}
    </Section>}
  </>;
}

// ---------- Yedekler ----------
export function Yedekler() {
  const [r, setR] = useState<any>(null), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  const al = (o: object = {}) => ask('adminBackup', o).then(x => (x?.error ? setErr(x.error) : setR({ ...x, _now: Date.now() })));
  useEffect(() => { al(); }, []);
  if (!r) return <Yukleniyor hata={err} />;
  const L = r.log || {}, desk = L.desktop, taze = desk && r._now - desk.at < 36 * 3600e3;
  return <>
    {!!r.recovered && <Durum kotu baslik="Veri yedekten kurtarıldı" alt={`Sunucu son açılışta veritabanını okuyamadı ve ${r.recovered} kopyasından devam etti. Bozuk dosya sunucuda saklandı.`} />}
    <Ipucu>Veritabanı her değişiklikte güvenli şekilde yazılıyor ve her gün sıkıştırılmış bir kopyası alınıyor (son 14 gün). Kopyaların sunucu dışında da durması gerekiyor:</Ipucu>
    <Section>
      <Row icon={taze ? 'check' : 'clock'} iconColor={taze ? C.online : desk ? C.danger : undefined} title="Bilgisayarına otomatik indirme" sub={taze ? `Son: ${fmtAgo(desk.at)} · Belgeler › Kanka Yedekleri` : 'Masaüstü uygulamasını yönetici hesabıyla açınca her gün kendiliğinden indirir'} />
      <Row icon={r.mailOn && r.mailReady && L.mail?.ok ? 'check' : 'mail'} iconColor={r.mailOn && r.mailReady ? (L.mail ? (L.mail.ok ? C.online : C.danger) : undefined) : undefined} title="E-postana günlük kopya"
        sub={!r.mailOn ? 'Kapalı' : !r.mailReady ? 'E-posta ayarı çalışınca başlar (E-posta bölümü)' : L.mail ? `Son: ${fmtAgo(L.mail.at)} · ${L.mail.to}${L.mail.parts ? ` · ${L.mail.parts} parça` : ''}${L.mail.ok ? '' : ' · ' + (L.mail.note || 'gönderilemedi')}` : 'Bir sonraki günlük yedekte gönderilecek'} />
      <ToggleRow title="Günlük yedeği e-postama da gönder" value={!!r.mailOn} onChange={v => al({ mail: v })} last />
    </Section>
    <Dugme t="Şimdi yedekle" ic="down" tur="primary" busy={busy} on={async () => { setBusy(true); const x = await yap('adminBackup', { now: true }, 'Yedek sunucuda alındı'); setBusy(false); if (x) al(); }} />
    <Section title="Sunucudaki yedekler" hint="İndirmek için bilgisayardan Yönetim › Yedekler'i kullan.">
      {!r.list.length ? <Empty text="Henüz yedek yok." /> : r.list.map((x: any, i: number) => <Row key={x.name} title={x.name.slice(5, 15)} sub={`${kb(x.size)}${x.name.endsWith('.gz') ? '' : ' · eski biçim'}`} last={i === r.list.length - 1} />)}
    </Section>
  </>;
}

// ---------- E-posta ----------
export function Eposta() {
  const [r, setR] = useState<any>(null), [err, setErr] = useState('');
  const [user, setUser] = useState(''), [pass, setPass] = useState(''), [url, setUrl] = useState(''), [busy, setBusy] = useState<string | null>(null);
  const [b, setB] = useState<any>(null), [cnt, setCnt] = useState<any>(null);
  const [f, setF] = useState({ subject: '', title: '', body: '', btn: '', url: '', aud: '', hero: 'genel' });
  const yukle = () => ask('adminMail', {}).then(x => { if (x?.error) return setErr(x.error); setR(x); setUser(x.cfg?.user || 'kankahq1@gmail.com'); setUrl(x.cfg?.url && !/sslip/.test(x.cfg.url) ? x.cfg.url : 'https://kankahq.com'); });
  const toplu = () => ask('adminBulk', {}).then(x => { setB(x); ask('adminBulk', { act: 'count' }).then(setCnt); if (x?.aud) setF(o => (o.aud ? o : { ...o, aud: Object.keys(x.aud)[0] || '' })); });
  useEffect(() => { yukle(); toplu(); }, []);
  useEffect(() => { if (!b?.job || b.job.done) return; const t = setInterval(toplu, 10000); return () => clearInterval(t); }, [b?.job]);
  if (!r) return <Yukleniyor hata={err} />;
  const h = r.health, c = r.cfg || {}, j = b?.job, run = j && !j.done;
  const kaydet = async () => { setBusy('save'); const x = await yap('adminMail', { set: { user, pass, url, host: c.host || '', port: c.port || 465 } }, 'Kaydedildi'); setBusy(null); if (x) { setPass(''); yukle(); } };
  const test = async () => { setBusy('test'); const x = await ask('adminMail', { test: true }); setBusy(null); showToast(x?.error || `Test e-postası ${x.to} adresine gönderildi 🎉`); yukle(); };
  const bTest = async () => { setBusy('btest'); const x = await ask('adminBulk', { act: 'test', ...f }); setBusy(null); showToast(x?.error || `Test e-postası ${x.to} adresine gitti, gelen kutuna bak`); };
  const bStart = () => { const n = cnt?.counts?.[f.aud] ?? 0; onayla('Toplu gönderim', `"${f.subject}" konulu e-posta ${n} kişiye gidecek. Günde en fazla ${b.day} tane gittiği için ${Math.max(1, Math.ceil(n / b.day))} günde biter; gidenler geri alınamaz. Kendine test gönderdin mi?`, 'Başlat', async () => { if (await yap('adminBulk', { act: 'start', ...f }, 'Gönderim başladı')) toplu(); }); };
  return <>
    <Durum ok={r.ready} kotu={r.failed} baslik={r.ready ? 'E-posta hazır' : r.failed ? 'E-posta çalışmıyor' : r.unverified ? 'Test edilmedi' : 'E-posta kurulmadı'} alt={r.ready ? `${c.user} üzerinden gönderiliyor` : r.failed ? 'Gmail son denemede şifreyi kabul etmedi. Yeni uygulama şifresi oluşturup aşağıya yapıştır.' : undefined} />
    {h && <Kart>
      <T style={{ fontSize: 13.5 }}>Son başarılı gönderim: <T style={{ fontFamily: F.black, fontSize: 13.5 }}>{tarih(h.lastOk, true)}</T></T>
      <T style={{ fontSize: 13.5 }}>E-postası olmayan hesap: <T style={{ fontFamily: F.black, fontSize: 13.5 }}>{h.noMail} / {h.total}</T></T>
      {!!h.lastErr && <T style={{ fontSize: 13, color: '#f87171' }}>Son hata ({tarih(h.lastErrAt, true)}): {h.lastErr}</T>}
    </Kart>}
    {!!h?.log?.length && <Section title="Son gönderimler">{h.log.slice(0, 15).map((x: any, i: number, a: any[]) => <Row key={i} icon={x.ok ? 'check' : 'close'} iconColor={x.ok ? C.online : C.danger} title={`${x.kind} → ${x.to}`} sub={`${tarih(x.at, true)} · ${x.ok ? 'gönderildi' : x.err || 'hata'}`} last={i === a.length - 1} />)}</Section>}
    <Kart>
      <T style={{ fontFamily: F.heavy }}>Gmail ayarı</T>
      <Ipucu>Gmail hesabında 2 adımlı doğrulamayı aç, myaccount.google.com/apppasswords adresinde “Kanka” adıyla 16 harflik uygulama şifresi oluştur ve buraya kendin yapıştır.</Ipucu>
      <Kutu value={user} onChangeText={setUser} placeholder="Gönderen Gmail adresi" autoCapitalize="none" keyboardType="email-address" />
      <Kutu value={pass} onChangeText={setPass} placeholder={c.hasPass ? '•••• kayıtlı (değiştirmek için yaz)' : 'Uygulama şifresi'} secureTextEntry autoCapitalize="none" />
      <Kutu value={url} onChangeText={setUrl} placeholder="Site adresi (e-postadaki linkler)" autoCapitalize="none" />
      <Dugmeler><Dugme t="Kaydet" tur="primary" busy={busy === 'save'} on={kaydet} /><Dugme t="Test e-postası" ic="send" busy={busy === 'test'} on={test} /></Dugmeler>
    </Kart>
    <Baslik>Toplu duyuru e-postası</Baslik>
    {!b ? <Yukleniyor /> : b.error ? <Ipucu>{b.error}</Ipucu> : <>
      <Ipucu>E-postalar tek tek, {Math.round((b.gap || 15000) / 1000)} saniye arayla ve günde en fazla {b.day} tane gider. Her e-postanın altında “duyurulardan çık” linki olur; çıkanlar ({cnt?.off || 0} kişi) atlanır.</Ipucu>
      {j && <Kart renk={run ? (j.paused ? '#ffc04d' : C.accent) : C.online}>
        <T style={{ fontFamily: F.black }}>{run ? (j.paused ? '⏸ Durduruldu' : '📤 Gönderiliyor') : '✅ Bitti'} · {j.subject}</T>
        <Cubuk oran={j.total ? (j.sent + j.fail + j.skip) / j.total * 100 : 0} />
        <T style={{ fontSize: 13, color: C.muted }}>{j.sent} gönderildi · {j.fail} hata · {j.skip} atlandı · {j.left} kaldı / {j.total}{run ? ` · bugün ${j.today}/${b.day}` : ''}</T>
        <Ipucu>{j.by} · {tarih(j.at, true)}{j.done ? ' → ' + tarih(j.done, true) : ''}</Ipucu>
        {run && <Dugmeler><Dugme t={j.paused ? 'Devam ettir' : 'Durdur'} on={() => ask('adminBulk', { act: j.paused ? 'resume' : 'stop' }).then(toplu)} /><Dugme t="İptal et" tur="danger" on={() => onayla('Gönderimi iptal et', 'Kalan kişilere gönderilmeyecek.', 'İptal et', () => ask('adminBulk', { act: 'cancel' }).then(toplu))} /></Dugmeler>}
      </Kart>}
      {!run && <Kart>
        <Kutu value={f.subject} onChangeText={t => setF({ ...f, subject: t })} placeholder="Konu" maxLength={120} />
        <Kutu value={f.title} onChangeText={t => setF({ ...f, title: t })} placeholder="Başlık (e-postanın içinde)" maxLength={120} />
        <Kutu value={f.body} onChangeText={t => setF({ ...f, body: t })} placeholder="Metin · **kalın** · {ad} = kullanıcı adı" multiline maxLength={4000} style={{ minHeight: 140, textAlignVertical: 'top' }} />
        <View style={{ flexDirection: 'row', gap: 8 }}><Kutu value={f.btn} onChangeText={t => setF({ ...f, btn: t })} placeholder="Buton yazısı" maxLength={40} style={{ flex: 1 }} /><Kutu value={f.url} onChangeText={t => setF({ ...f, url: t })} placeholder="https://" autoCapitalize="none" style={{ flex: 1 }} /></View>
        <T style={{ fontSize: 12.5, color: C.muted }}>Kapak görseli</T>
        <Chips value={f.hero} options={[...Object.entries((b.heroes || {}) as Record<string, string>).filter(([k]) => k !== 'guvenlik' && k !== 'davet'), ['', 'Görselsiz']] as [string, string][]} onChange={v => setF({ ...f, hero: v })} />
        <T style={{ fontSize: 12.5, color: C.muted }}>Kime</T>
        <Chips value={f.aud} options={Object.entries((b.aud || {}) as Record<string, string>).map(([k, t]) => [k, `${t} (${cnt?.counts?.[k] ?? '?'})`] as [string, string])} onChange={v => setF({ ...f, aud: v })} />
        <Dugmeler><Dugme t="Kendime test gönder" ic="send" busy={busy === 'btest'} on={bTest} /><Dugme t="Gönderimi başlat" tur="primary" disabled={!f.subject.trim() || !f.body.trim()} on={bStart} /></Dugmeler>
        <Ipucu>Önizleme ve kapak görseli yükleme bilgisayardaki panelde.</Ipucu>
      </Kart>}
    </>}
  </>;
}

// ---------- Mobil bildirimler ve servis anahtarları ----------
export function Mobil() {
  const [r, setR] = useState<any>(null), [err, setErr] = useState('');
  const [teh, setTeh] = useState(''), [tes, setTes] = useState(''), [lfk, setLfk] = useState(''), [ytk, setYtk] = useState('');
  const [busy, setBusy] = useState<string | null>(null), [inceleme, setInceleme] = useState<string | null>(null);
  const yukle = () => ask('adminMobilPush', {}).then(x => (x?.error ? setErr(x.error) : setR(x)));
  useEffect(() => { yukle(); }, []);
  if (!r) return <Yukleniyor hata={err} />;
  const st = r.stats || {}, cz = r.cihaz || {};
  const gonder = async (k: string, o: object, temizle: () => void) => { setBusy(k); const x = await yap('adminMobilPush', o, 'Kaydedildi'); setBusy(null); if (x) { temizle(); yukle(); } };
  const kaldir = (k: string, ad: string) => onayla('Kaldır', `${ad} ayarı kaldırılsın mı?`, 'Kaldır', () => gonder('x' + k, { clear: k }, () => {}));
  const hesaplar = () => onayla('İnceleme hesapları', 'Yoksa kurulur, varsa şifreleri yenilenir; şifreler sadece bir kez gösterilir.', 'Hazırla', async () => {
    const x = await yap('adminReviewAccounts', {}); if (!x) return;
    const [a1, a2] = x.accounts;
    setInceleme(`DEMO ACCOUNTS (no 2FA)\n  Account 1: ${a1.name} / ${a1.password}\n  Account 2: ${a2.name} / ${a2.password}\n\nSunucu: ${x.server}`);
  }, false);
  return <>
    <Durum ok={!!r.fcm && !!r.apns} baslik={r.fcm && r.apns ? 'Android ve iPhone bildirimleri hazır' : r.fcm || r.apns ? 'Kısmen hazır' : 'Mobil bildirimler kapalı'}
      alt={`Kayıtlı telefon: ${cz.android || 0} Android · ${cz.ios || 0} iPhone · gönderilen ${st.fcm || 0} FCM, ${st.apns || 0} APNs${st.hata ? ` · ${st.hata} hata` : ''}`} />
    {!!st.sonHata && <Ipucu>Son hata ({st.sonHata.p}): {st.sonHata.msg}</Ipucu>}
    <Section title="Bildirim anahtarları" hint="Firebase hizmet hesabı, APNs .p8 ve Google Play hizmet hesabı dosyaları bilgisayardaki panelden seçilerek yüklenir.">
      <Row icon={r.fcm ? 'check' : 'close'} iconColor={r.fcm ? C.online : C.faint} title="Android · Firebase" sub={r.fcm ? `${r.fcm.project} · ${r.fcm.email}` : 'Yüklenmedi'} right={r.fcm ? <Dugme t="Kaldır" on={() => kaldir('fcm', 'Firebase')} /> : undefined} />
      <Row icon={r.apns ? 'check' : 'close'} iconColor={r.apns ? C.online : C.faint} title="iPhone · APNs" sub={r.apns ? `Key ${r.apns.keyId} · Team ${r.apns.teamId} · ${r.apns.bundle} · ${r.apns.prod ? 'yayın' : 'geliştirme'}` : 'Yüklenmedi'} right={r.apns ? <Dugme t="Kaldır" on={() => kaldir('apns', 'APNs')} /> : undefined} />
      <Row icon={r.play ? 'check' : 'close'} iconColor={r.play ? C.online : C.faint} title="Google Play satın alma" sub={r.play ? `${r.play.email} · aktif abone ${r.play.abone}` : 'Ayarlanana kadar uygulamada abone ol düğmesi görünmez'} last right={r.play ? <Dugme t="Kaldır" on={() => kaldir('play', 'Google Play')} /> : undefined} />
    </Section>
    <Baslik>Ses sunucusu (coturn)</Baslik>
    <Kart>
      {r.turnExt ? <>
        <T style={{ fontSize: 13.5 }}>Bağlı: <T style={{ fontFamily: F.black, fontSize: 13.5 }}>{r.turnExt.host}</T> · <T style={{ fontSize: 13.5, color: r.turnExt.ping?.ok ? C.online : '#f87171' }}>{r.turnExt.ping?.ok ? `ulaşılıyor (${r.turnExt.ping.ms} ms)` : `ulaşılamıyor: ${r.turnExt.ping?.error || ''}`}</T></T>
        <Dugme t="Kaldır" on={() => kaldir('turnExt', 'Ses sunucusu')} />
      </> : <Ipucu>Girilene kadar ses ana sunucudaki yedek TURN’den geçer. Ses VDS’inde vds/coturn-kur.sh çalıştır, çıkan gizli anahtarı buraya kendin yapıştır.</Ipucu>}
      <Kutu value={teh} onChangeText={setTeh} placeholder="IP (ör. 45.74.177.173)" autoCapitalize="none" keyboardType="numbers-and-punctuation" />
      <Kutu value={tes} onChangeText={setTes} placeholder="Gizli anahtar" secureTextEntry autoCapitalize="none" />
      <Dugme t="Kaydet ve dene" tur="primary" busy={busy === 'turn'} disabled={!teh.trim() || !tes.trim()} on={() => gonder('turn', { turnExt: { host: teh.trim(), secret: tes.trim() } }, () => { setTeh(''); setTes(''); })} />
    </Kart>
    <Baslik>YouTube arama (Birlikte dinle, /çal)</Baslik>
    <Kart>
      {r.youtube ? <T style={{ fontSize: 13.5 }}>Açık · bugün {r.youtube.bugun} arama YouTube’a gitti, {r.youtube.onb} önbellekten{r.youtube.kota ? ' · günlük kota doldu' : ''}{r.youtube.env ? ' · anahtar ortam değişkeninden' : ''}</T> : <Ipucu>Anahtar girilene kadar sadece link çalışır. console.cloud.google.com › YouTube Data API v3 › API anahtarı (AIza… diye başlar).</Ipucu>}
      {r.youtube && !r.youtube.env && <Dugme t="Kaldır" on={() => kaldir('youtube', 'YouTube')} />}
      <Kutu value={ytk} onChangeText={setYtk} placeholder="API anahtarı" secureTextEntry autoCapitalize="none" maxLength={39} />
      <Dugme t="Kaydet ve dene" tur="primary" busy={busy === 'yt'} disabled={!ytk.trim()} on={() => gonder('yt', { youtube: ytk.trim() }, () => setYtk(''))} />
    </Kart>
    <Baslik>Last.fm</Baslik>
    <Kart>
      {r.lastfm ? <T style={{ fontSize: 13.5 }}>Açık · bağlayan üye: {r.lastfm.bagli}{r.lastfm.env ? ' · anahtar ortam değişkeninden' : ''}</T> : <Ipucu>Anahtar girilene kadar üyeler bağlantı seçeneğini görmez.</Ipucu>}
      {r.lastfm && !r.lastfm.env && <Dugme t="Kaldır" on={() => kaldir('lastfm', 'Last.fm')} />}
      <Kutu value={lfk} onChangeText={setLfk} placeholder="API key (32 karakter)" autoCapitalize="none" maxLength={32} />
      <Dugme t="Kaydet" tur="primary" busy={busy === 'lf'} disabled={!lfk.trim()} on={() => gonder('lf', { lastfm: lfk.trim() }, () => setLfk(''))} />
    </Kart>
    <Baslik>Mağaza inceleme hesapları</Baslik>
    <Kart>
      <Ipucu>App Store ve Google Play incelemesi için iki demo hesap (appleinceleme, appleinceleme2) kurar: arkadaşlar, ortak test sunucusu, DM ve örnek mesajlar. Şifreler sadece bir kez gösterilir; tekrar basarsan yenilenir.</Ipucu>
      <Dugme t="İnceleme hesaplarını hazırla" tur="primary" on={hesaplar} />
      {!!inceleme && <View style={{ gap: 8 }}>
        <T selectable style={{ fontSize: 13, padding: 10, borderRadius: 10, backgroundColor: C.field, fontFamily: F.bold }}>{inceleme}</T>
        <Ipucu>Bu şifreler bir daha gösterilmez. App Store Connect › App Review Information › Notes’a yapıştır.</Ipucu>
        <Dugme t="Kopyala" on={() => Clipboard.setStringAsync(inceleme).then(() => showToast('Kopyalandı'))} />
      </View>}
    </Kart>
  </>;
}

// ---------- GIF ----------
export function Gif() {
  const [r, setR] = useState<any>(null), [err, setErr] = useState('');
  const [pv, setPv] = useState('klipy'), [key, setKey] = useState(''), [sonuc, setSonuc] = useState<any>(null), [busy, setBusy] = useState(false);
  const yukle = () => ask('adminGif', {}).then(x => { if (x?.error) return setErr(x.error); setR(x); setPv(x.provider === 'giphy' ? 'giphy' : 'klipy'); });
  useEffect(() => { yukle(); }, []);
  if (!r) return <Yukleniyor hata={err} />;
  const kaydet = async () => { setBusy(true); const x = await ask('adminGif', { set: { provider: pv, key } }); setBusy(false); setSonuc(x); if (!x?.error || x.count) { showToast('GIF açıldı'); setKey(''); yukle(); } };
  return <>
    <Durum ok={r.on} baslik={r.on ? 'GIF açık' : 'GIF kapalı'} alt={r.on ? `${r.provider === 'giphy' ? 'GIPHY' : 'KLIPY'} üzerinden arama yapılıyor. Anahtar sadece sunucuda durur.` : 'Anahtar girilene kadar sohbette GIF düğmesi görünmez.'} />
    <Kart>
      <Ipucu>klipy.com/developers adresinde ücretsiz hesap aç, yeni uygulama oluştur, API key’i kopyala ve buraya kendin yapıştır. Kaydederken bir deneme araması yapılır.</Ipucu>
      <Chips value={pv} options={[['klipy', 'KLIPY (önerilen)'], ['giphy', 'GIPHY']]} onChange={setPv} />
      <Kutu value={key} onChangeText={setKey} placeholder={r.hasKey ? '•••• kayıtlı (değiştirmek için yaz)' : 'API anahtarı'} secureTextEntry autoCapitalize="none" />
      <Dugmeler>
        <Dugme t="Kaydet ve dene" tur="primary" busy={busy} on={kaydet} />
        {r.on && <Dugme t="Tekrar dene" ic="search" on={() => ask('adminGif', { test: true }).then(setSonuc)} />}
        {r.on && <Dugme t="Kapat" on={() => ask('adminGif', { set: { off: true } }).then(() => { showToast('GIF kapatıldı'); yukle(); })} />}
      </Dugmeler>
      {!!sonuc && <T style={{ fontSize: 13.5, color: sonuc.error ? '#f87171' : C.online }}>{sonuc.error || `Çalışıyor, ${sonuc.count} sonuç geldi`}</T>}
    </Kart>
  </>;
}
