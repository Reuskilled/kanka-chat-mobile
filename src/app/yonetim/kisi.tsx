// Yönetim › Kullanıcı kartı: bilgiler, yan hesap işaretleri ve ekip işlemleri (web'deki admUsers ile aynı)
import { useCallback, useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import * as Clipboard from 'expo-clipboard';
import { ask, openDM, openUser, useKanka, useReady } from '@/lib/kanka';
import { C, F } from '@/lib/theme';
import { onayla, sCan, sure, tarih, yap } from '@/lib/yonetim';
import { Screen, Chips, Section, Row } from '@/components/AdminUI';
import { T } from '@/components/ui';
import { Avatar } from '@/components/Avatar';
import { Baslik, Dugme, Dugmeler, Ipucu, Kart, Kutu, RutbeCip, Yukleniyor } from '@/components/yonetim/parcalar';

const ASKI: [string, string][] = [['h1', '1 saat'], ['h3', '3 saat'], ['h12', '12 saat'], ['1', '1 gün'], ['3', '3 gün'], ['7', '7 gün'], ['30', '30 gün']];

export default function YonetimKisi() {
  const { n } = useLocalSearchParams<{ n: string }>();
  const me = useKanka(s => s.me), staff = useKanka(s => s.staff), ready = useReady();
  const [u, setU] = useState<any>(null), [err, setErr] = useState('');
  const [why, setWhy] = useState(''), [gun, setGun] = useState('1'), [ay, setAy] = useState(1), [seri, setSeri] = useState('');
  const [rank, setRank] = useState(''), [silOnay, setSilOnay] = useState(''), [sonuc, setSonuc] = useState<{ ok: boolean; t: string } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const goster = useCallback((x: any) => { if (x?.error) return setErr(x.error); setU(x.user); setRank(x.user.rank || ''); setSeri(String(x.user.streak ?? 0)); }, []);
  useEffect(() => { if (ready && n) ask('adminUser', { name: n }).then(goster); }, [ready, n, goster]);
  if (!u) return <Screen title={n || 'Kullanıcı'}><Yukleniyor hata={err} /></Screen>;
  const ben = u.name === me, ekip = !!u.rank, kurucu = u.rank === 'owner';
  const act = async (o: Record<string, unknown>, msg: string) => {
    setBusy(String(o.action)); setSonuc(null);
    const x = await ask('adminUser', { name: u.name, ...o });
    setBusy(null);
    if (x?.error) return setSonuc({ ok: false, t: x.error });
    if (x.deleted) { setSonuc({ ok: true, t: `${x.deleted} hesabı silindi.` }); setTimeout(() => router.back(), 900); return; }
    goster(x); setSonuc({ ok: true, t: msg });
  };
  const sebepGerek = () => { if (!why.trim()) { setSonuc({ ok: false, t: 'Uyarı için bir sebep yaz. Kullanıcı bunu görecek.' }); return false; } return true; };
  const rutbeKaydet = async () => {
    setBusy('rank');
    const x = await yap('staffSet', { name: u.name, rank: rank || null });
    setBusy(null);
    if (x) { ask('adminUser', { name: u.name }).then(goster); setSonuc({ ok: true, t: rank ? `${u.name} ekibe alındı, kendisine bildirim gitti.` : `${u.name} ekipten çıkarıldı.` }); }
  };
  const resetLink = async () => {
    const x = await ask('adminUser', { name: u.name, action: 'resetLink' });
    if (x?.error) return setSonuc({ ok: false, t: x.error });
    await Clipboard.setStringAsync(x.link); setSonuc({ ok: true, t: `Şifre sıfırlama linki panoya kopyalandı (24 saat geçerli): ${x.link}` });
  };
  const dm = async () => { const r = await openDM(u.name); if (r.id) router.push({ pathname: '/kanal/[id]', params: { id: r.id } }); };
  return (
    <Screen title={u.name} sub={sure(u.createdAt)}>
      <Kart>
        <Pressable onPress={() => openUser(u.name)} accessibilityRole="button" accessibilityLabel={`${u.name} profilini aç`} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Avatar name={u.name} size={52} />
          <View style={{ flex: 1, gap: 3 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}><T style={{ fontFamily: F.black, fontSize: 18 }}>{u.name}</T><RutbeCip r={u.rank} />{u.online && <T style={{ fontSize: 12, color: C.online, fontFamily: F.black }}>● çevrimiçi</T>}</View>
            <T style={{ fontSize: 12.5, color: C.muted }}>{u.email ? u.email + ' · ' : ''}{tarih(u.createdAt)}{u.invitedBy ? ' · davet: ' + u.invitedBy : ''}</T>
          </View>
        </Pressable>
        {!!u.banned && <T style={{ color: '#f87171', fontFamily: F.bold, fontSize: 13.5 }}>{u.banned.until ? `${tarih(u.banned.until, true)} tarihine kadar askıda` : 'Hesap kapalı'} · {u.banned.reason || ''} · {u.banned.by}</T>}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {[[`Sv ${u.level}`, `${u.xp} XP`], [String(u.msgs), 'mesaj'], [`🔥 ${u.streak}`, 'seri'], [String(u.servers), 'sunucu'], [String(u.reports), 'şikayet', u.reports], [String(u.warns.length), 'uyarı', u.warns.length]].map(([v, l, w]) => (
            <View key={String(l)} style={{ paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10, backgroundColor: w ? 'rgba(255,192,77,0.14)' : C.field }}>
              <T style={{ fontFamily: F.black, fontSize: 14, color: w ? '#ffc04d' : C.ink }}>{v}</T><T style={{ fontSize: 11, color: C.muted }}>{l}</T>
            </View>
          ))}
        </View>
        <Dugmeler><Dugme t="Profil" ic="users" on={() => openUser(u.name)} />{!ben && <Dugme t="Mesaj" ic="chat" on={dm} />}</Dugmeler>
      </Kart>

      {!!u.linked?.length && <>
        <Baslik>Aynı cihaz / bağlantıdan hesaplar</Baslik>
        <Section hint="Güçlüden zayıfa sıralı. Aynı cihaz en güçlü işaret. Kalabalık ağ: o IP'yi 5'ten fazla hesap kullanmış (mobil operatör, okul, yurt); tek başına bir şey göstermez.">
          {u.linked.map((l: any, i: number) => {
            const zayif = !l.cihaz && l.kalabalik > 5 && !l.yakin, guclu = l.puan >= 10 || (l.puan >= 5 && !zayif);
            const ip = [l.cihaz && 'aynı cihaz', !l.cihaz && l.ag && (l.kalabalik > 5 ? `kalabalık ağ (${l.kalabalik} hesap)` : `aynı ağ (${l.kalabalik} hesap)`), l.yakin && 'aynı saatlerde', l.davet && 'aynı davet', l.kayit && 'aynı gün kayıt', l.askida && 'askıda'].filter(Boolean).join(' · ');
            return <Row key={l.name} left={<Avatar name={l.name} size={32} />} title={l.name} sub={ip + (l.davetEden ? ` · davet eden: ${l.davetEden}` : '')} iconColor={guclu ? '#ff6b81' : undefined} last={i === u.linked.length - 1}
              onPress={() => router.push({ pathname: '/yonetim/kisi', params: { n: l.name } })} right={guclu ? <T style={{ fontSize: 11.5, fontFamily: F.black, color: '#ff6b81' }}>güçlü</T> : zayif ? <T style={{ fontSize: 11.5, color: C.faint }}>zayıf</T> : undefined} />;
          })}
        </Section>
      </>}

      {sCan('ban') && <>
        <Baslik>Kanka Spark</Baslik>
        <Kart>
          <T style={{ fontSize: 13.5, color: C.muted }}>{u.spark?.active ? `Aktif · ${u.spark.months}. ay · ${u.spark.energy} Energy · ${tarih(u.spark.until)} tarihine kadar` : 'Yok'}</T>
          <Chips value={ay} options={[[1, '1 ay'], [3, '3 ay'], [6, '6 ay'], [12, '12 ay']]} onChange={setAy} />
          <Dugmeler>
            <Dugme t={u.spark?.active ? 'Uzat' : 'Spark ver'} ic="zap" tur="ok" busy={busy === 'spark'} on={() => onayla('Kanka Spark', `${u.name} için ${ay} ay Spark tanımlansın mı?`, 'Ver', () => act({ action: 'spark', days: String(ay) }, `${u.name} için ${ay} ay Kanka Spark tanımlandı.`), false)} />
            {!!u.spark && <Dugme t="Sonlandır" tur="danger" busy={busy === 'sparkOff'} on={() => onayla('Spark sonlandır', 'Tüm Energy silinir. Emin misin?', 'Sonlandır', () => act({ action: 'sparkOff' }, 'Kanka Spark aboneliği sonlandırıldı.'))} />}
          </Dugmeler>
        </Kart>
        <Kart>
          <T style={{ fontFamily: F.heavy }}>🔥 Günlük seri</T>
          <View style={{ flexDirection: 'row', gap: 8 }}><Kutu value={seri} onChangeText={setSeri} keyboardType="number-pad" style={{ flex: 1 }} /><Dugme t="Seriyi düzelt" busy={busy === 'streak'} on={() => act({ action: 'streak', days: +seri || 0 }, `Seri ${+seri || 0} gün yapıldı.`)} /></View>
          <T style={{ fontFamily: F.heavy, marginTop: 6 }}>🎂 Yaş doğrulaması</T>
          <T style={{ fontSize: 13, color: u.age === 'locked' ? '#f87171' : C.muted }}>{u.age === 'ok' ? 'Doğrulandı (13+)' : u.age === 'locked' ? '13 yaş altı girdi, hesap kilitli' : 'Henüz girmedi'}</T>
          {u.age === 'locked' && <Dugme t="Kilidi kaldır, yeniden sorsun" busy={busy === 'ageReset'} on={() => act({ action: 'ageReset' }, 'Yaş kilidi kaldırıldı; tekrar doğum tarihi sorulacak.')} />}
        </Kart>
      </>}

      <Baslik>İşlemler</Baslik>
      {ben ? <Ipucu>Bu sensin.</Ipucu> : kurucu ? <Ipucu>Kurucuya işlem yapılamaz.</Ipucu> : <>
        <Kart>
          <T style={{ fontFamily: F.heavy }}>Sebep</T>
          <Kutu value={why} onChangeText={setWhy} placeholder="Örn. küfür, spam, taciz… (uyarı, askı ve silme için)" maxLength={300} multiline />
          <Dugmeler>
            {sCan('warn') && <Dugme t="Uyar" ic="alert" busy={busy === 'warn'} on={() => sebepGerek() && act({ action: 'warn', reason: why.trim() }, `${u.name} uyarıldı. Girişte ve şu an açıksa ekranında görecek.`)} />}
            {u.banned && (sCan('ban') || (sCan('suspend') && u.banned.until)) && <Dugme t="Hesabı aç" ic="check" tur="ok" busy={busy === 'unban'} on={() => act({ action: 'unban' }, `${u.name} hesabı açıldı.`)} />}
            {sCan('reset') && <Dugme t="Şifre sıfırlama linki" ic="lock" on={resetLink} />}
          </Dugmeler>
          {sCan('suspend') && !ekip && !u.banned && <>
            <T style={{ fontFamily: F.heavy, marginTop: 6 }}>Askıya al</T>
            <Chips value={gun} options={ASKI} onChange={setGun} />
            <Dugme t="Askıya al" ic="clock" busy={busy === 'suspend'} on={() => onayla('Askıya al', `${u.name} ${ASKI.find(x => x[0] === gun)?.[1]} askıya alınsın mı?`, 'Askıya al', () => act({ action: 'suspend', days: gun, reason: why.trim() || 'Kural ihlali' }, `${u.name} ${ASKI.find(x => x[0] === gun)?.[1]} askıya alındı.`))} />
          </>}
          {sCan('ban') && !ekip && !u.banned && <Dugme t="Hesabı kapat" ic="lock" tur="danger" busy={busy === 'ban'} on={() => onayla('Hesabı kapat', `${u.name} hesabı kapatılsın mı?`, 'Kapat', () => act({ action: 'ban', reason: why.trim() || 'Kural ihlali' }, `${u.name} hesabı kapatıldı.`))} />}
        </Kart>
        {['owner', 'admin'].includes(staff || '') && !u.banned && (
          <Kart>
            <T style={{ fontFamily: F.heavy }}>Kanka ekibi rütbesi</T>
            <Chips value={rank} options={[['', 'Ekipte değil'], ...(staff === 'owner' ? [['owner', 'Kurucu'], ['admin', 'Yönetici']] as [string, string][] : []), ['isbirligi', 'İş Birliği'], ['mod', 'Moderatör'], ['destek', 'Rehber']]} onChange={setRank} />
            <Dugme t="Kaydet" busy={busy === 'rank'} disabled={rank === (u.rank || '')} on={rutbeKaydet} />
          </Kart>
        )}
        {sCan('del') && !ekip && (
          <Kart renk={C.danger}>
            <T style={{ fontFamily: F.heavy, color: '#f87171' }}>Hesabı kalıcı olarak sil</T>
            <Ipucu>Mesajları, sunucu üyelikleri ve profili silinir. Geri alınamaz. Onay için kullanıcı adını aynen yaz.</Ipucu>
            <Kutu value={silOnay} onChangeText={setSilOnay} placeholder={u.name} autoCapitalize="none" autoCorrect={false} />
            <Dugme t="Sil" ic="trash" tur="danger" disabled={silOnay.trim() !== u.name} busy={busy === 'delete'} on={() => act({ action: 'delete', confirm: silOnay.trim(), reason: why.trim() }, '')} />
          </Kart>
        )}
      </>}
      {!!sonuc && <Kart renk={sonuc.ok ? C.online : C.danger}><T selectable style={{ fontSize: 14, color: sonuc.ok ? C.ink : '#f87171' }}>{sonuc.t}</T></Kart>}

      {!!u.warns.length && <>
        <Baslik>Uyarı geçmişi</Baslik>
        <Section>{u.warns.map((w: any, i: number) => <Row key={i} title={w.reason} sub={`${w.by} · ${tarih(w.at, true)}${w.seen ? ' · gördü' : ' · henüz görmedi'}`} last={i === u.warns.length - 1} />)}</Section>
      </>}
    </Screen>
  );
}
