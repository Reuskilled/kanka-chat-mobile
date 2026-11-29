import { useCallback, useEffect, useState } from 'react';
import { Alert, FlatList, Pressable, RefreshControl, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, F } from '@/lib/theme';
import { ask, fire, onSocket, useKanka } from '@/lib/kanka';
import { when } from '@/lib/time';
import { T } from '@/components/ui';
import { Avatar } from '@/components/Avatar';

type Entry = { id: string; t: string; from: string; text: string; ch?: string | null; sid?: string | null; mid?: string | null; at: number; seen?: boolean };

export default function Bildirimler() {
  const insets = useSafeAreaInsets();
  const users = useKanka(s => s.users);
  const [list, setList] = useState<Entry[] | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setBusy(true);
    const r = await ask<{ list?: Entry[] }>('inbox', null);
    setBusy(false);
    setList((r?.list || []).sort((a, b) => b.at - a.at));
    fire('inboxSeen');
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));
  // Basılı tut: tek bildirimi sil · üstteki düğme: hepsini temizle
  const del = async (eid: string) => {
    const r = await ask<{ ok?: boolean }>('inboxDel', eid);
    if (!r?.ok) return Alert.alert('Silinemedi', 'Bağlantını kontrol et.');
    setList(l => (eid === '*' ? [] : (l || []).filter(x => x.id !== eid)));
  };
  const askDel = (e: Entry) => Alert.alert('Bildirimi sil', 'Bu bildirim listeden kaldırılsın mı?', [{ text: 'Vazgeç', style: 'cancel' }, { text: 'Sil', style: 'destructive', onPress: () => del(e.id) }]);
  const askAll = () => Alert.alert('Tümünü temizle', 'Bütün bildirimlerin silinsin mi?', [{ text: 'Vazgeç', style: 'cancel' }, { text: 'Temizle', style: 'destructive', onPress: () => del('*') }]);
  // Başka cihazda silinirse burada da kalksın
  useEffect(() => onSocket('inboxDel', (eid: string) => setList(l => (eid === '*' ? [] : (l || []).filter(x => x.id !== eid)))), []);

  return (
    <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: insets.top }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingTop: 14, paddingBottom: 8 }}>
        <T accessibilityRole="header" style={{ fontFamily: F.black, fontSize: 26, flex: 1 }}>Bildirimler</T>
        {!!list?.length && <Pressable accessibilityRole="button" onPress={askAll} hitSlop={8} style={({ pressed }) => ({ paddingHorizontal: 12, paddingVertical: 7, borderRadius: 10, backgroundColor: pressed ? C.hover : C.card })}><T style={{ fontFamily: F.heavy, fontSize: 13, color: C.muted }}>Tümünü temizle</T></Pressable>}
      </View>
      <FlatList
        data={list || []}
        keyExtractor={e => e.id}
        refreshControl={<RefreshControl refreshing={busy} onRefresh={load} tintColor={C.accent} colors={[C.accent]} />}
        renderItem={({ item: e }) => (
          <Pressable accessibilityRole="button" accessibilityHint="Basılı tutunca silinir" onLongPress={() => askDel(e)} onPress={() => e.ch && router.push({ pathname: '/kanal/[id]', params: { id: e.ch, ...(e.mid ? { m: e.mid } : {}) } })}
            style={({ pressed }) => ({ flexDirection: 'row', gap: 12, paddingHorizontal: 14, paddingVertical: 12, backgroundColor: pressed ? C.hover : e.seen ? 'transparent' : 'rgba(212,255,0,0.05)' })}>
            <Avatar name={e.from} size={44} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <T style={{ fontSize: 14.5, lineHeight: 20 }} numberOfLines={3}>
                <T style={{ fontSize: 14.5, fontFamily: F.black }}>{users[e.from]?.displayName || e.from}</T> {e.text}
              </T>
              <T style={{ fontSize: 12, color: C.faint, marginTop: 2 }}>{when(e.at)}</T>
            </View>
            {!e.seen && <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: C.accent, marginTop: 6 }} />}
          </Pressable>
        )}
        ListEmptyComponent={list ? <T style={{ color: C.muted, textAlign: 'center', padding: 32 }}>Yeni bildirimin yok.</T> : undefined}
      />
    </View>
  );
}
