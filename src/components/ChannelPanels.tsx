// Kanal üst çubuğundaki paneller: üye listesi ve mesaj arama
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Animated, Easing, FlatList, KeyboardAvoidingView, Linking, Modal, PanResponder, Platform, Pressable, TextInput, View, useWindowDimensions } from 'react-native';
import { Image } from 'expo-image';
import { abs } from '@/lib/config';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, F } from '@/lib/theme';
import { RoleIcon } from './RoleIcon';
import { Medal, sortBadges } from './Medal';
import { ROZET_SVG, ROZET_NADIR_LIST } from '@/lib/rozet.gen';
import { activityText, ask, groupUpdate, openUser, useKanka } from '@/lib/kanka';
import { can } from '@/lib/admin';
import type { Msg, Server } from '@/lib/types';
import { dayLabel, clock } from '@/lib/time';
import { T, IconButton, Field, Button } from './ui';
import { Chips, Sheet } from './AdminUI';
import { Avatar } from './Avatar';
import { Icon } from './Icon';
import { Message } from './Message';
import { BotBadge } from './BotParts';
import { AfisArka, Isim } from '@/components/Kozmetik';
import { UserTag } from '@/components/TagChip';

// Sağdan açılan panel (Discord'daki üye listesi gibi): sağa kaydırınca ya da soldaki boşluğa dokununca kapanır
function Panel({ open, onClose, title, sub, children }: { open: boolean; onClose: () => void; title: string; sub?: string; children: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  const { width: W } = useWindowDimensions();
  const PW = Math.min(W, Math.max(320, Math.round(W * 0.9)));
  const [goster, setGoster] = useState(open);
  if (open && !goster) setGoster(true);
  const [x] = useState(() => new Animated.Value(PW));
  const r = useRef({ PW, close: onClose, kapaniyor: false });
  useEffect(() => { r.current.PW = PW; r.current.close = onClose; });
  useEffect(() => {
    if (open) { r.current.kapaniyor = false; x.setValue(r.current.PW); Animated.timing(x, { toValue: 0, duration: 220, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start(); }
    else Animated.timing(x, { toValue: r.current.PW, duration: r.current.kapaniyor ? 0 : 180, easing: Easing.in(Easing.quad), useNativeDriver: true }).start(() => setGoster(false));
  }, [open, x]);
  const kapat = useCallback(() => {
    if (r.current.kapaniyor) return; r.current.kapaniyor = true;
    Animated.timing(x, { toValue: r.current.PW, duration: 170, easing: Easing.in(Easing.quad), useNativeDriver: true }).start(() => r.current.close());
  }, [x]);
  // eslint-disable-next-line react-hooks/refs
  const [pan] = useState(() => PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) => g.dx > 12 && g.dx > Math.abs(g.dy) * 1.6,
    onPanResponderTerminationRequest: () => false,
    onPanResponderMove: (_, g) => x.setValue(Math.max(0, g.dx)),
    onPanResponderRelease: (_, g) => {
      if (g.dx > r.current.PW * 0.3 || (g.dx > 40 && g.vx > 0.5)) kapat();
      else Animated.spring(x, { toValue: 0, useNativeDriver: true, bounciness: 0, speed: 18 }).start();
    },
    onPanResponderTerminate: () => Animated.spring(x, { toValue: 0, useNativeDriver: true }).start(),
  }));
  const dim = x.interpolate({ inputRange: [0, PW], outputRange: [1, 0], extrapolate: 'clamp' });
  return (
    <Modal visible={goster} transparent animationType="none" onRequestClose={kapat} statusBarTranslucent>
      <Animated.View style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(0,0,0,0.55)', opacity: dim }}>
        <Pressable accessibilityLabel="Kapat" onPress={kapat} style={{ flex: 1 }} />
      </Animated.View>
      <Animated.View {...pan.panHandlers} style={{ position: 'absolute', top: 0, bottom: 0, right: 0, width: PW, transform: [{ translateX: x }], backgroundColor: C.bg, borderTopLeftRadius: PW < W ? 18 : 0, borderBottomLeftRadius: PW < W ? 18 : 0, overflow: 'hidden' }}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, paddingTop: insets.top }}>
          <View style={{ height: 60, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 8, backgroundColor: C.panel, borderBottomWidth: 1, borderBottomColor: C.line }}>
            <View style={{ flex: 1, minWidth: 0, paddingLeft: 8 }}>
              <T accessibilityRole="header" numberOfLines={1} style={{ fontFamily: F.black, fontSize: 17 }}>{title}</T>
              {!!sub && <T numberOfLines={1} style={{ fontSize: 12, color: C.muted }}>{sub}</T>}
            </View>
            <IconButton label="Kapat" onPress={kapat}><Icon name="close" stroke={2.4} /></IconButton>
          </View>
          <View style={{ flex: 1, paddingBottom: insets.bottom }}>{children}</View>
        </KeyboardAvoidingView>
      </Animated.View>
    </Modal>
  );
}

