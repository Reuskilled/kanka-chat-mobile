// Bağlantılar: telefonda dinlenen Spotify şarkısı profilde görünsün (Last.fm üzerinden)
import { useEffect, useState } from 'react';
import { Alert, Linking, View } from 'react-native';
import { ask, useReady } from '@/lib/kanka';
import { C, F } from '@/lib/theme';
import { Screen, Section, Row, ToggleRow } from '@/components/AdminUI';
import { T, Button, Field } from '@/components/ui';
import { Icon } from '@/components/Icon';

type Conn = { ok?: boolean; error?: string; hazir?: boolean; lastfm: { user: string; show: boolean } | null };

export default function Baglantilar() {
  const ready = useReady();
  const [c, setC] = useState<Conn | null>(null), [ad, setAd] = useState(''), [busy, setBusy] = useState(false);
  useEffect(() => { if (ready) ask<Conn>('connGet', {}).then(setC); }, [ready]);
  const set = async (p: object) => {
    setBusy(true); const r = await ask<Conn>('connSet', { svc: 'lastfm', ...p }); setBusy(false);
    if (r.error) return Alert.alert('Olmadı', r.error);
    setC(r); return r;
  };
  const bagla = async () => { if (!ad.trim()) return; const r = await set({ user: ad.trim() }); if (r) { setAd(''); Alert.alert('Bağlandı', 'Spotify’da bir şarkı aç; birkaç saniye içinde profilinde görünür.'); } };
  const b = c?.lastfm;
  return (
    <Screen title="Bağlantılar" sub="Dinlediğin müzik profilinde görünsün">
      <View style={{ padding: 16, borderRadius: 18, backgroundColor: C.card, gap: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: 'rgba(30,215,96,0.15)', alignItems: 'center', justifyContent: 'center' }}><Icon name="headphones" size={22} color="#1ed760" /></View>
          <View style={{ flex: 1 }}>
            <T style={{ fontFamily: F.black, fontSize: 17 }}>Spotify</T>
            <T style={{ fontSize: 13, color: C.muted }}>{b ? `Last.fm ile bağlı: ${b.user}` : 'Last.fm üzerinden bağlanır'}</T>
          </View>
          {b && <Icon name="check" size={20} color={C.online} />}
        </View>
        <T style={{ fontSize: 13.5, lineHeight: 19, color: C.ink2 }}>
          {b ? 'Telefonda, bilgisayarda ya da hoparlörde çaldığın şarkı birkaç saniye içinde profilinde ve üye listesinde görünür.'
            : 'Spotify yeni uygulamalara kendi bağlantısını kapattı. Bu yüzden ücretsiz Last.fm üzerinden bağlanıyoruz; bir kez yapman yeterli.'}
        </T>
      </View>

      {c && !c.hazir && !b && <T style={{ color: C.muted, textAlign: 'center', padding: 16 }}>Bağlantılar çok yakında açılıyor.</T>}

      {b ? (
        <Section title="Ayarlar">
          <ToggleRow title="Profilimde göster" sub="Kapatırsan şarkın kimseye görünmez" value={b.show} disabled={busy} onChange={v => set({ show: v })} />
          <Row icon="close" title="Bağlantıyı kaldır" danger last onPress={() => Alert.alert('Bağlantı kaldırılsın mı?', undefined, [{ text: 'Vazgeç', style: 'cancel' }, { text: 'Kaldır', style: 'destructive', onPress: () => set({ user: null }) }])} />
        </Section>
      ) : c?.hazir ? (<>
        <Section title="Nasıl bağlanır">
          <Row icon="userAdd" title="1. Last.fm hesabı aç" sub="Ücretsiz, bir dakika sürer" onPress={() => Linking.openURL('https://www.last.fm/join')} />
          <Row icon="headphones" title="2. Spotify’ı Last.fm’e bağla" sub="Last.fm › Ayarlar › Uygulamalar › Spotify Scrobbling › Bağlan" onPress={() => Linking.openURL('https://www.last.fm/settings/applications')} />
          <Row icon="pen" title="3. Last.fm kullanıcı adını aşağıya yaz" last />
        </Section>
        <Field label="Last.fm kullanıcı adın" value={ad} onChangeText={setAd} autoCapitalize="none" autoCorrect={false} returnKeyType="done" onSubmitEditing={bagla} maxLength={40} />
        <Button title="Bağla" busy={busy} disabled={!ad.trim()} onPress={bagla} />
      </>) : null}
    </Screen>
  );
}
