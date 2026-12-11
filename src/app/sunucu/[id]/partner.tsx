// Partner paneli: partnerin davetiyle gelen ve aktif kalan üyeler, tahmini kazanç (kampanyayı Kanka yönetimi webden ayarlar)
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { ask, displayName, useReady } from '@/lib/kanka';
import { C, F } from '@/lib/theme';
import { Screen, Empty } from '@/components/AdminUI';
import { T } from '@/components/ui';
import { Avatar } from '@/components/Avatar';

type Row = { name: string; joined: number; isNew: boolean; still: boolean; days: number; ok: boolean; dup?: boolean; rev?: boolean; st?: string; sus?: string[] };
type Stats = {
  camp: { start: number; end: number; rate: number; bonusAt: number; bonus: number; minDays: number; onlyNew: boolean };
  now: number; ended: boolean; sum: { joined: number; fresh: number; stayed: number; paid: number; bonus: number; total: number; dup?: number; review?: number; dupFrom?: number }; rows: Row[];
};
const tl = (n: number) => n.toLocaleString('tr-TR') + ' TL';
const gun = (t: number) => new Date(t).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' });

function Tile({ n, label, big }: { n: string; label: string; big?: boolean }) {
  return (
    <View style={{ flexGrow: 1, flexBasis: big ? '100%' : '45%', padding: 14, borderRadius: 16, backgroundColor: big ? C.accent + '1f' : C.card, borderWidth: 1, borderColor: big ? C.accent + '77' : C.line }}>
      <T style={{ fontFamily: F.black, fontSize: big ? 28 : 24 }}>{n}</T>
      <T style={{ fontSize: 12.5, color: C.muted }}>{label}</T>
    </View>
  );
}

export default function Partner() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const ready = useReady();
  const [st, setSt] = useState<Stats | null | undefined>(undefined), [err, setErr] = useState('');
  useEffect(() => {
    if (!ready) return;
    ask<{ ok?: boolean; error?: string; stats?: Stats | null }>('partnerStats', { serverId: id }).then(r => { if (r?.ok) setSt(r.stats || null); else { setErr(r?.error || 'Açılamadı'); setSt(null); } });
  }, [id, ready]);
  if (st === undefined) return <Screen title="Partner paneli"><Empty text="Yükleniyor…" /></Screen>;
  if (!st) return <Screen title="Partner paneli"><Empty text={err || 'Henüz bir kampanya başlamadı.'} /></Screen>;
  const { camp: c, sum: s } = st, left = Math.max(0, Math.ceil((c.end - st.now) / 864e5));
  return (
    <Screen title="Partner paneli" sub={`${gun(c.start)} – ${gun(c.end)} · ${st.ended ? 'kampanya bitti' : `${left} gün kaldı`}`}>
      <T style={{ color: C.muted, fontSize: 13.5, lineHeight: 19 }}>Sayılan üye: davetinle {c.onlyNew ? "Kanka'ya yeni katılan, " : ''}sunucunda kalan ve kampanya içinde en az {c.minDays} farklı gün aktif olan kişi.</T>
      {s.dupFrom && c.end > s.dupFrom ? (
        <View style={{ padding: 12, borderRadius: 14, backgroundColor: 'rgba(245,181,61,0.1)', borderWidth: 1, borderColor: 'rgba(245,181,61,0.45)', gap: 2 }}>
          <T style={{ fontFamily: F.black, color: '#f5b53d', fontSize: 13.5 }}>⚠️ Kural güncellemesi</T>
          <T style={{ fontSize: 13.5, lineHeight: 19 }}>{"12 Aralık 2026'dan itibaren katılanlarda:\n• Aynı telefon ya da bilgisayardan açılan hesaplar sayılmaz.\n• Aktif gün için o gün sunucuda mesaj yazmak ya da seste mikrofonu açık en az 10 dakika durmak gerekir; seste sessizce beklemek sayılmaz.\n• Şüpheli görülen hesaplar Kanka ekibi inceleyip onaylayınca sayılır.\nBu tarihten önceki davetlerin aynen geçerli. Gerçek kankalarını davet etmeye devam et 💚"}</T>
        </View>
      ) : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        <Tile big n={tl(s.total)} label={`${s.paid} × ${tl(c.rate)}${s.bonus ? ` + ${tl(s.bonus)} bonus` : ''}`} />
        <Tile n={String(s.joined)} label="Davetle katılan" />
        <Tile n={String(s.fresh)} label="Kanka'ya yeni gelen" />
        <Tile n={String(s.stayed)} label="Sunucuda kalan" />
        <Tile n={String(s.paid)} label="Aktif sayılan" />
        {s.review ? <Tile n={String(s.review)} label="İncelemede" /> : null}
      </View>
      {s.dup ? <T style={{ fontSize: 13, fontFamily: F.black, color: '#f23f43' }}>Kurallara uymadığı için sayılmayan: {s.dup} hesap</T> : null}
      {s.review ? <T style={{ fontSize: 13, fontFamily: F.black, color: '#f5b53d' }}>Kanka ekibinin incelemesini bekleyen: {s.review} hesap</T> : null}
      <View style={{ gap: 6 }}>
        <T style={{ fontSize: 13, color: C.muted }}>Bonusa: {Math.min(s.paid, c.bonusAt)} / {c.bonusAt} aktif üye {s.bonus ? '🎉 kazanıldı' : `(+${tl(c.bonus)})`}</T>
        <View style={{ height: 10, borderRadius: 5, backgroundColor: C.card, overflow: 'hidden' }}><View style={{ width: `${Math.min(100, (s.paid / c.bonusAt) * 100)}%`, height: '100%', backgroundColor: C.accent }} /></View>
      </View>
      {!st.rows.length ? <Empty text="Henüz davetle katılan yok. Davet linkini paylaşınca burada görünecek." /> : (
        <View style={{ borderRadius: 16, backgroundColor: C.card, overflow: 'hidden' }}>
          {st.rows.map((r, i) => (
            <View key={r.name} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderBottomWidth: i === st.rows.length - 1 ? 0 : 1, borderBottomColor: C.line }}>
              <Avatar name={r.name} size={34} />
              <View style={{ flex: 1, minWidth: 0 }}>
                <T numberOfLines={1} style={{ fontFamily: F.heavy }}>{displayName(r.name)}{r.still ? '' : ' (ayrıldı)'}</T>
                <T style={{ fontSize: 12.5, color: C.muted }}>{gun(r.joined)} · {r.isNew ? 'yeni hesap' : 'eski hesap'} · {r.days}/{c.minDays} aktif gün</T>
                {r.sus?.length ? <T style={{ fontSize: 12, color: r.st === 'red' ? '#f23f43' : r.st === 'inceleme' ? '#f5b53d' : C.muted }}>{r.sus.join(' · ')}</T> : null}
              </View>
              <T style={{ fontFamily: F.black, color: r.ok ? '#4cc38a' : r.dup ? '#f23f43' : r.rev ? '#f5b53d' : C.faint }}>{r.ok ? '✓' : r.dup ? 'Sayılmaz' : r.rev ? 'İncelemede' : '–'}</T>
            </View>
          ))}
        </View>
      )}
      <T style={{ color: C.faint, fontSize: 12.5, textAlign: 'center' }}>Sayılar canlı; ödeme kampanya bitince bu listeye göre yapılır.</T>
    </Screen>
  );
}
