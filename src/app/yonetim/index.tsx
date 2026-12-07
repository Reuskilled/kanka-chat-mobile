// Kanka yönetim paneli (sadece Kanka ekibi): web'deki Ayarlar › Yönetim paneliyle aynı bölümler
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { ask, useKanka, useReady } from '@/lib/kanka';
import { bolumler, sayi, STAFF_TR } from '@/lib/yonetim';
import { C, F } from '@/lib/theme';
import { Screen, Section, Row, Empty } from '@/components/AdminUI';
import { T } from '@/components/ui';
import { Sayilar } from '@/components/yonetim/parcalar';

export default function Yonetim() {
  const staff = useKanka(s => s.staff), rc = useKanka(s => s.rcSite), ready = useReady();
  const [st, setSt] = useState<any>(null);
  useEffect(() => { if (ready && staff) ask('adminStats').then(r => !r?.error && setSt(r)); }, [ready, staff]);
  if (!staff) return <Screen title="Yönetim"><Empty text="Bu bölüm sadece Kanka ekibine açık." /></Screen>;
  const git = (k: string) => router.push({ pathname: '/yonetim/[bolum]', params: { bolum: k } });
  return (
    <Screen title="Yönetim" sub={`Kanka ekibi · ${STAFF_TR[staff] || staff}`}>
      {st && <Sayilar list={[
        { l: 'Şu an çevrimiçi', v: sayi(st.online), s: `${sayi(st.users)} üye`, c: C.online, on: () => git('genel') },
        { l: 'Şu an seste', v: sayi(st.voice), c: C.online, on: () => git('genel') },
        { l: 'Açık şikayet', v: sayi(rc || st.reports), s: (rc || st.reports) ? 'İncelemek için dokun' : 'Temiz', c: (rc || st.reports) ? '#ffc04d' : C.ink, on: () => git('sikayet') },
        { l: '24 saatte katılan', v: '+' + sayi(st.new1), s: `7 günde +${sayi(st.new7)}`, c: C.accent, on: () => git('genel') },
      ]} />}
      {bolumler(staff).map(([g, l]) => (
        <Section key={g} title={g}>
          {l.map((b, i) => <Row key={b.k} icon={b.ic} title={b.t} sub={b.sub} last={i === l.length - 1} onPress={() => git(b.k)}
            right={b.k === 'sikayet' && rc ? <View style={{ minWidth: 24, height: 24, borderRadius: 12, paddingHorizontal: 7, backgroundColor: '#ffc04d', alignItems: 'center', justifyContent: 'center' }}><T style={{ fontSize: 12, fontFamily: F.black, color: '#111' }}>{rc}</T></View> : undefined} />)}
        </Section>
      ))}
    </Screen>
  );
}
