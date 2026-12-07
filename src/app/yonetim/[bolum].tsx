// Yönetim paneli bölümü: her bölüm kendi bileşeninde (components/yonetim)
import { useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { useKanka, useReady } from '@/lib/kanka';
import { Yukleniyor } from '@/components/yonetim/parcalar';
import { bolumBul } from '@/lib/yonetim';
import { Screen, Empty } from '@/components/AdminUI';
import { IconButton } from '@/components/ui';
import { Icon } from '@/components/Icon';
import { C } from '@/lib/theme';
import { Genel, Sikayetler, Kullanicilar, Kayitlar, Ekip } from '@/components/yonetim/operasyon';
import { Gelistiriciler, Botlar, Rozetler } from '@/components/yonetim/topluluk';
import { Mint, Beta, Partnerler } from '@/components/yonetim/ekonomi';
import { Analiz } from '@/components/yonetim/analiz';
import { Guvenlik, Yedekler, Eposta, Mobil, Gif } from '@/components/yonetim/sistem';

function icerik(k: string, key: number) {
  switch (k) {
    case 'genel': return <Genel key={key} />;
    case 'sikayet': return <Sikayetler key={key} />;
    case 'kullanici': return <Kullanicilar key={key} />;
    case 'kayit': return <Kayitlar key={key} />;
    case 'ekip': return <Ekip key={key} />;
    case 'gelistirici': return <Gelistiriciler key={key} />;
    case 'bot': return <Botlar key={key} />;
    case 'rozet': return <Rozetler key={key} />;
    case 'mint': return <Mint key={key} />;
    case 'beta': return <Beta key={key} />;
    case 'partner': return <Partnerler key={key} />;
    case 'analiz': return <Analiz key={key} />;
    case 'guvenlik': return <Guvenlik key={key} />;
    case 'yedek': return <Yedekler key={key} />;
    case 'eposta': return <Eposta key={key} />;
    case 'mobil': return <Mobil key={key} />;
    case 'gif': return <Gif key={key} />;
    default: return null;
  }
}

export default function YonetimBolum() {
  const { bolum } = useLocalSearchParams<{ bolum: string }>();
  useKanka(s => s.staff); // rütbe değişince yeniden çiz
  const b = bolumBul(bolum);
  const [yenile, setYenile] = useState(0);
  const ready = useReady();
  const el = b ? (ready ? icerik(b.k, yenile) : <Yukleniyor />) : null;
  return (
    <Screen title={b?.t || 'Yönetim'} sub={b?.sub} right={el ? <IconButton label="Yenile" onPress={() => setYenile(n => n + 1)}><Icon name="rotate" size={20} color={C.muted} /></IconButton> : undefined}>
      {el || <Empty text="Bu bölümü görme yetkin yok." />}
    </Screen>
  );
}
