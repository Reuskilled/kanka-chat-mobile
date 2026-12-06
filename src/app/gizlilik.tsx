// Gizlilik ve güvenlik: kimler mesaj / arkadaşlık isteği atabilir, gruba ekleyebilir, arayabilir
import { useEffect, useState } from 'react';
import { Alert, Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { ask, setVoice, useKanka, useReady, type PrivCfg } from '@/lib/kanka';
import { C, F } from '@/lib/theme';
import { Screen, Section, Row, ToggleRow } from '@/components/AdminUI';
import { T } from '@/components/ui';
import { Icon } from '@/components/Icon';

type Out = { cfg: PrivCfg; minor?: boolean; error?: string };

function Secenek<V extends string>({ value, options, onChange }: { value: V; options: [V, string, string][]; onChange: (v: V) => void }) {
  return (
    <View style={{ padding: 10, gap: 8 }} accessibilityRole="radiogroup">
      {options.map(([v, t, d]) => {
        const on = v === value;
        return (
          <Pressable key={v} accessibilityRole="radio" accessibilityState={{ selected: on }} accessibilityLabel={`${t}. ${d}`} onPress={() => !on && onChange(v)}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 14, borderWidth: 1.5, borderColor: on ? C.accent : C.line, backgroundColor: on ? 'rgba(212,255,0,0.07)' : 'transparent' }}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <T style={{ fontFamily: F.black, fontSize: 14.5 }}>{t}</T>
              <T style={{ fontSize: 12.5, color: C.muted, lineHeight: 17 }}>{d}</T>
            </View>
            <View style={{ width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: on ? C.accent : C.faint, alignItems: 'center', justifyContent: 'center' }}>
              {on && <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: C.accent }} />}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function Gizlilik() {
  const ready = useReady();
  const [r, setR] = useState<Out | null>(null), [busy, setBusy] = useState(false);
  const reqs = useKanka(s => s.dms.filter(d => d.req).length), blocked = useKanka(s => s.blocked.length);
  useEffect(() => { if (ready) ask<Out>('privCfgGet', {}).then(x => x?.cfg && setR(x)); }, [ready]);
  const set = async (p: Partial<PrivCfg>) => {
    setBusy(true); const x = await ask<Out>('privCfgSet', p).catch(() => null); setBusy(false);
    if (!x || x.error) return Alert.alert('Olmadı', x?.error || 'Bağlantı yok, tekrar dene');
    setR(x); setVoice({ privCfg: x.cfg });
  };
  if (!r) return <Screen title="Gizlilik ve güvenlik"><T style={{ color: C.muted, textAlign: 'center', padding: 24 }}>Yükleniyor…</T></Screen>;
  const c = r.cfg, kimseFr = !c.frHerkes && !c.frArk && !c.frOrtak;
  return (
    <Screen title="Gizlilik ve güvenlik" sub="Sana kimin ulaşabileceğini sen seç">
      {r.minor && (
        <View style={{ flexDirection: 'row', gap: 10, padding: 12, borderRadius: 14, backgroundColor: 'rgba(255,184,107,0.1)', borderWidth: 1, borderColor: 'rgba(255,184,107,0.35)' }}>
          <Icon name="info" size={18} color="#ffb86b" />
          <T style={{ flex: 1, fontSize: 13, lineHeight: 18, color: C.ink2 }}>18 yaşından küçük olduğun için sana sadece arkadaşların mesaj atabilir, seni arayabilir ve gruba ekleyebilir.</T>
        </View>
      )}

      <Section title="Bana kim mesaj atabilir?">
        <Secenek value={c.dm} onChange={v => set({ dm: v })} options={[
          ['herkes', 'Herkes', 'Arkadaşın olmayanların mesajları isteklere düşer'],
          ['ortak', 'Ortak sunucumuz olanlar', 'Kanka HQ gibi herkese açık sunucular sayılmaz'],
          ['arkadas', 'Sadece arkadaşlarım', 'Başka kimse sana yazamaz'],
        ]} />
      </Section>
      <Section>
        <ToggleRow title="Mesaj istekleri" sub="Arkadaşın olmayanların mesajı önce isteklere düşsün, bildirim gelmesin. Kapatırsan direkt sohbetlerine gelir." value={c.istek} disabled={busy || c.dm === 'arkadas'} onChange={v => set({ istek: v })} />
        <ToggleRow title="İsteklerdeki resimleri bulanıklaştır" sub="Tanımadığın birinin resmi sen dokunana kadar bulanık görünür" value={c.bulanik} disabled={busy || c.dm === 'arkadas' || !c.istek} onChange={v => set({ bulanik: v })} />
        <Row icon="mail" title="Mesaj istekleri" sub={reqs ? `${reqs} bekleyen istek` : 'Bekleyen istek yok'} onPress={() => router.push('/istekler' as any)} last />
      </Section>

      <Section title="Bana kim arkadaşlık isteği gönderebilir?" hint={kimseFr ? 'Şu an kimse sana arkadaşlık isteği gönderemez. Arkadaş eklemek için sen istek gönderebilirsin.' : undefined}>
        <ToggleRow title="Herkes" sub="Kanka'daki herkes" value={c.frHerkes} disabled={busy} onChange={v => set({ frHerkes: v })} />
        <ToggleRow title="Arkadaşlarımın arkadaşları" sub="En az bir ortak arkadaşınız varsa" value={c.frHerkes || c.frArk} disabled={busy || c.frHerkes} onChange={v => set({ frArk: v })} />
        <ToggleRow title="Ortak sunucumuz olanlar" sub="Aynı özel sunucudaysanız (Kanka HQ sayılmaz)" value={c.frHerkes || c.frOrtak} disabled={busy || c.frHerkes} onChange={v => set({ frOrtak: v })} last />
      </Section>

      <Section title="Beni kim gruba ekleyebilir?">
        <Secenek value={c.grup} onChange={v => set({ grup: v })} options={[
          ['herkes', 'Herkes', 'Engellemediğin herkes'],
          ['arkadas', 'Sadece arkadaşlarım', 'Tanımadığın grupların içine düşmezsin'],
        ]} />
      </Section>

      <Section title="Beni kim arayabilir?">
        <Secenek value={c.arama} onChange={v => set({ arama: v })} options={[
          ['herkes', 'Mesajlaştığım herkes', 'İsteği kabul edilmemiş biri asla arayamaz'],
          ['arkadas', 'Sadece arkadaşlarım', 'Sohbet açık olsa da arkadaş değilse arayamaz'],
        ]} />
      </Section>

      <Section title="YouTube" hint="Birlikte izle YouTube'un resmi oynatıcısıyla çalışır; YouTube/Google bu sırada cihazından veri alabilir. Kapatırsan oynatıcı hiç yüklenmez. Bütün cihazlarında geçerli.">
        <ToggleRow title="YouTube içerikleri" value={c.youtube !== false} disabled={busy} onChange={v => set({ youtube: v })} last />
      </Section>

      <Section title="Diğer">
        <Row icon="game" title="Etkinlik gizliliği" sub="Oynadığın oyun ve dinlediğin şarkı kime görünsün" onPress={() => router.push('/etkinlik' as any)} />
        <Row icon="close" title="Engellediklerin" sub={blocked ? `${blocked} kişi` : 'Kimseyi engellemedin'} onPress={() => router.push('/arkadaslar' as any)} />
        <Row icon="shield" title="Hesap güvenliği" sub="Şifre, iki adımlı doğrulama, oturumlar" onPress={() => router.push('/guvenlik' as any)} last />
      </Section>
    </Screen>
  );
}
