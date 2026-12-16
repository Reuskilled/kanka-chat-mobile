import { useSolaKaydir } from '@/lib/kaydir';
import { useEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, F } from '@/lib/theme';
import { useKanka, dmPeers, activityText, displayName, isUnread, decPrev, markRead } from '@/lib/kanka';
import { KaydirSatir } from '@/components/KaydirSatir';
import type { Inner } from '@/lib/e2e';
import type { Dm } from '@/lib/types';
import { T, IconButton } from '@/components/ui';
import { Icon } from '@/components/Icon';
import { Avatar } from '@/components/Avatar';
import { AfisArka, Isim } from '@/components/Kozmetik';
import { when } from '@/lib/time';
import { takimYukle, useTakim } from '@/lib/takim';

function DmRow({ d }: { d: Dm }) {
  const me = useKanka(s => s.me)!;
  const users = useKanka(s => s.users);
  const pres = useKanka(s => s.presence);
  const last = useKanka(s => Math.max(s.lastMsg[d.id] || 0, d.last || 0));
  const unread = useKanka(s => isUnread(s, d.id));
  const cnt = useKanka(s => s.dmCnt[d.id] || 0);
  const group = !d.with;
  const other = d.with || dmPeers(d.id).find(n => n !== me) || '';
  const u = users[other];
  const act = !group ? activityText(u) : '';
  const p = d.prev;
  const who = p?.a ? (p.a === me ? 'Sen: ' : group ? `${displayName(p.a)}: ` : '') : '';
  // Şifreli son mesaj bu cihazda açılıp yazılır; açılamazsa sadece "Mesaj" (şifreleme gözüne sokulmaz)
  const em = p?.em, pdec = useKanka(s => (em ? s.dec[em.id] : undefined));
  useEffect(() => { if (em && !pdec) decPrev(d.id, em); }, [em, pdec, d.id]);
  const inner = pdec && 'inner' in pdec ? (pdec as { inner: Inner }).inner : null;
  const prevText = p ? (p.e ? (inner ? inner.t || (inner.g ? 'GIF' : inner.au ? 'Sesli mesaj' : inner.f ? 'Dosya' : 'Mesaj') : 'Mesaj') : p.t || '') : '';
  const off = !group && (!pres[other] || pres[other] === 'offline');
  const title = group ? d.name || (d.members || []).filter(n => n !== me).join(', ') : u?.displayName || other;
  // Sağa kaydır: okundu işaretle (okunmamış varsa)
  return (
    <KaydirSatir radius={0} bg={C.bg} sag={unread ? { t: 'Okundu', ic: 'check', c: '#2563eb', on: () => markRead(d.id) } : null}>
    <Pressable accessibilityRole="button" accessibilityLabel={`${title} ile sohbet`} onPress={() => router.push({ pathname: '/kanal/[id]', params: { id: d.id } })}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 10, backgroundColor: pressed ? C.hover : 'transparent', opacity: off ? 0.6 : 1 })}>
      {!group && <AfisArka id={u?.nameBanner} radius={0} />}
      {group ? (
        d.ekip ? <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: C.accent, alignItems: 'center', justifyContent: 'center' }}><T style={{ fontSize: 23 }}>{d.ekip.emoji || '🎯'}</T></View>
        : <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: '#475569', alignItems: 'center', justifyContent: 'center' }}><Icon name="users" size={22} /></View>
      ) : <Avatar name={other} size={48} status />}
      <View style={{ flex: 1, minWidth: 0 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          {group ? <T numberOfLines={1} style={{ flexShrink: 1, fontFamily: unread ? F.black : F.heavy, fontSize: 15.5 }}>{title}</T> : <Isim name={other} style={{ flexShrink: 1, fontFamily: unread ? F.black : F.heavy, fontSize: 15.5, color: C.ink }} />}
          <T style={{ marginLeft: 'auto', fontSize: 12, color: unread ? C.accent : C.faint, fontFamily: F.bold }}>{last ? when(last) : ''}</T>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          {prevText ? <T numberOfLines={1} style={{ flex: 1, fontSize: 13, color: unread ? C.ink : C.muted, fontFamily: unread ? F.heavy : F.regular }}>{who}{prevText}</T>
            : act ? <T numberOfLines={1} style={{ flex: 1, fontSize: 12.5, color: C.online, fontFamily: F.bold }}>{act}</T>
            : u?.status ? <T numberOfLines={1} style={{ flex: 1, fontSize: 13, color: C.muted }}>{u.status}</T>
            : group ? <T style={{ flex: 1, fontSize: 13, color: C.muted }}>{(d.members || []).length} kişi</T> : <View style={{ flex: 1 }} />}
          {unread && !cnt && <View accessibilityLabel="Yeni mesaj" style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: C.accent }} />}
          {unread && cnt > 0 && <View accessibilityLabel={`${cnt} yeni mesaj`} style={{ minWidth: 20, height: 20, borderRadius: 10, paddingHorizontal: 6, backgroundColor: C.danger, alignItems: 'center', justifyContent: 'center' }}>
            <T style={{ fontSize: 11, fontFamily: F.black, color: '#fff' }}>{cnt > 99 ? '99+' : cnt}</T>
          </View>}
        </View>
      </View>
    </Pressable>
    </KaydirSatir>
  );
}

