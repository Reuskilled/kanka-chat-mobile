// Etkinlik gizliliği: oynadığın oyun ve dinlediğin şarkı kime, ne kadar ayrıntıyla görünsün; bazı oyunları tamamen gizle
import { useEffect, useState } from 'react';
import { Alert, Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { ask, useKanka, useReady } from '@/lib/kanka';
import { C, F } from '@/lib/theme';
import { Screen, Section, Row, ToggleRow, Chips } from '@/components/AdminUI';
import { T, Button, Field } from '@/components/ui';
import { Icon } from '@/components/Icon';
import { Etkinlik } from '@/components/UserSheet';

type Cfg = { on: boolean; game: boolean; music: boolean; dinle?: boolean; detail: boolean; time: boolean; kim: 'herkes' | 'arkadas'; gizli: string[] };
type Out = { cfg: Cfg; son: string[]; error?: string };
const low = (x: string) => x.toLocaleLowerCase('tr');

export default function EtkinlikAyar() {
  const ready = useReady();
  const [r, setR] = useState<Out | null>(null), [ad, setAd] = useState(''), [busy, setBusy] = useState(false);
  const benAkt = useKanka(s => (s.me ? s.users[s.me]?.activities : null));
  useEffect(() => { if (ready) ask<Out>('actCfgGet', {}).then(x => x?.cfg && setR(x)); }, [ready]);
  // Bağlantılar (Last.fm) sunucuda anahtar yokken "yakında" görünürdü: hazır değilse ya da kişi bağlamamışsa giriş hiç çıkmaz
  const [bag, setBag] = useState(false);
  useEffect(() => { if (ready) ask<{ hazir?: boolean; lastfm?: unknown }>('connGet', {}).then(x => setBag(!!x && (!!x.hazir || !!x.lastfm))); }, [ready]);
  const set = async (p: Partial<Cfg>) => {
    setBusy(true); const x = await ask<Out>('actCfgSet', p).catch(() => null); setBusy(false);
    if (!x || x.error) return Alert.alert('Olmadı', x?.error || 'Bağlantı yok, tekrar dene');
    setR(x);
  };
  if (!r) return <Screen title="Etkinlik"><T style={{ color: C.muted, textAlign: 'center', padding: 24 }}>Yükleniyor…</T></Screen>;
  const c = r.cfg, gizli = (g: string) => c.gizli.some(x => low(x) === low(g)), son = r.son.filter(g => !gizli(g));
  const ekle = () => { const v = ad.trim(); if (!v) return; if (gizli(v)) return Alert.alert('Bu oyun zaten gizli'); setAd(''); set({ gizli: [...c.gizli, v] }); };
  return (
    <Screen title="Etkinlik" sub="Oynadığın oyun ve dinlediğin şarkı kime görünsün">
      <View style={{ padding: 14, borderRadius: 16, backgroundColor: C.card, gap: 8 }}>
        <T style={{ fontSize: 12, fontFamily: F.black, color: C.muted, letterSpacing: 0.5 }}>
          {!c.on ? 'ETKİNLİĞİN GİZLİ, KİMSE GÖRMÜYOR' : c.kim === 'arkadas' ? 'ŞU AN ARKADAŞLARIN BUNU GÖRÜYOR' : 'ŞU AN HERKES BUNU GÖRÜYOR'}
        </T>
        {c.on && benAkt ? <Etkinlik a={benAkt} baslik={false} />
          : <T style={{ fontSize: 13.5, color: C.ink2, lineHeight: 19 }}>{c.on ? 'Şu an bir şey algılanmadı. Bilgisayardaki Kanka uygulaması açıkken oyunun ve şarkın burada belirir.' : 'Aşağıdan açabilirsin.'}</T>}
      </View>

      <Section>
        <ToggleRow title="Etkinliğimi göster" sub="Kapatırsan oyun ve şarkı kimseye görünmez, maç kartları da oluşmaz" value={c.on} disabled={busy} onChange={v => set({ on: v })} last />
      </Section>

      {c.on && (<>
        <Section title="Kim görsün">
          <View style={{ padding: 14, gap: 8 }}>
            <Chips value={c.kim} options={[['herkes', 'Herkes'], ['arkadas', 'Sadece arkadaşlarım']]} onChange={v => v !== c.kim && set({ kim: v })} />
            <T style={{ fontSize: 12.5, color: C.muted }}>{c.kim === 'arkadas' ? 'Arkadaş listende olmayanlar hiçbir şey görmez.' : 'Seni gören herkes görür.'}</T>
          </View>
        </Section>

        <Section title="Neler görünsün">
          <ToggleRow title="Oynadığım oyun" sub="Kapalıyken sadece müzik görünür" value={c.game} disabled={busy} onChange={v => set({ game: v })} />
          <ToggleRow title="Oyun ayrıntıları" sub="Şampiyon, mod, harita, derece, skor, KDA" value={c.detail} disabled={busy || !c.game} onChange={v => set({ detail: v })} />
          <ToggleRow title="Süre" sub="Ne kadar süredir oynadığın, şarkının ilerlemesi" value={c.time} disabled={busy} onChange={v => set({ time: v })} />
          <ToggleRow title="Dinlediğim şarkı" sub="Spotify ve diğer müzik uygulamaları" value={c.music} disabled={busy} onChange={v => set({ music: v })} />
          <ToggleRow title="Birlikte dinle" sub="Seste ortak sıradan dinlediğin şarkı görünür (oda adı yazmaz)" value={c.dinle !== false} disabled={busy || !c.music} onChange={v => set({ dinle: v })} last />
        </Section>

        <Section title="Gizli oyunlar" hint="Bu oyunları oynarken hiçbir şey görünmez, maç kartı da oluşmaz.">
          <View style={{ padding: 14, gap: 12 }}>
            {!!c.gizli.length && (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {c.gizli.map(g => (
                  <Pressable key={g} accessibilityRole="button" accessibilityLabel={`${g} gizli, tekrar göstermek için dokun`} onPress={() => set({ gizli: c.gizli.filter(x => x !== g) })}
                    style={{ flexDirection: 'row', alignItems: 'center', gap: 6, height: 34, paddingHorizontal: 12, borderRadius: 17, backgroundColor: 'rgba(255,90,90,0.12)', borderWidth: 1, borderColor: 'rgba(255,90,90,0.35)' }}>
                    <T style={{ fontFamily: F.heavy, fontSize: 13, color: '#ff8a8a' }}>{g}</T>
                    <Icon name="close" size={14} color="#ff8a8a" />
                  </Pressable>
                ))}
              </View>
            )}
            {!!son.length && (<>
              <T style={{ fontSize: 12.5, color: C.muted }}>Son oynadıkların, gizlemek için dokun:</T>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {son.map(g => (
                  <Pressable key={g} accessibilityRole="button" accessibilityLabel={`${g} oyununu gizle`} onPress={() => set({ gizli: [...c.gizli, g] })}
                    style={{ flexDirection: 'row', alignItems: 'center', gap: 6, height: 34, paddingHorizontal: 12, borderRadius: 17, backgroundColor: C.field }}>
                    <Icon name="plus" size={14} color={C.ink2} />
                    <T style={{ fontFamily: F.heavy, fontSize: 13 }}>{g}</T>
                  </Pressable>
                ))}
              </View>
            </>)}
            <Field label="Oyun adı yaz" value={ad} onChangeText={setAd} placeholder="ör. Roblox" maxLength={60} returnKeyType="done" onSubmitEditing={ekle} />
            <Button title="Gizle" disabled={!ad.trim() || busy} onPress={ekle} />
          </View>
        </Section>
      </>)}

      {bag && <Section>
        <Row icon="headphones" title="Bağlantılar" sub="Spotify" onPress={() => router.push('/baglantilar' as any)} last />
      </Section>}
    </Screen>
  );
}
