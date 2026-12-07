// Yönetim › Topluluk ve botlar: Bot geliştirici başvuruları, botlar (doğrulama), sunucu rozetleri
import { useEffect, useState } from 'react';
import { Linking, View } from 'react-native';
import { router } from 'expo-router';
import { ask, openDM } from '@/lib/kanka';
import { C, F } from '@/lib/theme';
import { onayla, tarih, yap } from '@/lib/yonetim';
import { Empty, ToggleRow, Section } from '../AdminUI';
import { T } from '../ui';
import { Avatar } from '../Avatar';
import { KaydirSatir, KaydirIpucu } from '../KaydirSatir';
import { Baslik, Cubuk, Dugme, Dugmeler, Durum, Ipucu, Kart, Kutu, Yukleniyor } from './parcalar';
import { kisiAc } from './operasyon';

const DEV_EXP: Record<string, string> = { yok: 'Hiç bot yazmadım', az: 'Birkaç tane yazdım', cok: 'Çok yazdım, yayında botum var' };
const ST: Record<string, [string, string]> = { pending: ['Bekliyor', '#f6c445'], accepted: ['Kabul', '#4cc38a'], rejected: ['Olmadı', '#e5484d'] };
const mesaj = async (n: string) => { const r = await openDM(n); if (r.id) router.push({ pathname: '/kanal/[id]', params: { id: r.id } }); };
const KV = ({ l, v, link }: { l: string; v?: string | number | null; link?: boolean }) => v === undefined || v === null || v === '' ? null : (
  <View style={{ flexDirection: 'row', gap: 8 }}>
    <T style={{ width: 82, fontSize: 12.5, color: C.faint }}>{l}</T>
    <T style={{ flex: 1, fontSize: 13, color: link ? '#7cc4ff' : C.ink2, fontFamily: F.bold }} onPress={link ? () => Linking.openURL(String(v)) : undefined} selectable>{String(v)}</T>
  </View>
);

