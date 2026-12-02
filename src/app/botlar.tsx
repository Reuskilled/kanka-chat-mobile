// Bot dizini: Kanka'nın doğruladığı ve listede görünmeyi seçen botlar. Dokununca "sunucuna ekle" ekranı açılır.
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, TextInput, View } from 'react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { C, F } from '@/lib/theme';
import { abs } from '@/lib/config';
import { ask, useReady } from '@/lib/kanka';
import { Screen, Empty } from '@/components/AdminUI';
import { T } from '@/components/ui';
import { Icon } from '@/components/Icon';
import { BotBadge } from '@/components/BotParts';

type Bot = { id: string; ad: string; gorunenAd?: string; aciklama?: string; avatar?: string | null; dogrulandi?: boolean; sunucu?: number; erisim?: number };

export default function Botlar() {
  const ready = useReady();
  const [list, setList] = useState<Bot[] | null>(null);
  const [q, setQ] = useState('');
  useEffect(() => { if (ready) ask<{ apps?: Bot[] }>('appDirectory', {}).then(r => setList(r?.apps || [])); }, [ready]);
  const k = q.trim().toLocaleLowerCase('tr');
  const shown = (list || []).filter(b => !k || [b.ad, b.gorunenAd, b.aciklama].some(x => (x || '').toLocaleLowerCase('tr').includes(k)));
  return (
    <Screen title="Botlar" sub="Sunucuna eklenebilecek doğrulanmış botlar">
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, height: 44, borderRadius: 12, backgroundColor: C.field, paddingHorizontal: 12 }}>
        <Icon name="search" size={18} color={C.muted} />
        <TextInput value={q} onChangeText={setQ} placeholder="Bot ara" placeholderTextColor={C.faint} accessibilityLabel="Bot ara" autoCapitalize="none" style={{ flex: 1, color: C.ink, fontSize: 15 }} />
      </View>
      {!list ? <ActivityIndicator color={C.accent} style={{ marginTop: 30 }} /> : !shown.length ? <Empty text={list.length ? 'Aramana uyan bot yok' : 'Henüz dizinde bot yok'} /> : shown.map(b => (
        <Pressable key={b.id} accessibilityRole="button" accessibilityLabel={`${b.gorunenAd || b.ad}, sunucuna ekle`} onPress={() => router.push({ pathname: '/bot-ekle', params: { id: b.id } })}
          style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 14, backgroundColor: pressed ? C.hover : C.card })}>
          <View style={{ width: 48, height: 48, borderRadius: 24, overflow: 'hidden', backgroundColor: C.hover, alignItems: 'center', justifyContent: 'center' }}>
            {b.avatar ? <Image source={{ uri: abs(b.avatar) || undefined }} style={{ width: '100%', height: '100%' }} contentFit="cover" /> : <Icon name="zap" size={22} />}
          </View>
          <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><T numberOfLines={1} style={{ flexShrink: 1, fontFamily: F.black, fontSize: 15 }}>{b.gorunenAd || b.ad}</T><BotBadge verified={!!b.dogrulandi} /></View>
            {!!b.aciklama && <T numberOfLines={2} style={{ fontSize: 13, color: C.muted }}>{b.aciklama}</T>}
            <T style={{ fontSize: 12, color: C.faint }}>{b.sunucu ?? 0} sunucuda</T>
          </View>
          <View style={{ paddingHorizontal: 12, height: 32, borderRadius: 16, backgroundColor: C.accent, justifyContent: 'center' }}><T style={{ fontSize: 12.5, fontFamily: F.black, color: C.onAccent }}>Ekle</T></View>
        </Pressable>
      ))}
    </Screen>
  );
}
