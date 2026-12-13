// Yönetim › Operasyon: Genel bakış, Şikayetler, Kullanıcılar, Kayıtlar, Kanka ekibi
import { useCallback, useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { ask, displayName, getState, useKanka } from '@/lib/kanka';
import { fmtAgo } from '@/lib/admin';
import { C, F } from '@/lib/theme';
import { onayla, sCan, sayi, STAFF_TR, sure, tarih, yap } from '@/lib/yonetim';
import { Section, Row, Chips, Empty } from '../AdminUI';
import { T } from '../ui';
import { Avatar } from '../Avatar';
import { KaydirSatir, KaydirIpucu } from '../KaydirSatir';
import { Baslik, Cubuk, Dugme, Dugmeler, Ipucu, Kart, Kutu, RutbeCip, Sayilar, Yukleniyor } from './parcalar';

const git = (k: string) => router.push({ pathname: '/yonetim/[bolum]', params: { bolum: k } });
export const kisiAc = (n: string) => router.push({ pathname: '/yonetim/kisi', params: { n } });

// ---------- Genel bakış ----------
export function Genel() {
  const [r, setR] = useState<any>(null), [err, setErr] = useState('');
  useEffect(() => { ask('adminStats').then(x => (x?.error ? setErr(x.error) : setR(x))); }, []);
  if (!r) return <Yukleniyor hata={err} />;
  const maxSrc = Math.max(1, ...(r.sources || []).map((x: any) => x.n || 0));
  const turnKotu = r.turn && (!!r.turn.fails24 || (r.turn.ports && r.turn.relays / r.turn.ports > 0.8));
  return <>
    <Sayilar list={[
      { l: 'Şu an çevrimiçi', v: sayi(r.online), s: `${sayi(r.users)} üyeden`, c: C.online },
      { l: 'Şu an seste', v: sayi(r.voice), s: r.turn ? `En yüksek ${r.turn.peak} ses rölesi` : 'Aktif ses odaları', c: C.online },
      { l: 'Son 24 saat mesaj', v: sayi(r.msgsToday), c: C.accent },
      { l: 'Açık şikayet', v: sayi(r.reports), s: r.reports ? 'İncelemek için dokun' : 'Bekleyen yok', c: r.reports ? '#ffc04d' : C.ink, on: () => git('sikayet') },
      { l: 'Toplam üye', v: sayi(r.users) },
      { l: '24 saatte katılan', v: '+' + sayi(r.new1), s: `7 günde +${sayi(r.new7)}`, c: C.accent },
      { l: 'Sunucular', v: sayi(r.servers) },
      { l: '30 günde uyarılan', v: sayi(r.warned), c: r.warned ? '#ffc04d' : C.ink },
      { l: 'Askıda / kapalı', v: sayi(r.banned), c: r.banned ? '#ff6b81' : C.ink, on: () => git('kullanici') },
    ]} />
    {r.turn && <Kart renk={turnKotu ? C.danger : C.online}><T style={{ fontFamily: F.heavy }}>Ses rölesi (TURN): {r.turn.relays} / {r.turn.ports} port</T><Ipucu>En yüksek {r.turn.peak}{r.turn.fails24 ? ` · son 24 saatte ${r.turn.fails24} bağlantı yer bulamadı` : ' · sorun yok'}</Ipucu></Kart>}
    <Baslik>Nereden geldiler · son 30 gün</Baslik>
    <Kart>
      {(r.sources || []).length ? r.sources.map((x: any) => {
        const pct = x.n ? Math.round(x.act / x.n * 100) : 0;
        return (
          <View key={x.k} style={{ gap: 4, paddingVertical: 4 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <T style={{ flex: 1, fontFamily: F.heavy, fontSize: 14 }} numberOfLines={1}>{x.k}{x.ad ? ' · Reklam' : ''}</T>
              <T style={{ fontSize: 12.5, color: C.muted }}>{x.n} kayıt · {x.act} aktif</T>
              {!!x.n && <T style={{ fontSize: 12.5, fontFamily: F.black, color: pct >= 55 ? C.online : pct >= 30 ? '#ffc04d' : '#ff6b81' }}>%{pct}</T>}
            </View>
            <Cubuk oran={(x.n || 0) / maxSrc * 100} renk={x.ad ? '#c084fc' : C.accent} />
          </View>
        );
      }) : <Ipucu>Henüz kaynak bilgisi olan kayıt yok.</Ipucu>}
    </Kart>
    <Section title="Yeni katılanlar">
      {(r.newest || []).map((u: any, i: number, a: any[]) => <Row key={u.name} left={<Avatar name={u.name} size={34} />} title={u.name} sub={`${fmtAgo(u.at)}${u.invitedBy ? ' · davet: ' + u.invitedBy : ''}`} last={i === a.length - 1} onPress={() => kisiAc(u.name)} />)}
    </Section>
  </>;
}

// ---------- Şikayetler (Kanka geneli) ----------
type Rep = { id: string; kind: 'msg' | 'user'; target: string; by?: string | null; reasonText?: string; note?: string; where?: string; at: number; status: string; action?: string; handledBy?: string; handledAt?: number;
  msg?: { id: string; author?: string; text?: string; image?: string | null; time: number }; context?: { id: string; author?: string; text?: string; image?: string | null; time: number }[];
  msgAlive?: boolean | null; priors?: number; urgent?: boolean; targetGone?: boolean; targetBanned?: boolean };

export function Sikayetler() {
  const me = useKanka(s => s.me), staff = useKanka(s => s.staff);
  const [status, setStatus] = useState<'open' | 'done'>('open');
  const [list, setList] = useState<Rep[] | null>(null), [err, setErr] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const yukle = useCallback(() => { ask<{ reports?: Rep[]; error?: string }>('reports', { status }).then(r => (r?.error ? setErr(r.error) : setList(r?.reports || []))); }, [status]);
  useEffect(() => { yukle(); }, [yukle]);
  const act = async (r: Rep, action: string, extra: Record<string, unknown> = {}) => {
    setBusy(r.id + action);
    const x = await yap('reportAct', { id: r.id, action, ...extra });
    setBusy(null);
    if (x) setList(l => (l || []).filter(y => y.id !== r.id));
  };
  const satir = (m: NonNullable<Rep['msg']>, hit: boolean) => (
    <View key={m.id} style={{ flexDirection: 'row', gap: 6, paddingVertical: 3, paddingHorizontal: 6, borderRadius: 8, backgroundColor: hit ? 'rgba(255,192,77,0.12)' : 'transparent' }}>
      <T style={{ fontSize: 13, fontFamily: F.black, color: C.ink2 }}>{m.author}</T>
      <T style={{ flex: 1, fontSize: 13, color: C.ink2 }} numberOfLines={hit ? 6 : 2}>{m.text || (m.image ? '🖼️ görsel' : '—')}</T>
    </View>
  );
  if (!list) return <Yukleniyor hata={err} />;
  return <>
    <Chips value={status} options={[['open', 'Açık'], ['done', 'Çözülenler']]} onChange={v => { if (v !== status) { setList(null); setStatus(v); } }} />
    {status === 'open' && list.length > 0 && <KaydirIpucu text="Sağa kaydır: sorun yok · Sola kaydır: mesajı sil ya da uyar" />}
    {!list.length ? <Empty text={status === 'open' ? 'Bekleyen şikayet yok, ortalık sakin 🎉' : 'Henüz çözülen şikayet yok.'} /> : list.map(r => {
      const hedef = r.target !== me && !r.targetGone;
      const solE = status !== 'open' ? null : r.kind === 'msg' && r.msgAlive ? { t: 'Mesajı sil', ic: 'trash', c: C.danger, on: () => act(r, 'delete') } : hedef && sCan('warn') ? { t: 'Uyar', ic: 'alert', c: '#f59e0b', on: () => act(r, 'warn', { reason: r.reasonText }) } : null;
      return (
        <KaydirSatir key={r.id} sag={status === 'open' ? { t: 'Sorun yok', ic: 'check', c: '#16a34a', on: () => act(r, 'dismiss') } : null} sol={solE}>
          <View style={{ padding: 14, gap: 8, borderWidth: r.urgent ? 1.5 : 0, borderColor: C.danger, borderRadius: 16 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <T style={{ flex: 1, fontFamily: F.black, fontSize: 15 }}>{r.reasonText || 'Şikayet'}</T>
              <T style={{ fontSize: 12, color: C.faint }}>{fmtAgo(r.at)}</T>
            </View>
            <Pressable onPress={() => kisiAc(r.target)} accessibilityRole="button" accessibilityLabel={`${r.target} kullanıcısını aç`} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Avatar name={r.target} size={34} />
              <View style={{ flex: 1 }}>
                <T style={{ fontFamily: F.heavy }}>{displayName(r.target)} <T style={{ fontSize: 12.5, color: C.faint }}>@{r.target}</T></T>
                <T style={{ fontSize: 12.5, color: C.muted }}>{r.kind === 'msg' ? 'Mesajı şikayet edildi' : 'Kullanıcı şikayet edildi'}{r.priors ? ` · ${r.priors} şikayet daha` : ''}{r.targetBanned ? ' · hesabı kapalı' : ''}{r.targetGone ? ' · hesap silinmiş' : ''}</T>
              </View>
            </Pressable>
            <Ipucu>{r.where ? r.where + ' · ' : ''}{r.by ? `Şikayet eden: ${r.by}` : 'Şikayet eden gizli'}</Ipucu>
            {!!r.msg && <View style={{ padding: 6, borderRadius: 10, backgroundColor: C.field }}>
              {(r.context || []).filter(m => m.time <= r.msg!.time && m.id !== r.msg!.id).map(m => satir(m, false))}
              {satir(r.msg, true)}
              {(r.context || []).filter(m => m.time > r.msg!.time).map(m => satir(m, false))}
              {r.msgAlive === false && <T style={{ fontSize: 12, color: C.faint, padding: 4 }}>Mesaj artık yok (silinmiş)</T>}
            </View>}
            {!!r.note && <T style={{ fontSize: 13, color: C.muted, fontStyle: 'italic' }}>“{r.note}”</T>}
            {status === 'open' ? (
              <Dugmeler>
                {r.kind === 'msg' && r.msgAlive && <Dugme t="Mesajı sil" ic="trash" tur="danger" busy={busy === r.id + 'delete'} on={() => onayla('Mesajı sil', 'Mesaj herkesten silinecek.', 'Sil', () => act(r, 'delete'))} />}
                {hedef && sCan('warn') && <Dugme t="Uyar" ic="alert" busy={busy === r.id + 'warn'} on={() => act(r, 'warn', { reason: r.reasonText })} />}
                {hedef && staff !== 'destek' && !r.targetBanned && <Dugme t="1 gün askıya al" ic="clock" busy={busy === r.id + 'suspend'} on={() => onayla('Askıya al', `${r.target} 1 gün askıya alınsın mı?`, 'Askıya al', () => act(r, 'suspend', { label: '1', reason: r.reasonText }))} />}
                {hedef && sCan('ban') && !r.targetBanned && <Dugme t="Hesabı kapat" ic="lock" tur="danger" busy={busy === r.id + 'siteban'} on={() => onayla('Hesabı kapat', `${r.target} Kanka hesabı kapatılsın mı?`, 'Kapat', () => act(r, 'siteban', { reason: r.reasonText }))} />}
                <Dugme t="Sorun yok" ic="check" tur="ok" busy={busy === r.id + 'dismiss'} on={() => act(r, 'dismiss')} />
              </Dugmeler>
            ) : (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <T style={{ flex: 1, fontSize: 13, color: C.online, fontFamily: F.bold }}>{r.action || 'Çözüldü'}{r.handledBy ? ` · ${r.handledBy}` : ''}{r.handledAt ? ` · ${fmtAgo(r.handledAt)}` : ''}</T>
                <Dugme t="Tekrar aç" on={() => act(r, 'reopen')} />
              </View>
            )}
          </View>
        </KaydirSatir>
      );
    })}
  </>;
}

// ---------- Kullanıcılar ----------
export function Kullanicilar() {
  const [q, setQ] = useState(''), [err, setErr] = useState('');
  const [banned, setBanned] = useState<any[] | null>(null);
  const yukle = () => ask('adminBanned').then(r => setBanned(r?.list || []));
  useEffect(() => { yukle(); }, []);
  const bul = async () => {
    const n = q.trim(); if (!n) return;
    setErr('');
    const r = await ask('adminUser', { name: n });
    if (r?.error) return setErr(r.error);
    kisiAc(r.user.name);
  };
  const ac = async (b: any) => { if (await yap('adminUser', { name: b.name, action: 'unban' }, `${b.name} hesabı açıldı`)) yukle(); };
  return <>
    <Kart>
      <T style={{ fontFamily: F.heavy }}>Kullanıcı bul</T>
      <Kutu value={q} onChangeText={setQ} placeholder={sCan('reset') ? 'Kullanıcı adı ya da e-posta' : 'Kullanıcı adı'} autoCapitalize="none" autoCorrect={false} returnKeyType="search" onSubmitEditing={bul} />
      {!!err && <T style={{ color: '#f87171', fontSize: 13.5 }}>{err}</T>}
      <Dugme t="Bul" ic="search" tur="primary" on={bul} />
    </Kart>
    <Baslik>Kapalı ve askıdaki hesaplar</Baslik>
    {banned === null ? <Yukleniyor /> : !banned.length ? <Empty text="Kapalı hesap yok." /> : <>
      {sCan('suspend') && <KaydirIpucu text="Sağa kaydır: hesabı aç" />}
      {banned.map(b => {
        const acabilir = sCan('ban') || (sCan('suspend') && !!b.until);
        return (
          <KaydirSatir key={b.name} sag={acabilir ? { t: 'Hesabı aç', ic: 'check', c: '#16a34a', on: () => ac(b) } : null}>
            <Row left={<Avatar name={b.name} size={34} />} title={b.name} sub={`${b.until ? `${tarih(b.until)} tarihine kadar` : 'kalıcı'} · ${b.reason || ''} · ${b.by}`} last onPress={() => kisiAc(b.name)} />
          </KaydirSatir>
        );
      })}
    </>}
  </>;
}

// ---------- Kayıtlar ----------
export function Kayitlar() {
  const [r, setR] = useState<any>(null), [err, setErr] = useState('');
  useEffect(() => { ask('staffLogGet').then(x => (x?.error ? setErr(x.error) : setR(x))); }, []);
  if (!r) return <Yukleniyor hata={err} />;
  const admin = ['owner', 'admin'].includes(getState().staff || '');
  return <>
    {!admin && <Ipucu>Sadece kendi işlemlerin görünüyor.</Ipucu>}
    {!r.list.length ? <Empty text="Henüz kayıt yok." /> : (
      <Section>
        {r.list.map((l: any, i: number) => <Row key={i} title={`${l.by} · ${l.action}${l.target ? ' · ' + l.target : ''}`} sub={`${fmtAgo(l.at)}${l.detail ? ' · ' + l.detail : ''}`} last={i === r.list.length - 1} onPress={l.target && !/\s/.test(l.target) ? () => kisiAc(l.target) : undefined} />)}
      </Section>
    )}
  </>;
}

// ---------- Moderasyon ekibi ----------
const RUTBELER: [string, string, string][] = [['owner', 'Kurucu', 'Her şey, ekibi yönetir'], ['admin', 'Yönetici', 'Her şey: hesap kapatma, silme, ekip'], ['isbirligi', 'İş Birliği Sorumlusu', 'Partnerler ve kampanyalar, sunucu rozetleri, botlar, bot geliştiriciler'], ['mod', 'Moderatör', 'Şikayetler, uyarı, askıya alma'], ['destek', 'Rehber', 'Şikayetlere bakar, uyarır, üyelere yol gösterir']];
export function Ekip() {
  const me = useKanka(s => s.me);
  const [r, setR] = useState<any>(null), [err, setErr] = useState('');
  const [ad, setAd] = useState(''), [rank, setRank] = useState('mod'), [busy, setBusy] = useState(false);
  const yukle = () => ask('staffList').then(x => (x?.error ? setErr(x.error) : setR(x)));
  useEffect(() => { yukle(); }, []);
  if (!r) return <Yukleniyor hata={err} />;
  const edit = ['owner', 'admin'].includes(r.me);
  const cikar = (n: string) => onayla('Ekipten çıkar', `${n} Kanka ekibinden çıkarılsın mı?`, 'Çıkar', async () => { if (await yap('staffSet', { name: n, rank: null }, `${n} ekipten çıkarıldı`)) yukle(); });
  const ekle = async () => { const n = ad.trim(); if (!n) return; setBusy(true); const x = await yap('staffSet', { name: n, rank }, 'Ekibe eklendi 🛡️'); setBusy(false); if (x) { setAd(''); yukle(); } };
  return <>
    <Kart>
      {RUTBELER.map(([k, , s]) => <View key={k} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><RutbeCip r={k} /><T style={{ flex: 1, fontSize: 13, color: C.muted }}>{s}</T></View>)}
    </Kart>
    <Baslik>{`Ekip · ${r.list.length} kişi`}</Baslik>
    {edit && <KaydirIpucu text="Sola kaydır: ekipten çıkar" />}
    {r.list.map((m: any) => {
      const sil = edit && m.rank !== 'owner' && m.name !== me && (r.me === 'owner' || m.rank !== 'admin');
      return (
        <KaydirSatir key={m.name} sol={sil ? { t: 'Çıkar', ic: 'logout', c: C.danger, on: () => cikar(m.name) } : null}>
          <Row left={<Avatar name={m.name} size={36} />} title={m.name} sub={`${STAFF_TR[m.rank] || m.rank}${m.since ? ' · ' + sure(m.since).replace('katıldı', 'ekipte') : ''}${m.by ? ' · ' + m.by + ' ekledi' : ''} · 30 günde ${m.acts} işlem`} last onPress={() => kisiAc(m.name)} />
        </KaydirSatir>
      );
    })}
    {edit ? (
      <Kart>
        <T style={{ fontFamily: F.heavy }}>Ekibe birini al</T>
        <Kutu value={ad} onChangeText={setAd} placeholder="Kullanıcı adı" autoCapitalize="none" autoCorrect={false} />
        <Chips value={rank} options={RUTBELER.filter(([k]) => r.me === 'owner' || (k !== 'owner' && k !== 'admin')).map(([k, t]) => [k, t] as [string, string])} onChange={setRank} />
        <Dugme t="Ekle" ic="userAdd" tur="primary" busy={busy} on={ekle} />
        <Ipucu>Eklenen kişiye bildirim gider; profilinde 🛡️ Kanka Ekibi rozeti çıkar.</Ipucu>
      </Kart>
    ) : <Ipucu>Ekibi kurucu ve yöneticiler düzenler.</Ipucu>}
  </>;
}