// ---------- Bot geliştirici başvuruları ----------
export function Gelistiriciler() {
  const [r, setR] = useState<any>(null), [err, setErr] = useState(''), [not, setNot] = useState<Record<string, string>>({});
  const yukle = () => ask('adminDevApps', {}).then(x => (x?.error ? setErr(x.error) : setR(x)));
  useEffect(() => { yukle(); }, []);
  if (!r) return <Yukleniyor hata={err} />;
  const karar = async (n: string, status: string) => {
    const x = await yap('adminDevDecide', { name: n, status, note: not[n] || '' }, status === 'accepted' ? `${n} kabul edildi, Kanka Bot DM attı` : status === 'rejected' ? 'Başvuru reddedildi' : 'Beklemeye alındı');
    if (x) yukle();
  };
  const reddet = (n: string) => onayla('Başvuruyu reddet', `${n} kullanıcısının başvurusu reddedilsin mi? Kendisine kibar bir bildirim gider.`, 'Reddet', () => karar(n, 'rejected'));
  const rozet = (n: string, on: boolean) => onayla(on ? 'Rozet ver' : 'Rozeti geri al', on ? `${n} kişisine bot geliştirici rozeti verilsin mi? Kanka Bot tebrik mesajı atar.` : `${n} kişisinin bot geliştirici rozeti geri alınsın mı?`, on ? 'Ver' : 'Geri al', async () => { if (await yap('adminDevBadge', { name: n, on }, 'Tamam')) yukle(); }, !on);
  const pend = r.list.filter((a: any) => a.status === 'pending').length;
  return <>
    <Section hint={`${r.list.length} başvuru · ${pend} bekliyor · ${r.list.filter((a: any) => a.status === 'accepted').length} kabul`}>
      <ToggleRow title="Başvurular açık" sub="Kapatırsan yeni başvuru alınmaz" value={!!r.open} last onChange={async v => { if (await yap('adminDevOpen', { open: v }, v ? 'Başvurular açıldı' : 'Başvurular kapatıldı')) setR({ ...r, open: v }); }} />
    </Section>
    {pend > 0 && <KaydirIpucu text="Bekleyen başvuruda sağa kaydır: kabul · sola kaydır: reddet" />}
    {!r.list.length ? <Empty text="Henüz başvuru yok." /> : r.list.map((a: any) => {
      const [st, c] = ST[a.status] || ST.pending, bek = a.status === 'pending';
      return (
        <KaydirSatir key={a.name} sag={bek ? { t: 'Kabul et', ic: 'check', c: '#16a34a', on: () => karar(a.name, 'accepted') } : null} sol={bek ? { t: 'Reddet', ic: 'close', c: C.danger, on: () => reddet(a.name) } : null}>
          <Kart renk={c} style={{ backgroundColor: 'transparent' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Avatar name={a.name} size={38} status />
              <View style={{ flex: 1 }}><T style={{ fontFamily: F.black }} onPress={() => kisiAc(a.name)}>{a.name}</T><T style={{ fontSize: 12, color: C.muted }}>Sv {a.level} · {tarih(a.at, true)}</T></View>
              <Durum c={c} t={st} />
            </View>
            <KV l="Diller" v={a.langs?.join(', ')} /><KV l="Deneyim" v={DEV_EXP[a.exp] || a.exp} /><KV l="Zaman" v={a.hours ? `${a.hours} saat/hafta` : null} /><KV l="Proje" v={a.link} link /><KV l="İletişim" v={a.contact} />
            {!!a.idea && <T style={{ fontSize: 13.5, lineHeight: 19, color: C.ink2 }}>{a.idea}</T>}
            {a.status === 'accepted' && <View style={{ gap: 6 }}>
              <Ipucu>{a.earned ? '🛠️ Rozet aldı' : 'Aday'} · #bot-gelistirici’de {a.inCh} mesaj</Ipucu>
              <T style={{ fontSize: 12 }}>Sunucu {a.stats?.servers || 0}/{r.goal.servers}</T><Cubuk oran={(a.stats?.servers || 0) / r.goal.servers * 100} />
              <T style={{ fontSize: 12 }}>Komut {a.stats?.cmds || 0}/{r.goal.cmds}</T><Cubuk oran={(a.stats?.cmds || 0) / r.goal.cmds * 100} />
            </View>}
            {bek && <Kutu value={not[a.name] || ''} onChangeText={t => setNot(o => ({ ...o, [a.name]: t }))} placeholder="Kişiye not (isteğe bağlı, Kanka Bot mesajında görünür)" maxLength={300} />}
            <Dugmeler>
              {a.status !== 'accepted' && <Dugme t="Kabul et" ic="check" tur="ok" on={() => karar(a.name, 'accepted')} />}
              {a.status !== 'rejected' && <Dugme t="Reddet" on={() => reddet(a.name)} />}
              {a.status !== 'pending' && <Dugme t="Beklemeye al" on={() => karar(a.name, 'pending')} />}
              {a.status === 'accepted' && <Dugme t={a.earned ? 'Rozeti geri al' : '🛠️ Rozeti elle ver'} on={() => rozet(a.name, !a.earned)} />}
              <Dugme t="Mesaj" ic="chat" on={() => mesaj(a.name)} />
            </Dugmeler>
            {!!a.by && <Ipucu>{a.by} karar verdi</Ipucu>}
          </Kart>
        </KaydirSatir>
      );
    })}
  </>;
}

// ---------- Botlar ----------
export function Botlar() {
  const [r, setR] = useState<any>(null), [err, setErr] = useState(''), [not, setNot] = useState('');
  const yukle = () => ask('adminApps', {}).then(x => (x?.error ? setErr(x.error) : setR(x)));
  useEffect(() => { yukle(); }, []);
  if (!r) return <Yukleniyor hata={err} />;
  const go = async (id: string, act: string) => {
    const x = await yap('adminAppAct', { id, action: act === 'verifyc' ? 'verify' : act === 'nocontent' ? 'content' : act, contentOk: act === 'verifyc' || act === 'content', note: not }, 'Yapıldı');
    if (x) { setNot(''); yukle(); }
  };
  const sor = (a: any, act: string) => {
    if (act === 'verify' && a.icerikIstiyor) return onayla('İçerik izni olmadan doğrula', `${a.gorunenAd} şu an mesaj içeriğini kullanıyor. Sadece "Doğrula" dersen normal mesajların yazısını göremez. Yine de doğrulansın mı?`, 'Doğrula', () => go(a.id, act), false);
    if (act === 'kill' || act === 'reject' || act === 'nocontent') return onayla(act === 'nocontent' ? 'İçerik iznini kaldır' : act === 'kill' ? 'Botu durdur' : 'Doğrulamayı reddet', `Yukarıdaki sebep kutusuna yazdığın not geliştiriciye Kanka Bot DM'iyle iletilir.${act === 'kill' ? '' : ' (Not isteğe bağlı.)'}`, 'Evet', () => go(a.id, act));
    go(a.id, act);
  };
  const pend = r.apps.filter((a: any) => a.dogrulama?.status === 'pending');
  return <>
    <Ipucu>Doğrulanmamış botlar en fazla {r.esik} farklı kişiye ulaşabilir. Doğrulanan bot sınırsız büyür; mesaj içeriği iznini ayrıca verirsin. Durdurulan bot hiçbir yerde çalışmaz.</Ipucu>
    <Kutu value={not} onChangeText={setNot} placeholder="Sebep (durdurma, ret, izin kaldırma için; geliştiriciye gider)" maxLength={300} />
    {pend.length > 0 && <Baslik>{`Doğrulama bekleyenler (${pend.length})`}</Baslik>}
    {!r.apps.length ? <Empty text="Henüz bot yok." /> : [...pend, ...r.apps.filter((a: any) => a.dogrulama?.status !== 'pending')].map((a: any) => (
      <Kart key={a.id} renk={a.dogrulama?.status === 'pending' ? '#f6c445' : a.kapali ? C.danger : undefined}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Avatar name={a.ad} size={38} />
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}><T style={{ fontFamily: F.black }}>{a.gorunenAd}</T><Durum c={a.dogrulandi ? C.online : C.muted} t={a.dogrulandi ? '✓ BOT' : 'BOT'} />{a.kapali && <Durum c={C.danger} t="DURDURULDU" />}</View>
            <T style={{ fontSize: 12, color: C.muted }}>Sahibi {a.sahip} (Sv {a.sahipSeviye}) · {a.sunucular.length} sunucu · {a.erisim} kişi · {a.istatistik.komutToplam} komut · {a.cevrimici ? 'bağlı' : 'bağlı değil'}</T>
          </View>
        </View>
        {a.dogrulandi && <T style={{ fontSize: 12.5, color: a.icerikIzni ? C.online : '#f87171' }}>Mesaj içeriği: {a.icerikIzni ? 'açık' : 'kapalı'}</T>}
        {a.icerikIstiyor && <T style={{ fontSize: 12.5, fontFamily: F.bold, color: '#ffc04d' }}>İçerik niyetiyle bağlanıyor</T>}
        {!!a.aciklama && <T style={{ fontSize: 13, color: C.ink2 }}>{a.aciklama}</T>}
        {a.dogrulama?.status === 'pending' && <View style={{ padding: 10, borderRadius: 10, backgroundColor: C.field, gap: 4 }}>
          <T style={{ fontFamily: F.heavy }}>Doğrulama isteği</T><T style={{ fontSize: 13 }}>{a.dogrulama.why}</T>
          {a.dogrulama.needContent && <T style={{ fontSize: 13 }}><T style={{ fontFamily: F.heavy, fontSize: 13 }}>Mesaj içeriği istiyor: </T>{a.dogrulama.contentWhy || '(sebep yazmamış)'}</T>}
        </View>}
        <Dugmeler>
          {!a.dogrulandi ? <>
            <Dugme t="Doğrula" ic="check" tur="ok" on={() => sor(a, 'verify')} />
            <Dugme t="Doğrula + içerik izni" ic="check" tur="ok" on={() => sor(a, 'verifyc')} />
            {a.dogrulama?.status === 'pending' && <Dugme t="Reddet" on={() => sor(a, 'reject')} />}
          </> : <>
            {a.icerikIzni ? <Dugme t="İçerik iznini kaldır" on={() => sor(a, 'nocontent')} /> : <Dugme t="Mesaj içeriği izni ver" tur="ok" on={() => sor(a, 'content')} />}
            <Dugme t="Doğrulamayı kaldır" on={() => sor(a, 'unverify')} />
          </>}
          {a.kapali ? <Dugme t="Yeniden aç" tur="ok" on={() => sor(a, 'unkill')} /> : <Dugme t="Durdur" ic="lock" tur="danger" on={() => sor(a, 'kill')} />}
        </Dugmeler>
      </Kart>
    ))}
  </>;
}

// ---------- Sunucu rozetleri (doğrulanmış / partner başvuruları) ----------
const ROZET_T: Record<string, string> = { dogrulanmis: 'Doğrulanmış', partner: 'Partner' };
export function Rozetler() {
  const [r, setR] = useState<any>(null), [err, setErr] = useState(''), [not, setNot] = useState('');
  const yukle = () => ask('adminSrvApps', {}).then(x => (x?.error ? setErr(x.error) : setR(x)));
  useEffect(() => { yukle(); }, []);
  if (!r) return <Yukleniyor hata={err} />;
  const karar = async (a: any, status: string) => { if (await yap('adminSrvDecide', { serverId: a.serverId, type: a.type, status, note: status === 'rejected' ? not : '' }, status === 'accepted' ? 'Rozet verildi' : 'Başvuru reddedildi')) { setNot(''); yukle(); } };
  const bek = r.list.filter((a: any) => a.status === 'pending').length;
  return <>
    <Ipucu>{r.list.length} başvuru · {bek} bekliyor. Doğrulanmış: bağlantıdaki resmi hesabın açıklamasında doğrulama kodu var mı bak. Partner: sunucuya girip aktifliğine ve kurallarına bak.</Ipucu>
    {r.canDecide && bek > 0 && <>
      <Kutu value={not} onChangeText={setNot} placeholder="Reddederken sahibine iletilecek kısa sebep (isteğe bağlı)" maxLength={200} />
      <KaydirIpucu text="Bekleyen başvuruda sağa kaydır: rozeti ver · sola kaydır: reddet" />
    </>}
    {!r.list.length ? <Empty text="Henüz başvuru yok." /> : r.list.map((a: any) => {
      const [st, c] = ST[a.status] || ST.pending, ok = r.canDecide && a.status === 'pending';
      return (
        <KaydirSatir key={a.serverId + a.type} sag={ok ? { t: 'Rozeti ver', ic: 'check', c: '#16a34a', on: () => karar(a, 'accepted') } : null} sol={ok ? { t: 'Reddet', ic: 'close', c: C.danger, on: () => karar(a, 'rejected') } : null}>
          <Kart renk={c} style={{ backgroundColor: 'transparent' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <T style={{ flex: 1, fontFamily: F.black }}>{a.name} · {ROZET_T[a.type] || a.type}</T><Durum c={c} t={st} />
            </View>
            <T style={{ fontSize: 12, color: C.muted }}>sahibi @{a.owner} · {tarih(a.at, true)}</T>
            <KV l="Üye" v={a.now?.members} /><KV l="Yaş" v={a.now ? `${a.now.days} gün` : null} />{a.type === 'dogrulanmis' && <KV l="Kod" v={a.code} />}<KV l="Bağlantı" v={a.link} link />
            {!!a.about && <T style={{ fontSize: 13.5, color: C.ink2 }}>{a.about}</T>}
            {ok ? <Dugmeler><Dugme t="Rozeti ver" ic="check" tur="ok" on={() => karar(a, 'accepted')} /><Dugme t="Reddet" on={() => karar(a, 'rejected')} /><Dugme t="Sahibine yaz" ic="chat" on={() => mesaj(a.owner)} /></Dugmeler>
              : a.decidedBy ? <Ipucu>{a.decidedBy} karar verdi</Ipucu> : !r.canDecide ? <Ipucu>Karar Kurucu ve Yöneticilerde</Ipucu> : null}
          </Kart>
        </KaydirSatir>
      );
    })}
  </>;
}
