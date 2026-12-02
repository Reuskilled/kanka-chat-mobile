// Botu sunucuna ekle (webdeki "bot yetkilendirme" penceresi): kankahq.com/bot-ekle/<id>?izin=… linkleri ve bot dizini buraya gelir.
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, View } from 'react-native';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { C, F } from '@/lib/theme';
import { abs } from '@/lib/config';
import { ask, selectServer, useReady } from '@/lib/kanka';
import { PERMS } from '@/lib/admin';
import { Screen, Section, ToggleRow, Empty } from '@/components/AdminUI';
import { T, Button } from '@/components/ui';
import { Icon } from '@/components/Icon';
import { BotBadge } from '@/components/BotParts';

type App = { id: string; ad: string; gorunenAd?: string; aciklama?: string; avatar?: string | null; sahip?: string; dogrulandi?: boolean };
type Info = { ok?: boolean; error?: string; app?: App; izinler?: string[]; tumIzinler?: string[]; erisim?: number; esik?: number;
  sunucular?: { id: string; ad: string; simge?: string; simgeImg?: string | null; var?: boolean; uye?: number }[] };

export default function BotEkle() {
  const { id, izin } = useLocalSearchParams<{ id: string; izin?: string }>();
  const ready = useReady();
  const [info, setInfo] = useState<Info | null>(null);
  const [srv, setSrv] = useState<string | null>(null);
  const [perms, setPerms] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!ready || !id) return;
    ask<Info>('appInfo', { id, perms: String(izin || '').split(',').filter(Boolean) }).then(r => {
      setInfo(r || { error: 'Bot bulunamadı' });
      setPerms(r?.izinler || []);
      const ilk = r?.sunucular?.find(s => !s.var); if (ilk) setSrv(ilk.id);
    });
  }, [ready, id, izin]);
  const a = info?.app;
  if (!info) return <Screen title="Bot ekle"><ActivityIndicator color={C.accent} style={{ marginTop: 40 }} /></Screen>;
  if (info.error || !a) return <Screen title="Bot ekle"><Empty text={info.error || 'Bot bulunamadı'} /></Screen>;
  const add = async () => {
    if (!srv) return;
    setBusy(true);
    const r = await ask<{ ok?: boolean; error?: string; serverId?: string }>('appAuthorize', { id: a.id, serverId: srv, perms });
    setBusy(false);
    if (r?.error || !r?.ok) return Alert.alert('Eklenemedi', r?.error || 'Bir şeyler ters gitti');
    Alert.alert('Eklendi', `${a.gorunenAd || a.ad} sunucuna katıldı.`);
    selectServer(srv); router.dismissTo('/');
  };
  const lbl = (p: string) => PERMS.find(x => x[0] === p);
  const list = info.sunucular || [];
  return (
    <Screen title="Bot ekle" sub="Sunucuna bir bot ekliyorsun">
      <View style={{ alignItems: 'center', gap: 8, paddingVertical: 6 }}>
        <View style={{ width: 76, height: 76, borderRadius: 38, overflow: 'hidden', backgroundColor: C.hover, alignItems: 'center', justifyContent: 'center' }}>
          {a.avatar ? <Image source={{ uri: abs(a.avatar) || undefined }} style={{ width: '100%', height: '100%' }} contentFit="cover" /> : <Icon name="zap" size={30} />}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><T style={{ fontFamily: F.black, fontSize: 20 }}>{a.gorunenAd || a.ad}</T><BotBadge verified={!!a.dogrulandi} /></View>
        {!!a.aciklama && <T style={{ color: C.ink2, textAlign: 'center' }}>{a.aciklama}</T>}
        {!!a.sahip && <T style={{ fontSize: 12.5, color: C.muted }}>Geliştirici: @{a.sahip}</T>}
        {!a.dogrulandi && <T style={{ fontSize: 12.5, color: '#f6c445', textAlign: 'center' }}>Doğrulanmamış bot: Kanka henüz incelemedi. Tanıdığın bir geliştiricininse ekle.</T>}
      </View>
      <Section title="Hangi sunucuya?">
        {!list.length ? <Empty text="Bot ekleyebileceğin sunucu yok. Bunun için bir sunucuda 'Sunucuyu yönet' yetkin olmalı." />
          : list.map((s, i) => (
            <Pressable key={s.id} accessibilityRole="radio" accessibilityState={{ selected: srv === s.id, disabled: !!s.var }} disabled={!!s.var} onPress={() => setSrv(s.id)}
              style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, opacity: s.var ? 0.5 : 1, backgroundColor: pressed ? C.hover : 'transparent', borderBottomWidth: i === list.length - 1 ? 0 : 1, borderBottomColor: C.line })}>
              <View style={{ width: 36, height: 36, borderRadius: 11, overflow: 'hidden', backgroundColor: C.hover, alignItems: 'center', justifyContent: 'center' }}>
                {s.simgeImg ? <Image source={{ uri: abs(s.simgeImg) || undefined }} style={{ width: '100%', height: '100%' }} /> : <T style={{ fontFamily: F.black }}>{s.simge || s.ad.slice(0, 1)}</T>}
              </View>
              <View style={{ flex: 1 }}><T numberOfLines={1} style={{ fontFamily: F.heavy }}>{s.ad}</T><T style={{ fontSize: 12.5, color: C.muted }}>{s.var ? 'Bot zaten burada' : `${s.uye ?? 0} üye`}</T></View>
              <View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: srv === s.id ? C.accent : C.line, alignItems: 'center', justifyContent: 'center' }}>{srv === s.id && <View style={{ width: 11, height: 11, borderRadius: 6, backgroundColor: C.accent }} />}</View>
            </Pressable>
          ))}
      </Section>
      <Section title="Botun isteyeceği yetkiler" hint="İstemediğin yetkiyi kapatabilirsin. Botun rolünü sonra Roller'den de değiştirebilirsin.">
        {(info.tumIzinler || []).filter(p => perms.includes(p) || (info.izinler || []).includes(p) || ['sendMessages', 'readHistory', 'viewChannels'].includes(p)).map((p, i, arr) => (
          <ToggleRow key={p} title={lbl(p)?.[1] || p} sub={lbl(p)?.[2]} value={perms.includes(p)} onChange={v => setPerms(v ? [...perms, p] : perms.filter(x => x !== p))} last={i === arr.length - 1} />
        ))}
      </Section>
      <Button title={busy ? 'Ekleniyor…' : 'Yetkilendir ve ekle'} busy={busy} disabled={!srv} onPress={add} />
    </Screen>
  );
}