type MRow = { k: 'h'; id: string; label: string; icon?: string | null } | { k: 'u'; id: string; n: string; color?: string; role?: string };

// Üyeler: çevrimiçi olanlar öne çıkan rollerine göre gruplanır (webdeki gibi), çevrimdışılar en altta
export function MembersPanel({ s, open, onClose }: { s: Server; open: boolean; onClose: () => void }) {
  const users = useKanka(st => st.users), presence = useKanka(st => st.presence);
  const [q, setQ] = useState('');
  const rows = useMemo(() => {
    if (!open) return [];
    const k = q.trim().toLocaleLowerCase('tr');
    const roles = s.customRoles || [];
    const top = (n: string) => { // üyenin en üstteki rolü (listede önce gelen daha yüksek)
      const mine = s.memberRoles?.[n] || [];
      return roles.find(r => mine.includes(r.id));
    };
    const all = s.members.filter(n => !k || n.toLocaleLowerCase('tr').includes(k) || (users[n]?.displayName || '').toLocaleLowerCase('tr').includes(k));
    const on = (n: string) => !!presence[n] && presence[n] !== 'offline' && presence[n] !== 'invisible';
    const dn = (n: string) => users[n]?.displayName || n;
    const groups = new Map<string, { label: string; icon: string | null; list: string[]; order: number }>();
    const off: string[] = [];
    for (const n of all) {
      if (!on(n)) { off.push(n); continue; }
      const h = roles.find(r => r.hoist && (s.memberRoles?.[n] || []).includes(r.id));
      const key = h ? h.id : '_on', order = h ? roles.indexOf(h) : 1e4;
      if (!groups.has(key)) groups.set(key, { label: h ? h.name : 'Çevrimiçi', icon: h?.icon || null, list: [], order });
      groups.get(key)!.list.push(n);
    }
    const out: MRow[] = [];
    for (const [key, g] of [...groups.entries()].sort((a, b) => a[1].order - b[1].order)) {
      out.push({ k: 'h', id: 'h' + key, label: `${g.label.toLocaleUpperCase('tr')} — ${g.list.length}`, icon: g.icon });
      for (const n of g.list.sort((a, b) => dn(a).localeCompare(dn(b), 'tr'))) { const r = top(n); out.push({ k: 'u', id: n, n, color: roles.find(x => x.color && (s.memberRoles?.[n] || []).includes(x.id))?.color, role: r?.name }); }
    }
    if (off.length) {
      out.push({ k: 'h', id: 'hoff', label: `ÇEVRİMDIŞI — ${off.length}` });
      for (const n of off.sort((a, b) => dn(a).localeCompare(dn(b), 'tr')).slice(0, 400)) out.push({ k: 'u', id: n, n, role: top(n)?.name });
    }
    return out;
  }, [open, s, users, presence, q]);
  const onlineN = s.members.filter(n => presence[n] && presence[n] !== 'offline').length;
  // Alt satır: özel durum > oynadığı/dinlediği > boşta/rahatsız etmeyin (rol adı değil; rol başlıkta ve renkte görünür)
  const subOf = (n: string) => {
    const u = users[n]; if (u?.status) return u.status;
    const a = activityText(u); if (a) return a;
    const p = presence[n]; return p === 'idle' ? 'Boşta' : p === 'dnd' ? 'Rahatsız etmeyin' : '';
  };
  return (
    <Panel open={open} onClose={onClose} title="Üyeler" sub={`${s.members.length} üye · ${onlineN} çevrimiçi`}>
      <View style={{ padding: 12 }}>
        <View style={{ height: 44, borderRadius: 14, backgroundColor: C.card, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12 }}>
          <Icon name="search" size={18} color={C.muted} />
          <TextInput value={q} onChangeText={setQ} placeholder="Üye ara" placeholderTextColor={C.faint} accessibilityLabel="Üye ara" autoCapitalize="none" autoCorrect={false} style={{ flex: 1, color: C.ink, fontSize: 15 }} />
        </View>
      </View>
      <FlatList data={rows} keyExtractor={r => r.id} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 8, paddingBottom: 24 }}
        ListEmptyComponent={<T style={{ color: C.muted, textAlign: 'center', padding: 24 }}>Kimse bulunamadı</T>}
        renderItem={({ item }) => item.k === 'h' ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingTop: 14, paddingBottom: 6 }}>
            <RoleIcon icon={item.icon} size={12} />
            <T style={{ fontSize: 11.5, fontFamily: F.black, color: C.muted, letterSpacing: 0.6 }}>{item.label}</T>
          </View>
        ) : (
          <Pressable accessibilityRole="button" accessibilityLabel={`${users[item.n]?.displayName || item.n} profilini aç`} onPress={() => { onClose(); setTimeout(() => openUser(item.n), Platform.OS === 'ios' ? 450 : 0); }}
            style={({ pressed }) => ({ height: 52, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 10, borderRadius: 10, backgroundColor: pressed ? C.hover : 'transparent', opacity: presence[item.n] && presence[item.n] !== 'offline' ? 1 : 0.55 })}>
            <AfisArka id={users[item.n]?.nameBanner} />
            <Avatar name={item.n} size={36} status />
            <View style={{ flex: 1, minWidth: 0 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Isim name={item.n} style={{ flexShrink: 1, fontFamily: F.heavy, fontSize: 15, color: item.color || C.ink }} />
                {item.n === s.owner && <Icon name="crown" size={14} color="#facc15" />}
                <UserTag name={item.n} small />
                {(() => { const tb = sortBadges(users[item.n]?.badges || []).find(k => ROZET_SVG[k] && ROZET_NADIR_LIST.includes(k)); return tb ? <Medal k={tb} size={18} still /> : null; })()}
                {!!users[item.n]?.bot && <BotBadge verified={typeof users[item.n]?.bot === 'object' && !!(users[item.n]!.bot as any).dogrulandi} />}
              </View>
              {!!subOf(item.n) && <T numberOfLines={1} style={{ fontSize: 12.5, color: C.muted }}>{subOf(item.n)}</T>}
            </View>
          </Pressable>
        )} />
    </Panel>
  );
}