export default function Mesajlar() {
  const insets = useSafeAreaInsets();
  const solaKaydir = useSolaKaydir(); // sola kaydır: en son açık sohbete dön
  const dms = useKanka(s => s.dms);
  const friends = useKanka(s => s.friends);
  const pres = useKanka(s => s.presence);
  const users = useKanka(s => s.users);
  const lastMsg = useKanka(s => s.lastMsg);
  const me = useKanka(s => s.me);
  const reqIn = useKanka(s => s.reqIn.length);
  const istek = useMemo(() => dms.filter(d => d.req), [dms]);
  const tkOzet = useTakim(s => s.ozet), tkSay = tkOzet.toplam || 0;
  const tkTop = useMemo(() => Object.entries(tkOzet.oyunlar || {}).sort((a, b) => b[1] - a[1])[0], [tkOzet]);
  const hazirMi = useKanka(s => s.connected && s.phase === 'in');
  useEffect(() => { if (hazirMi) takimYukle(); }, [hazirMi]);
  const [q, setQ] = useState('');

  const list = useMemo(() => {
    const qq = q.trim().toLocaleLowerCase('tr');
    return dms
      .filter(d => !d.req)
      .filter(d => !qq || (d.with || d.name || '').toLocaleLowerCase('tr').includes(qq) || (users[d.with || '']?.displayName || '').toLocaleLowerCase('tr').includes(qq))
      .sort((a, b) => Math.max(lastMsg[b.id] || 0, b.last || 0) - Math.max(lastMsg[a.id] || 0, a.last || 0));
  }, [dms, q, lastMsg, users]);
  const onlineFriends = friends.filter(f => pres[f] && pres[f] !== 'offline').slice(0, 20);

  return (
    <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: insets.top }} {...solaKaydir}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, paddingTop: 14, paddingBottom: 6 }}>
        <T accessibilityRole="header" style={{ flex: 1, fontFamily: F.black, fontSize: 26 }}>Mesajlar</T>
        <View>
          <IconButton label={reqIn ? `Arkadaşlar, ${reqIn} yeni istek` : 'Arkadaşlar'} bg={C.field} onPress={() => router.push('/arkadaslar' as any)}><Icon name="userAdd" size={20} /></IconButton>
          {reqIn > 0 && <View pointerEvents="none" style={{ position: 'absolute', top: -2, right: -2, minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 4, backgroundColor: C.danger, alignItems: 'center', justifyContent: 'center' }}><T style={{ fontSize: 10.5, fontFamily: F.black, color: '#fff' }}>{reqIn}</T></View>}
        </View>
        <IconButton label="Yeni mesaj" bg={C.accent} onPress={() => router.push('/yeni-mesaj' as any)}><Icon name="pen" size={20} color={C.onAccent} stroke={2.4} /></IconButton>
      </View>
      <View style={{ paddingHorizontal: 14, paddingVertical: 8 }}>
        <View style={{ height: 42, borderRadius: 12, backgroundColor: C.field, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12 }}>
          <Icon name="search" size={17} color={C.muted} />
          <TextInput value={q} onChangeText={setQ} placeholder="Kişi ya da sohbet ara" placeholderTextColor={C.faint} accessibilityLabel="Sohbet ara"
            style={{ flex: 1, color: C.ink, fontFamily: F.regular, fontSize: 14.5 }} />
        </View>
      </View>
      {onlineFriends.length > 0 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, flexShrink: 0, minHeight: 104, borderBottomWidth: 1, borderBottomColor: C.line }} contentContainerStyle={{ gap: 14, paddingHorizontal: 14, paddingBottom: 12, paddingTop: 6, alignItems: 'flex-start' }}>{/* sabit yükseklik: iPhone'da isimler alttan kesiliyordu */}
          {onlineFriends.map(f => (
            <Pressable key={f} accessibilityRole="button" accessibilityLabel={`${users[f]?.displayName || f} ile sohbet`} onPress={() => me && router.push({ pathname: '/kanal/[id]', params: { id: 'dm:' + [me, f].sort().join('|') } })} style={{ width: 62, height: 84, alignItems: 'center', gap: 6 }}>
              <Avatar name={f} size={56} status />
              <T numberOfLines={1} style={{ fontSize: 12, lineHeight: 16, fontFamily: F.bold, maxWidth: 62 }}>{users[f]?.displayName || f}</T>
            </Pressable>
          ))}
        </ScrollView>
      )}
      <FlatList
        data={list}
        keyExtractor={d => d.id}
        renderItem={({ item }) => <DmRow d={item} />}
        ListHeaderComponent={!q.trim() ? (<View>
          <Pressable accessibilityRole="button" accessibilityLabel={tkSay ? `Takım Bul, ${tkSay} açık ilan` : 'Takım Bul'} onPress={() => router.push('/takim' as any)}
            style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 10, backgroundColor: pressed ? C.hover : 'transparent' })}>
            <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: '#ff5c7a', alignItems: 'center', justifyContent: 'center' }}><T style={{ fontSize: 22 }}>🎯</T></View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <T style={{ fontFamily: F.black, fontSize: 15.5 }}>Takım Bul</T>
              <T numberOfLines={1} style={{ fontSize: 13, color: C.muted }}>{tkSay ? `${tkSay} ilan açık${tkTop ? ` · ${tkTop[0]} ${tkTop[1]}` : ''}` : 'Oyun arkadaşı bul, sesli takım kur'}</T>
            </View>
            {tkSay > 0 && <View style={{ minWidth: 22, height: 22, borderRadius: 11, paddingHorizontal: 6, backgroundColor: '#ff5c7a', alignItems: 'center', justifyContent: 'center' }}><T style={{ fontSize: 12, fontFamily: F.black, color: '#fff' }}>{tkSay}</T></View>}
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel={istek.length ? `Mesaj istekleri, ${istek.length} istek` : 'Mesaj istekleri'} onPress={() => router.push('/istekler' as any)}
            style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 10, backgroundColor: pressed ? C.hover : 'transparent' })}>
            <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: istek.length ? C.accent : C.field, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="mail" size={21} color={istek.length ? C.onAccent : C.muted} />
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <T style={{ fontFamily: istek.length ? F.black : F.heavy, fontSize: 15.5 }}>Mesaj istekleri</T>
              <T numberOfLines={1} style={{ fontSize: 13, color: C.muted }}>{istek.length ? istek.slice(0, 3).map(d => users[d.with || '']?.displayName || d.with).join(', ') + (istek.length > 3 ? '…' : '') : 'Arkadaşın olmayanlardan gelen mesajlar'}</T>
            </View>
            {istek.length > 0 && <View style={{ minWidth: 22, height: 22, borderRadius: 11, paddingHorizontal: 6, backgroundColor: C.accent, alignItems: 'center', justifyContent: 'center' }}><T style={{ fontSize: 12, fontFamily: F.black, color: C.onAccent }}>{istek.length}</T></View>}
          </Pressable>
        </View>) : undefined}
        contentContainerStyle={{ paddingTop: 4, paddingBottom: 16 }}
        ListEmptyComponent={<T style={{ color: C.muted, textAlign: 'center', padding: 32 }}>Henüz bir sohbetin yok.</T>}
      />
    </View>
  );
}