// Bu kanaldaki mesajlarda ara (sunucu son 50 eşleşmeyi döndürür)
type MItem = { id: string; author: string | null; time: number; type: string; url: string; thumb?: string; name?: string; size?: number; title?: string; site?: string; img?: string | null; text?: string };
const fmtSz = (n?: number) => !n ? '' : n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`;
type Tab = 'msg' | 'media' | 'files' | 'links';
// Ara: mesajlar, kanalda paylaşılan fotoğraf/video, dosyalar ve bağlantılar (webdeki "Medya" gibi)
export function SearchPanel({ chId, title, open, onClose, start = 'msg' }: { chId: string; title: string; open: boolean; onClose: () => void; start?: Tab }) {
  const isDm = /^(dm|g):/.test(chId);
  const [tab, setTab] = useState<Tab>(start);
  const [q, setQ] = useState(''), [res, setRes] = useState<Msg[] | null>(null), [busy, setBusy] = useState(false);
  const [items, setItems] = useState<MItem[] | null>(null), [more, setMore] = useState(false), [cursor, setCursor] = useState<string | null>(null), [mErr, setMErr] = useState<string | null>(null), [e2eNote, setE2e] = useState(false);
  const seq = useRef(0);
  const loadMedia = async (t: Tab, text: string, before: string | null) => {
    const my = ++seq.current; setBusy(true); setMErr(null);
    const r = await ask<{ items?: MItem[]; more?: boolean; cursor?: string; e2e?: boolean; error?: string }>('chanMedia', { chId, tab: t, q: text.trim(), before });
    if (my !== seq.current) return;
    setBusy(false);
    if (r?.error) return setMErr(r.error);
    setItems(cur => (before && cur ? [...cur, ...(r?.items || [])] : r?.items || [])); setMore(!!r?.more); setCursor(r?.cursor || null); setE2e(!!r?.e2e);
  };
  const run = async (text: string, t: Tab = tab) => {
    if (t !== 'msg') return loadMedia(t, text, null);
    const v = text.trim(); if (!v) { setRes(null); return; }
    const my = ++seq.current; setBusy(true);
    const r = await ask<Msg[] | { error?: string }>('search', v);
    if (my !== seq.current) return;
    setBusy(false); setRes(Array.isArray(r) ? r : []);
  };
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onChange = (t: string) => { setQ(t); if (timer.current) clearTimeout(timer.current); timer.current = setTimeout(() => run(t), 350); };
  const pick = (t: Tab) => { setTab(t); setItems(null); setRes(null); if (t !== 'msg') loadMedia(t, q, null); else if (q.trim()) run(q, 'msg'); };
  const onShow = () => { const t = isDm && start === 'msg' ? 'media' : start; setTab(t); if (t !== 'msg') loadMedia(t, '', null); };
  const close = () => { setQ(''); setRes(null); setItems(null); onClose(); };
  useEffect(() => { if (!open) return; const t = setTimeout(onShow, 0); return () => clearTimeout(t); }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const tabs: [Tab, string][] = [...(isDm ? [] : [['msg', 'Mesajlar'] as [Tab, string]]), ['media', 'Medya'], ['files', 'Dosyalar'], ['links', 'Bağlantılar']];
  const go = (it: MItem) => { close(); setTimeout(() => router.push({ pathname: '/kanal/[id]', params: { id: chId, m: it.id } }), 300); };
  const W = 3, size = '33.33%' as const;
  return (
    <Panel open={open} onClose={close} title={tab === 'msg' ? 'Mesajlarda ara' : 'Paylaşılanlar'} sub={isDm ? title : '#' + title}>
      <View style={{ padding: 12, gap: 10 }}>
        <Chips value={tab} options={tabs} onChange={pick} />
        <View style={{ height: 46, borderRadius: 14, backgroundColor: C.card, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12 }}>
          <Icon name="search" size={18} color={C.muted} />
          <TextInput value={q} onChangeText={onChange} onSubmitEditing={() => run(q)} autoFocus={tab === 'msg'} placeholder={tab === 'msg' ? 'Kelime ya da kişi adı' : 'Kişi, dosya adı ya da site'} placeholderTextColor={C.faint} accessibilityLabel="Ara" returnKeyType="search" autoCapitalize="none" style={{ flex: 1, color: C.ink, fontSize: 15 }} />
          {busy && <ActivityIndicator size="small" color={C.accent} />}
        </View>
        {tab !== 'msg' && e2eNote && <T style={{ fontSize: 12.5, color: C.muted }}>🔒 Uçtan uca şifreli mesajlardaki dosyalar burada görünmez.</T>}
      </View>
      {tab === 'msg' ? (
        <FlatList data={res || []} keyExtractor={m => m.id} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 24 }}
          ListEmptyComponent={<T style={{ color: C.muted, textAlign: 'center', padding: 24 }}>{res === null ? 'Bu kanaldaki mesajlarda arar.' : busy ? '' : 'Sonuç yok'}</T>}
          renderItem={({ item, index }) => {
            const p = (res || [])[index - 1], day = !p || new Date(p.time).toDateString() !== new Date(item.time).toDateString();
            return (
              <Pressable onPress={() => go(item as any)} accessibilityRole="button" accessibilityHint="Mesaja git">
                {day && <T style={{ fontSize: 12, color: C.faint, fontFamily: F.heavy, paddingHorizontal: 16, paddingTop: 10 }}>{dayLabel(item.time)} · {clock(item.time)}</T>}
                <View pointerEvents="none"><Message m={item} head onLong={() => {}} chId={chId} /></View>
              </Pressable>
            );
          }} />
      ) : (
        <FlatList key={tab} data={items || []} keyExtractor={(it, i) => it.id + ':' + i} numColumns={tab === 'media' ? W : 1} keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingHorizontal: tab === 'media' ? 10 : 0, paddingBottom: 24 }}
          onEndReached={() => { if (more && !busy && cursor) loadMedia(tab, q, cursor); }} onEndReachedThreshold={0.5}
          ListEmptyComponent={<T style={{ color: mErr ? C.danger : C.muted, textAlign: 'center', padding: 24 }}>{mErr || (items === null || busy ? '' : tab === 'media' ? 'Henüz fotoğraf ya da video paylaşılmamış.' : tab === 'files' ? 'Henüz dosya paylaşılmamış.' : 'Henüz bağlantı paylaşılmamış.')}</T>}
          renderItem={({ item: it }) => tab === 'media' ? (
            <Pressable onPress={() => Linking.openURL(abs(it.url) || it.url)} onLongPress={() => go(it)} accessibilityRole="imagebutton" accessibilityLabel={`${it.type === 'video' ? 'Video' : 'Görsel'}${it.author ? ', ' + it.author : ''}`} accessibilityHint="Açar; basılı tutunca mesaja gider" style={{ width: size, aspectRatio: 1, padding: 2 }}>
              {it.type === 'video' ? (
                <View style={{ flex: 1, borderRadius: 10, backgroundColor: C.card, alignItems: 'center', justifyContent: 'center' }}><Icon name="video" size={26} color={C.muted} /><T numberOfLines={1} style={{ fontSize: 11, color: C.faint, marginTop: 4, paddingHorizontal: 6 }}>{it.name}</T></View>
              ) : <Image source={{ uri: abs(it.thumb || it.url) || undefined }} style={{ flex: 1, borderRadius: 10, backgroundColor: C.card }} contentFit="cover" />}
            </Pressable>
          ) : (
            <Pressable onPress={() => Linking.openURL(abs(it.url) || it.url)} onLongPress={() => go(it)} accessibilityRole="link" style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 10, backgroundColor: pressed ? C.hover : 'transparent' })}>
              <View style={{ width: 42, height: 42, borderRadius: 12, backgroundColor: C.card, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
                {tab === 'links' && it.img ? <Image source={{ uri: abs(it.img) || undefined }} style={{ width: 42, height: 42 }} contentFit="cover" /> : <Icon name={tab === 'links' ? 'tag' : 'file'} size={20} color={C.muted} />}
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <T numberOfLines={1} style={{ fontFamily: F.heavy, fontSize: 14.5 }}>{tab === 'links' ? it.title || it.url.replace(/^https?:\/\//, '') : it.name || 'dosya'}</T>
                <T numberOfLines={1} style={{ fontSize: 12, color: C.muted }}>{[tab === 'links' ? it.site || it.url.replace(/^https?:\/\/([^/]+).*/, '$1') : fmtSz(it.size), it.author, dayLabel(it.time)].filter(Boolean).join(' · ')}</T>
              </View>
            </Pressable>
          )} />
      )}
    </Panel>
  );
}


// Grup sohbeti ayarları: ad, üyeler, kişi ekle, gruptan ayrıl
export function GroupSheet({ id, open, onClose }: { id: string; open: boolean; onClose: () => void }) {
  const g = useKanka(st => st.dms.find(d => d.id === id));
  const me = useKanka(st => st.me), users = useKanka(st => st.users);
  const [name, setName] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  if (!g) return null;
  const cur = name ?? g.name ?? '';
  const save = async () => { setBusy(true); const e = await groupUpdate(id, { name: cur.trim() }); setBusy(false); if (e) Alert.alert('Olmadı', e); else { setName(null); onClose(); } };
  const leave = () => Alert.alert('Gruptan ayrıl', 'Tekrar eklenmedikçe bu grubun mesajlarını göremezsin.', [
    { text: 'Vazgeç', style: 'cancel' },
    { text: 'Ayrıl', style: 'destructive', onPress: async () => { const e = await groupUpdate(id, { leave: true }); if (e) return Alert.alert('Olmadı', e); onClose(); router.back(); } },
  ]);
  const members = g.members || [];
  return (
    <Sheet open={open} onClose={() => { setName(null); onClose(); }} title="Grup ayarları">
      <Field label="Grup adı" value={cur} onChangeText={setName} placeholder={members.filter(n => n !== me).join(', ')} maxLength={40} />
      {name !== null && name !== (g.name || '') && <Button title="Adı kaydet" busy={busy} onPress={save} />}
      <T style={{ fontSize: 12, fontFamily: F.black, color: C.muted, letterSpacing: 0.6 }}>ÜYELER — {members.length}</T>
      <View style={{ borderRadius: 14, backgroundColor: C.card, overflow: 'hidden' }}>
        {members.map((n, i) => (
          <Pressable key={n} accessibilityRole="button" onPress={() => { onClose(); setTimeout(() => openUser(n), Platform.OS === 'ios' ? 450 : 0); }}
            style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, backgroundColor: pressed ? C.hover : 'transparent', borderBottomWidth: i === members.length - 1 ? 0 : 1, borderBottomColor: C.line })}>
            <Avatar name={n} size={34} status />
            <T numberOfLines={1} style={{ flex: 1, fontFamily: F.heavy }}>{users[n]?.displayName || n}{n === me ? ' (sen)' : ''}</T>
            {g.owner === n && <Icon name="crown" size={15} color="#facc15" />}
          </Pressable>
        ))}
      </View>
      {members.length < 10 && <Button title="Kişi ekle" kind="ghost" onPress={() => { onClose(); router.push({ pathname: '/yeni-mesaj', params: { grup: id } } as any); }} />}
      <Button title="Gruptan ayrıl" kind="danger" onPress={leave} />
    </Sheet>
  );
}

// Duyuru takibi: bu duyuru odasındaki yeni duyurular, yönettiğin bir sunucunun odasına da düşsün (webdeki gibi)
export function FollowSheet({ s, c, open, onClose }: { s: Server; c: { id: string; name: string }; open: boolean; onClose: () => void }) {
  const servers = useKanka(st => st.servers);
  const mine = servers.filter(x => x.id !== s.id && !x.public && can(x, 'manageChannels'));
  const [sid, setSid] = useState<string | null>(null), [cid, setCid] = useState<string | null>(null), [busy, setBusy] = useState(false);
  const srv = mine.find(x => x.id === sid) || mine[0], rooms = (srv?.channels || []).filter(x => x.type === 'text'), room = rooms.find(x => x.id === cid) || rooms[0];
  const go = async (off: boolean) => {
    if (!room) return; setBusy(true);
    const r = await ask<{ ok?: boolean; error?: string }>('newsFollow', { srcId: c.id, dstId: room.id, off });
    setBusy(false);
    if (r?.error) return Alert.alert('Olmadı', r.error);
    onClose(); setTimeout(() => Alert.alert(off ? 'Takip bırakıldı' : 'Takip ediliyor 📢', off ? '' : `Yeni duyurular #${room.name} odasına da düşecek.`), Platform.OS === 'ios' ? 450 : 0);
  };
  return (
    <Sheet open={open} onClose={onClose} title="Duyuruları takip et">
      <T style={{ color: C.muted, fontSize: 13.5 }}><T style={{ fontFamily: F.heavy, fontSize: 13.5 }}>{s.name} · #{c.name}</T> odasındaki duyurular seçtiğin odaya da düşsün.</T>
      {!mine.length ? <T style={{ color: C.muted }}>Takip için kanal yönetebildiğin bir sunucun olmalı.</T> : (<>
        <T style={{ fontFamily: F.heavy, fontSize: 13, color: C.muted }}>Sunucun</T>
        <Chips value={srv!.id} options={mine.map(x => [x.id, x.name] as [string, string])} onChange={v => { setSid(v); setCid(null); }} />
        <T style={{ fontFamily: F.heavy, fontSize: 13, color: C.muted }}>Oda</T>
        {rooms.length ? <Chips value={room!.id} options={rooms.map(x => [x.id, '#' + x.name] as [string, string])} onChange={setCid} /> : <T style={{ color: C.muted }}>Bu sunucuda yazı odası yok.</T>}
        <Button title="Takip et" busy={busy} disabled={!room} onPress={() => go(false)} />
        <Button title="Takibi bırak" kind="ghost" disabled={!room || busy} onPress={() => go(true)} />
      </>)}
    </Sheet>
  );
}
