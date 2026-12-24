import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Animated, BackHandler, Easing, FlatList, KeyboardAvoidingView, Modal, PanResponder, Platform, Pressable, ScrollView, TextInput, View, useWindowDimensions } from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { setSonKanal } from '@/lib/kaydir';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Clipboard from 'expo-clipboard';
import { C, F } from '@/lib/theme';
import { mesajMedyasi } from '@/lib/medya';
import { galeriyeKaydet, paylas } from '@/lib/kaydet';
import { gifFavSet, savedAdd, savedDel, type Gif } from '@/lib/kanka';
import { displayName, openUser, showToast, pinsGet, type Att, type Voice, ask, dmAppCmds, getState, msgLink, sendKind, delMsg, pinMsg, dmPeers, e2e, findChannel, join, leave, loadOlder, react, send, takeShare, typing, unlockE2E, useKanka, openWelcome, watchStart } from '@/lib/kanka';
import type { AppCmd, Msg } from '@/lib/types';
import { dayLabel } from '@/lib/time';
import { T, IconButton } from '@/components/ui';
import { OdaAdi, OdaSimgesi, odaSimgeVar } from '@/components/OdaAdi';
import { Icon } from '@/components/Icon';
import { Avatar } from '@/components/Avatar';
import { setReplyJump, setReactAdd, Message } from '@/components/Message';
import { Composer } from '@/components/Composer';
import { YbBaslik, YbYaziyor } from '@/components/Yilbasi';
import { useYbAcik } from '@/lib/yilbasi';
import { IstekKart, IstekNotu } from '@/components/IstekKart';
import { HatirlatSheet } from '@/components/Hatirlat';
import { useSaved } from '@/lib/saved';
import { Bulanik } from '@/components/ImageViewer';
import { WatchPanel } from '@/components/WatchPanel';
import { startCall } from '@/lib/voice';
import { can, isMod } from '@/lib/admin';

import { REASONS } from '@/lib/report';
import { FollowSheet, GroupSheet, MembersPanel, SearchPanel } from '@/components/ChannelPanels';
import { EditSheet, ForwardSheet, GifSheet, NotesSheet, PlanSheet, PollSheet, ScheduleSheet, ThreadPanel } from '@/components/ChatTools';
import { CmdSheet } from '@/components/BotParts';
import { EmojiSheet } from '@/components/EmojiPicker';
import { Sheet, Row } from '@/components/AdminUI';

const QUICK = ['👍', '❤️', '😂', '🔥', '😮', '😢'];
const EMPTY: Msg[] = [];

type Row = { k: 'm'; m: Msg; head: boolean } | { k: 'd'; id: string; label: string };

const fmtLeft = (t: number) => { const m = Math.max(1, Math.round((t - Date.now()) / 60e3)); return m < 60 ? `${m} dk kaldı` : m < 1440 ? `${Math.round(m / 60)} saat kaldı` : `${Math.round(m / 1440)} gün kaldı`; };
export default function Kanal() {
  const { id, m: jumpId } = useLocalSearchParams<{ id: string; m?: string }>();
  const insets = useSafeAreaInsets();
  const [shared] = useState(() => takeShare(id));
  const me = useKanka(s => s.me);
  const msgs = useKanka(s => s.msgs[id] ?? EMPTY);
  const loaded = useKanka(s => !!s.msgs[id]);
  const users = useKanka(s => s.users);
  const typers = useKanka(s => s.typing[id]);
  const yb = useYbAcik();
  const servers = useKanka(s => s.servers); // kanal adı değişirse güncellensin
  const dec = useKanka(s => s.dec);
  const e2eLocked = useKanka(s => s.e2eLocked);
  const e2eBusy = useKanka(s => s.e2eBusy);
  const [reply, setReply] = useState<Msg | null>(null);
  const [menu, setMenu] = useState<Msg | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [upw, setUpw] = useState('');
  const [ubusy, setUbusy] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [panel, setPanel] = useState<'uyeler' | 'ara' | 'grup' | 'not' | 'gif' | 'anket' | 'plan' | 'zaman' | 'takip' | 'daha' | 'pin' | null>(null);
  const [reactFor, setReactFor] = useState<Msg | null>(null);
  const [edit, setEdit] = useState<Msg | null>(null), [fwd, setFwd] = useState<Msg | null>(null), [thread, setThread] = useState<string | null>(null), [schedText, setSchedText] = useState('');
  const onThread = useCallback((m: Msg) => setThread(m.id), []);
  const [cmd, setCmd] = useState<AppCmd | null>(null);
  const [dmCmds, setDmCmds] = useState<AppCmd[]>([]);

  const isDm = id.startsWith('dm:') || id.startsWith('g:');
  const f = useMemo(() => (isDm ? null : findChannel(id)), [id, isDm, servers]);
  const other = id.startsWith('dm:') ? dmPeers(id).find(n => n !== me) || '' : '';
  const grupAd = useKanka(s => (id.startsWith('g:') ? s.dms.find(d => d.id === id)?.name || null : null)); // takım / ekip adı da buradan
  const title = isDm ? users[other]?.displayName || other || grupAd || 'Grup sohbeti' : f?.channel.name || 'kanal';
  const secure = isDm && e2e.live(id);
  const needUnlock = isDm && e2eLocked && msgs.some(m => !!m.enc);
  // Botların / komutları: sunucuda sunucudaki botlarınki, bot DM'inde o botunki
  const otherIsBot = !!other && !!users[other]?.bot;
  const dmBilgi = useKanka(s => (id.startsWith('dm:') ? s.dms.find(d => d.id === id) : undefined));
  const grupBilgi = useKanka(s => (id.startsWith('g:') ? s.dms.find(d => d.id === id) : undefined));
  const kisiler = useMemo(() => (id.startsWith('dm:') ? id.slice(3).split('|') : grupBilgi?.members || []), [id, grupBilgi]); // @etiket önerisi
  const istek = !!dmBilgi?.req, bekliyor = !!dmBilgi?.bekliyor; // mesaj isteği: bana gelen / benim gönderdiğim
  const bulanik = useKanka(s => istek && s.privCfg?.bulanik !== false);
  useEffect(() => { if (otherIsBot) dmAppCmds(other).then(setDmCmds); }, [other, otherIsBot]);
  const cmds = isDm ? (otherIsBot ? dmCmds : []) : f?.server.appCmds || [];

  useEffect(() => {
    let alive = true;
    (async () => {
      let r = await join(id);
      if (r.error && other) { await ask('openDM', other); r = await join(id); } // ilk kez yazışılan kişi
      if (alive && r.error) setErr(r.error);
    })();
    return () => { alive = false; leave(id); };
  }, [id]);

  // "yazıyor…" göstergesi 6 saniyede kendiliğinden düşsün
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 2000); return () => clearInterval(t); }, []);
  const typingNames = Object.entries(typers || {}).filter(([n, t]) => n !== me && t && now - t < 6000).map(([n]) => users[n]?.displayName || n);

  // Ters liste: en yeni en altta. Aynı kişinin 5 dk içindeki mesajları tek başlık altında; gün ayraçları
  const rows = useMemo(() => {
    const out: Row[] = [];
    for (let i = 0; i < msgs.length; i++) {
      const m = msgs[i], p = msgs[i - 1];
      const newDay = !p || new Date(p.time).toDateString() !== new Date(m.time).toDateString();
      if (newDay) out.push({ k: 'd', id: 'd' + m.id, label: dayLabel(m.time) });
      const head = newDay || !p || p.author !== m.author || m.time - p.time > 5 * 60e3 || !!m.replyTo || p.kind !== m.kind;
      out.push({ k: 'm', m, head });
    }
    return out.reverse();
  }, [msgs]);

  // Mesaj bağlantısıyla gelindiyse: mesaj yüklenene kadar eskileri çek, sonra ona kaydır ve kısa süre vurgula
  const listRef = useRef<FlatList<any>>(null);
  const [hl, setHl] = useState<string | null>(null);
  // Yukarı kaydırınca "en alta in" tuşu; o sırada gelen yeni mesajları sayar
  const [uzakTaban, setUzakTaban] = useState<number | null>(null), uzak = uzakTaban !== null; // yukarı çıkınca o anki mesaj sayısı
  const yeniSayi = uzak ? Math.max(0, msgs.length - uzakTaban) : 0;
  const onScroll = useCallback((e: { nativeEvent: { contentOffset: { y: number } } }) => {
    const u = e.nativeEvent.contentOffset.y > 500;
    setUzakTaban(p => (u ? p ?? getState().msgs[id]?.length ?? 0 : null));
  }, [id]);
  const enAlta = () => { listRef.current?.scrollToOffset({ offset: 0, animated: true }); setUzakTaban(null); };
  // Kendi mesajın (yazı, GIF, resim) gelince en alta in: yukarıdayken gönderilen GIF yarım görünüyordu
  const sonId = msgs[msgs.length - 1]?.id, sonBen = msgs[msgs.length - 1]?.author === me;
  const ilkSon = useRef(sonId);
  useEffect(() => {
    if (!sonId || ilkSon.current === sonId) return; ilkSon.current = sonId;
    if (sonBen) listRef.current?.scrollToOffset({ offset: 0, animated: true }); // kaydırınca onScroll 'en alta in' tuşunu kendisi kapatır
  }, [sonId, sonBen]);
  const jumpTries = useRef(0), jumped = useRef<string | null>(null);
  useEffect(() => {
    if (!jumpId || jumped.current === jumpId || !loaded) return;
    const idx = rows.findIndex(r => r.k === 'm' && r.m.id === jumpId);
    if (idx < 0) { if (jumpTries.current++ < 10 && getState().more[id] !== false) loadOlder(id); else { jumped.current = jumpId; setTimeout(() => setErr('Bu mesaj çok eski ya da silinmiş.')); } return; }
    jumped.current = jumpId;
    setTimeout(() => { setHl(jumpId); listRef.current?.scrollToIndex({ index: idx, viewPosition: 0.5, animated: true }); }, 250);
    setTimeout(() => setHl(null), 2600);
  }, [jumpId, rows, loaded, id]);


  const onSend = async (text: string, atts: Att[]) => {
    setErr(null);
    const r = await send(text, reply?.id, atts);
    if (r.error) { setErr(r.error); return false; }
    setReply(null); return true;
  };
  const onVoice = async (v: Voice) => {
    setErr(null);
    const r = await send('', reply?.id, [], v);
    if (r.error) { setErr(r.error); return false; }
    setReply(null); return true;
  };
  const onLong = useCallback((m: Msg) => setMenu(m), []);
  const onReply = useCallback((m: Msg) => setReply(m), []);
  // Ekran hareketleri (Discord gibi): sağa kaydır → sohbet parmağı takip edip kayar, alttaki oda/DM listesi görünür, bırakınca oraya dönülür.
  // Sola kaydır (mesajın üstünde değilse) → üyeler. Mesajı sola kaydırmak yanıtlar (Message.tsx).
  const W = useWindowDimensions().width;
  // iPhone'da geçiş ve geri kaydırma sistemin (native stack); kendi kayma animasyonumuz sadece Android'de
  const nativeNav = Platform.OS === 'ios';
  const [tx] = useState(() => new Animated.Value(nativeNav ? 0 : W));
  const gest = useRef({ members: false, w: W, leaving: false, sola: null as null | (() => void) });
  const [leaving, setLeaving] = useState(false);
  // Sola kaydırma (Discord gibi): sunucuda üye listesi, grupta grup bilgisi, DM'de karşıdakinin profili
  useEffect(() => {
    gest.current.w = W;
    gest.current.sola = !isDm && f ? () => setPanel('uyeler') : id.startsWith('g:') ? () => setPanel('grup') : other ? () => openUser(other) : null;
    gest.current.members = !!gest.current.sola;
  });
  useEffect(() => {
    setSonKanal(id);
    if (!nativeNav) Animated.timing(tx, { toValue: 0, duration: 230, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [id, tx, nativeNav]);
  const goBack = useCallback(() => {
    if (gest.current.leaving) return; gest.current.leaving = true;
    if (nativeNav) { router.back(); return; }
    setLeaving(true); // kapanırken dokunuş tutmasın
    Animated.timing(tx, { toValue: gest.current.w, duration: 190, easing: Easing.out(Easing.quad), useNativeDriver: true }).start(() => router.back());
  }, [tx, nativeNav]);
  // Android geri tuşu da kayarak dönsün (sadece bu ekran öndeyken)
  useFocusEffect(useCallback(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { goBack(); return true; });
    return () => sub.remove();
  }, [goBack]));
  // PanResponder'ın işleyicileri ref'leri sadece hareket anında okur (render sırasında değil)
  // eslint-disable-next-line react-hooks/refs
  const swipe = useMemo(() => PanResponder.create({
    // Sağa kaydırma: Android'de bizim; iPhone'da sistemin geri hareketi (burada yakalanmaz)
    onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > Math.abs(g.dy) * 1.8 && ((g.dx > 12 && Platform.OS !== 'ios') || (g.dx < -24 && gest.current.members)),
    onPanResponderTerminationRequest: () => false,
    onPanResponderMove: (_, g) => { if (g.dx > 0 && !gest.current.leaving) tx.setValue(g.dx); },
    onPanResponderRelease: (_, g) => {
      if (g.dx < -60 && gest.current.sola) { gest.current.sola(); return; }
      if (g.dx > gest.current.w * 0.3 || (g.dx > 40 && g.vx > 0.5)) goBack();
      else Animated.spring(tx, { toValue: 0, useNativeDriver: true, bounciness: 0, speed: 18 }).start();
    },
    onPanResponderTerminate: () => { Animated.spring(tx, { toValue: 0, useNativeDriver: true }).start(); },
  }), [tx, goBack]);
  // Sunucuda moderatör başkasının mesajını silebilir / sabitleyebilir (sunucu da ayrıca kontrol eder)
  const canDel = !!f && (isMod(f.server) || can(f.server, 'manageMessages'));
  const canPin = isDm || (!!f && (canDel || can(f.server, 'pinMessages')));
  const [report, setReport] = useState<Msg | null>(null);
  const kayitli = useSaved(), [hatirlat, setHatirlat] = useState<{ ch: string; mid: string; var?: number | null } | null>(null);
  const askDel = (m: Msg) => Alert.alert('Mesajı sil', m.author === me ? 'Bu mesaj herkesten silinecek.' : `${users[m.author || '']?.displayName || m.author} kişisinin mesajı silinecek.`, [
    { text: 'Vazgeç', style: 'cancel' }, { text: 'Sil', style: 'destructive', onPress: () => delMsg(m.id) }]);
  const sendReport = async (reason: string) => {
    const m = report; setReport(null); if (!m) return;
    const r = await ask<{ error?: string; dup?: boolean }>('report', { kind: 'msg', msgId: m.id, chId: id, reason });
    Alert.alert(r?.error ? 'Gönderilemedi' : 'Teşekkürler', r?.error || (r?.dup ? 'Bu mesajı zaten bildirmiştin.' : 'Şikayetin moderatörlere iletildi.'));
  };
  const doUnlock = async () => {
    if (!upw) return; setUbusy(true);
    const ok = await unlockE2E(upw); setUbusy(false);
    if (ok) { setUpw(''); setErr(null); } else setErr('Şifre yanlış');
  };
  const [srvPins, setSrvPins] = useState<Msg[] | null>(null);
  useEffect(() => { if (panel === 'pin' || panel === 'daha') pinsGet(id).then(l => l && setSrvPins(l)); }, [panel, id]);
  // Sunucudan gelenler + ekranda yüklü olanlar (sabitleme kaldırılınca anında düşsün diye yüklü olanın durumu esas)
  const pins = useMemo(() => {
    const loaded = new Map(msgs.map(x => [x.id, x]));
    const out = new Map<string, Msg>();
    for (const x of srvPins || []) { const l = loaded.get(x.id); if (l ? (l as any).pinned : true) out.set(x.id, l || x); }
    for (const x of msgs) if ((x as any).pinned) out.set(x.id, x);
    return [...out.values()].sort((a, b) => b.time - a.time);
  }, [msgs, srvPins]);
  const pinText = (pm: Msg) => pm.enc ? (dec[pm.id] && 'inner' in dec[pm.id] ? String((dec[pm.id] as any).inner.t || 'Dosya') : 'Şifreli mesaj') : pm.text || (pm as any).plan?.title || (pm as any).poll?.question || pm.bot?.title || pm.bot?.text || pm.embeds?.[0]?.baslik || (pm.match ? `${pm.match.game} maçı` : pm.gif ? 'GIF' : pm.audio ? 'Sesli mesaj' : pm.files?.some(x => x.kind === 'video') ? 'Video' : pm.image || pm.files?.length ? 'Görsel / dosya' : 'Mesaj');
  const jumpToMsg = (mid: string) => {
    const idx = rows.findIndex(r => r.k === 'm' && r.m.id === mid);
    if (idx < 0) { router.setParams({ m: mid }); return; } // eski mesaj: yüklenene kadar geriye gidilir
    setTimeout(() => { setHl(mid); listRef.current?.scrollToIndex({ index: idx, viewPosition: 0.5, animated: true }); }, 350);
    setTimeout(() => setHl(null), 2600);
  };
  useEffect(() => { setReplyJump(jumpToMsg); return () => setReplyJump(null); });
  useEffect(() => { setReactAdd(setReactFor); return () => setReactAdd(null); }, []); // tepkilerin yanındaki + düğmesi // yanıt önizlemesine dokununca asıl mesaja git
  // Uzun basma menüsü: mesajdaki fotoğraf/video/dosya (bot kartlarındaki görseller kaydedilmez)
  const menuKorunan = !!menu && (!!menu.app || menu.kind === 'bot' || !!users[menu.author || '']?.bot);
  const menuMedya = menu && !menuKorunan ? mesajMedyasi(menu, menu.enc && dec[menu.id] && 'inner' in dec[menu.id] ? (dec[menu.id] as any).inner : null) : null;
  const kaydetCalis = async (f: () => Promise<unknown>, ok: string) => {
    showToast('Hazırlanıyor…');
    try { await f(); showToast(ok || null); } catch (e: any) { showToast(null); Alert.alert('Kaydedilemedi', e?.message || 'Bir şeyler ters gitti, tekrar dene.'); }
  };
  // Mesajdaki GIF: favorilere ekle / çıkar (Discord'daki yıldız)
  const gifFavs = useKanka(s => s.gifFav);
  const menuGif: Gif | null = menu && !menuKorunan && !menu.enc && menu.gif ? (typeof menu.gif === 'string' ? { url: menu.gif, prev: menu.gif } : { url: menu.gif.url, prev: menu.gif.prev || menu.gif.url, w: menu.gif.w, h: menu.gif.h, title: menu.gif.title }) : null;
  const menuGifFav = !!menuGif && gifFavs.some(x => x.url === menuGif.url);
  const menuText = menu ? (menu.enc ? (dec[menu.id] && 'inner' in dec[menu.id] ? String((dec[menu.id] as any).inner.t || '') : '') : menu.text || '') : '';

  const watchX = isDm ? [{ t: 'Birlikte izle', ic: '📺', takesText: true, on: (t: string) => (/youtu/.test(t) || /^[\w-]{11}$/.test(t.trim()) ? watchStart(t.trim()) : Alert.alert('Birlikte izle', 'Önce mesaj kutusuna bir YouTube linki yapıştır, sonra buna dokun.')) }] : [];
  return (
    <View style={{ flex: 1 }} pointerEvents={leaving ? 'none' : 'box-none'}>
    <Animated.View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: '#000', opacity: tx.interpolate({ inputRange: [0, W], outputRange: [0.45, 0], extrapolate: 'clamp' }) }} />
    <Animated.View style={{ flex: 1, transform: [{ translateX: tx }], shadowColor: '#000', shadowOpacity: 0.35, shadowRadius: 14, shadowOffset: { width: -4, height: 0 }, elevation: 12 }} {...swipe.panHandlers}>
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.bg }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <View style={{ paddingTop: insets.top, backgroundColor: C.panel, borderBottomWidth: 1, borderBottomColor: C.line, zIndex: 3 }}>
        <YbBaslik />
        <View style={{ height: 60, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 8 }}>
          <IconButton label="Geri" onPress={goBack}><Icon name="back" stroke={2.4} /></IconButton>
          {!!other && <Pressable accessibilityRole="button" accessibilityLabel={`${title} profili`} onPress={() => openUser(other)}><Avatar name={other} size={34} status /></Pressable>}
          <View style={{ flex: 1, minWidth: 0, marginLeft: isDm ? 4 : 0 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              {isDm || !f ? <T accessibilityRole="header" numberOfLines={1} style={{ flexShrink: 1, fontFamily: F.black, fontSize: 17 }}>{title}</T> : (
                <View accessible accessibilityRole="header" accessibilityLabel={title} style={{ flexDirection: 'row', alignItems: 'center', gap: 5, flexShrink: 1, minWidth: 0 }}>
                  {odaSimgeVar(f.channel, f.server) ? <OdaSimgesi c={f.channel} s={f.server} size={17} /> : f.channel.type === 'voice' || f.channel.type === 'stage' ? <Icon name="speaker" size={16} color={C.faint} /> : <T style={{ color: C.faint, fontSize: 17, fontFamily: F.black }}>#</T>}
                  <View style={{ flexShrink: 1, minWidth: 0 }}><OdaAdi c={f.channel} s={f.server} style={{ fontFamily: F.black, fontSize: 17, color: C.ink }} /></View>
                </View>
              )}
              {secure && <View accessibilityLabel="Uçtan uca şifreli"><Icon name="lock" size={14} color={C.online} stroke={2.6} /></View>}
            </View>
            <T numberOfLines={1} style={{ fontSize: 12, color: C.muted }}>{isDm ? (id.startsWith('g:') ? 'Grup sohbeti' : users[other]?.status || (secure ? 'Uçtan uca şifreli' : 'Özel mesaj')) : f?.channel.topic || f?.server.name}</T>
          </View>
          {isDm ? (<>
            <IconButton label="Sesli ara" onPress={async () => { const r = await startCall(id); if (r.error) Alert.alert('Arama başlatılamadı', r.error); else router.push('/ses'); }}><Icon name="phone" size={20} color={C.ink} /></IconButton>
            <IconButton label="Görüntülü ara" onPress={async () => { const r = await startCall(id, true); if (r.error) Alert.alert('Arama başlatılamadı', r.error); else router.push('/ses'); }}><Icon name="video" size={21} color={C.ink} /></IconButton>
          </>) : <IconButton label="Üyeler" onPress={() => setPanel('uyeler')}><Icon name="users" size={21} color={C.ink} /></IconButton>}
          <IconButton label="Diğer: sabitlenenler, arama, notlar" onPress={() => setPanel('daha')}><Icon name="more" size={22} color={C.ink} stroke={3} /></IconButton>
        </View>
      </View>
      {isDm && <WatchPanel chId={id} />}

      <View style={{ flex: 1 }}>
      <Bulanik.Provider value={bulanik}>
      <FlatList
        ref={listRef}
        inverted
        data={rows}
        onScrollToIndexFailed={x => setTimeout(() => listRef.current?.scrollToIndex({ index: x.index, viewPosition: 0.5, animated: true }), 300)}
        keyExtractor={r => (r.k === 'm' ? r.m.id : r.id)}
        renderItem={({ item }) => item.k === 'd' ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 10 }}>
            <View style={{ flex: 1, height: 1, backgroundColor: C.line }} /><T style={{ fontSize: 12, color: C.faint, fontFamily: F.heavy }}>{item.label}</T><View style={{ flex: 1, height: 1, backgroundColor: C.line }} />
          </View>
        ) : item.m.id === hl ? <View style={{ backgroundColor: C.accentSoft }}><Message m={item.m} head={item.head} onLong={onLong} chId={id} onThread={onThread} onReply={onReply} /></View>
          : <Message m={item.m} head={item.head} onLong={onLong} chId={id} onThread={onThread} onReply={onReply} />}
        onEndReached={() => loadOlder(id)}
        onEndReachedThreshold={0.4}
        onScroll={onScroll}
        scrollEventThrottle={100}
        contentContainerStyle={{ paddingVertical: 8 }}
        keyboardDismissMode="interactive"
        ListFooterComponent={loaded && !msgs.length ? (
          <View style={{ padding: 32, alignItems: 'center', gap: 6 }}>
            <T style={{ fontFamily: F.black, fontSize: 18, textAlign: 'center' }}>{isDm ? `${title} ile sohbetin başlangıcı` : `#${title} kanalına hoş geldin`}</T>
            <T style={{ color: C.muted }}>İlk mesajı sen at.</T>
          </View>
        ) : undefined}
      />
      </Bulanik.Provider>
      {uzak && (
        <Pressable accessibilityRole="button" accessibilityLabel={yeniSayi ? `${yeniSayi} yeni mesaj, en alta in` : 'En son mesajlara in'} onPress={enAlta} hitSlop={8}
          style={({ pressed }) => ({ position: 'absolute', right: 14, bottom: 12, flexDirection: 'row', alignItems: 'center', gap: 6, height: 44, minWidth: 44, paddingHorizontal: yeniSayi ? 14 : 0, justifyContent: 'center', borderRadius: 22, backgroundColor: yeniSayi ? C.accent : C.card, borderWidth: yeniSayi ? 0 : 1, borderColor: C.line, opacity: pressed ? 0.8 : 1, shadowColor: '#000', shadowOpacity: 0.35, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 6 })}>
          {!!yeniSayi && <T style={{ color: C.onAccent, fontFamily: F.black, fontSize: 14 }}>{yeniSayi > 99 ? '99+' : yeniSayi} yeni</T>}
          <Icon name="down" size={20} color={yeniSayi ? C.onAccent : C.ink} stroke={2.6} />
        </Pressable>
      )}
      </View>

      {typingNames.length > 0 && (yb ? <YbYaziyor names={typingNames} /> : (
        <T accessibilityLiveRegion="polite" style={{ paddingHorizontal: 18, paddingBottom: 4, fontSize: 12.5, color: C.muted }}>
          <T style={{ fontSize: 12.5, fontFamily: F.heavy, color: C.muted }}>{typingNames.slice(0, 3).join(', ')}</T> yazıyor…
        </T>
      ))}
      {e2eBusy && isDm && (
        <View style={{ marginHorizontal: 10, marginBottom: 6, padding: 10, borderRadius: 12, backgroundColor: C.card, flexDirection: 'row', gap: 10, alignItems: 'center' }}>
          <Icon name="lock" size={16} color={C.online} /><T style={{ flex: 1, fontSize: 13, color: C.muted }}>Şifreli mesajların bu cihazda açılıyor…</T>
        </View>
      )}
      {needUnlock && !e2eBusy && (
        <View style={{ marginHorizontal: 10, marginBottom: 6, padding: 12, borderRadius: 14, backgroundColor: 'rgba(61,220,132,0.08)', borderWidth: 1, borderColor: 'rgba(61,220,132,0.25)', gap: 8 }}>
          <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
            <Icon name="lock" size={18} color={C.online} />
            <T style={{ flex: 1, fontSize: 13, lineHeight: 18, color: C.ink2 }}><T style={{ fontSize: 13, fontFamily: F.black }}>Şifreli mesajların kilitli. </T>Bu cihazda görmek için hesap şifreni bir kez gir; şifren cihazından çıkmaz.</T>
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <TextInput value={upw} onChangeText={setUpw} secureTextEntry placeholder="Hesap şifren" placeholderTextColor={C.faint} accessibilityLabel="Hesap şifren" autoComplete="current-password" onSubmitEditing={doUnlock}
              style={{ flex: 1, height: 42, borderRadius: 12, backgroundColor: C.field, color: C.ink, paddingHorizontal: 12, fontFamily: F.regular, fontSize: 15 }} />
            <Pressable accessibilityRole="button" onPress={doUnlock} disabled={ubusy} style={{ height: 42, paddingHorizontal: 16, borderRadius: 12, backgroundColor: C.accent, alignItems: 'center', justifyContent: 'center', opacity: ubusy ? 0.6 : 1 }}>
              <T style={{ color: C.onAccent, fontFamily: F.black }}>{ubusy ? 'Açılıyor…' : 'Kilidi aç'}</T>
            </Pressable>
          </View>
        </View>
      )}
      {!!f && (f.server.sec?.length || (f.server.welcome?.enabled && !f.server.accepted)) ? (
        <View style={{ marginHorizontal: 10, marginBottom: 6, padding: 12, borderRadius: 14, backgroundColor: C.card, gap: 6 }}>
          {f.server.sec?.length ? <>
            <T style={{ fontFamily: F.heavy, fontSize: 13.5 }}>Bu sunucuda yazmak için:</T>
            {f.server.sec.map(x => <T key={x.k} style={{ fontSize: 13, color: C.muted }}>• {x.t}{x.until ? ` (${fmtLeft(x.until)})` : ''}</T>)}
            {f.server.sec.some(x => x.k === 'email' || x.k === 'tfa') && <Pressable accessibilityRole="button" onPress={() => router.push('/guvenlik' as any)}><T style={{ fontSize: 13, color: C.accent, fontFamily: F.heavy }}>Hesap ayarlarına git</T></Pressable>}
          </> : <Pressable accessibilityRole="button" onPress={() => openWelcome(f.server.id)}>
            <T style={{ fontSize: 13.5, fontFamily: F.heavy }}>{f.server.apply === 'bekliyor' ? 'Katılım başvurun inceleniyor' : 'Yazmak için önce sunucu kurallarını kabul et'}</T>
            <T style={{ fontSize: 13, color: C.accent, fontFamily: F.heavy }}>{f.server.apply === 'bekliyor' ? 'Ayrıntılar' : 'Kuralları gör'}</T>
          </Pressable>}
        </View>
      ) : null}
      {!!err && <T accessibilityLiveRegion="polite" style={{ paddingHorizontal: 18, paddingBottom: 6, fontSize: 13, color: '#f87171', fontFamily: F.bold }}>{err}</T>}
      {reply && (
        <View style={{ marginHorizontal: 10, paddingHorizontal: 12, paddingVertical: 8, borderTopLeftRadius: 14, borderTopRightRadius: 14, backgroundColor: C.card, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Icon name="reply" size={15} color={C.accent} />
          <T numberOfLines={1} style={{ flex: 1, fontSize: 13, color: C.muted }}><T style={{ fontSize: 13, fontFamily: F.heavy }}>{users[reply.author]?.displayName || reply.author}</T> kişisine yanıt</T>
          <IconButton label="Yanıtı iptal et" size={30} onPress={() => setReply(null)}><T style={{ color: C.muted, fontFamily: F.black }}>✕</T></IconButton>
        </View>
      )}
      {bekliyor && <IstekNotu other={other} />}
      {istek ? <IstekKart chId={id} other={other} bottom={Math.max(insets.bottom, 10) + 4} /> : (
      <Composer draftKey={id} people={kisiler} server={f?.server || null} onGif={() => setPanel('gif')} initial={shared} placeholder={isDm ? (other ? `${title} kişisine yaz` : 'Gruba yaz') : `#${title} kanalına yaz`} onSend={onSend} onVoice={onVoice} onTyping={typing} bottom={Math.max(insets.bottom, 10) + 4} secure={secure} cmds={cmds} onCmd={setCmd} extras={secure ? watchX : [
        { t: 'GIF', ic: '🎞️', on: () => setPanel('gif') },
        { t: 'Anket', ic: '📊', on: () => setPanel('anket') },
        { t: 'Plan', ic: '🗓️', on: () => setPanel('plan') },
        { t: 'Zar at', ic: '🎲', on: () => sendKind({ kind: 'dice', sides: 6 }).then(e => e && Alert.alert('Olmadı', e)) },
        { t: 'Yazı tura', ic: '🪙', on: () => sendKind({ kind: 'coin' }).then(e => e && Alert.alert('Olmadı', e)) },
        { t: 'XOX', ic: '❌', on: () => sendKind({ kind: 'xox' }).then(e => e && Alert.alert('Olmadı', e)) },
        ...watchX,
        { t: 'Zamanla', ic: '⏰', takesText: true, on: (t: string) => { setSchedText(t); setPanel('zaman'); } },
      ]} />
      )}
      <CmdSheet cmd={cmd} chId={id} onClose={() => setCmd(null)} />
      {f && <MembersPanel s={f.server} open={panel === 'uyeler'} onClose={() => setPanel(null)} />}
      {f?.channel.news && <FollowSheet s={f.server} c={f.channel} open={panel === 'takip'} onClose={() => setPanel(null)} />}
      <NotesSheet chId={id} open={panel === 'not'} onClose={() => setPanel(null)} />
      <GifSheet open={panel === 'gif'} onClose={() => setPanel(null)} />
      <PollSheet open={panel === 'anket'} onClose={() => setPanel(null)} />
      <PlanSheet open={panel === 'plan'} onClose={() => setPanel(null)} />
      {panel === 'zaman' && <ScheduleSheet open chId={id} initial={schedText} onClose={() => setPanel(null)} />}
      <EditSheet m={edit} onClose={() => setEdit(null)} />
      <ForwardSheet from={id} m={fwd} onClose={() => setFwd(null)} />
      <ThreadPanel chId={id} rootId={thread} onClose={() => setThread(null)} />
      {id.startsWith('g:') && <GroupSheet id={id} open={panel === 'grup'} onClose={() => setPanel(null)} />}
      <SearchPanel chId={id} title={title} open={panel === 'ara'} onClose={() => setPanel(null)} />

      <Modal visible={!!menu} transparent animationType="fade" onRequestClose={() => setMenu(null)}>
        <Pressable accessibilityLabel="Kapat" onPress={() => setMenu(null)} style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'flex-end' }}>
          <Pressable style={{ backgroundColor: C.panel, borderTopLeftRadius: 22, borderTopRightRadius: 22, padding: 16, paddingBottom: insets.bottom + 16, gap: 8 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
              {QUICK.slice(0, 5).map(e => (
                <Pressable key={e} accessibilityRole="button" accessibilityLabel={`${e} tepkisi ver`} onPress={() => { if (menu) react(menu.id, e); setMenu(null); }}
                  style={{ width: 50, height: 50, borderRadius: 25, backgroundColor: C.field, alignItems: 'center', justifyContent: 'center' }}>
                  <T style={{ fontSize: 24 }}>{e}</T>
                </Pressable>
              ))}
              <Pressable accessibilityRole="button" accessibilityLabel="Başka bir emojiyle tepki ver" onPress={() => { const m0 = menu; setMenu(null); setTimeout(() => setReactFor(m0), Platform.OS === 'ios' ? 450 : 0); }}
                style={{ width: 50, height: 50, borderRadius: 25, backgroundColor: C.field, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name="smile" size={22} color={C.muted} /><View style={{ position: 'absolute', right: 6, bottom: 6, width: 16, height: 16, borderRadius: 8, backgroundColor: C.accent, alignItems: 'center', justifyContent: 'center' }}><Icon name="plus" size={11} color={C.onAccent} stroke={3} /></View>
              </Pressable>
            </View>
            <ScrollView style={{ maxHeight: 460 }} contentContainerStyle={{ gap: 8 }}>
            {[
              { t: 'Yanıtla', ic: 'reply', on: () => menu && setReply(menu) },
              ...(menu && menu.author === me && (menu.kind || 'text') === 'text' && !!menuText ? [{ t: 'Düzenle', ic: 'pen', on: () => setEdit(menu) }] : []),
              ...(menu && !secure && !menu.ephemeral && menu.kind !== 'system' ? [{ t: 'Yanıt dizisi', ic: 'chat', on: () => setThread(menu.id) }] : []),
              ...(menu && !menu.enc && !menu.ephemeral && ['text', 'bot', 'plan', 'poll', 'song'].includes(menu.kind || 'text') ? [{ t: 'İlet', ic: 'send', on: () => setFwd(menu) }] : []),
              ...(menuText ? [{ t: 'Metni kopyala', ic: 'file', on: () => Clipboard.setStringAsync(menuText) }] : []),
              ...(menuGif ? [{ t: menuGifFav ? 'GIF\'i favorilerden çıkar' : 'GIF\'i favorilere ekle', ic: menuGifFav ? 'starFill' : 'star', on: () => gifFavSet(menuGif, !menuGifFav).then(e => (e ? Alert.alert('Olmadı', e) : showToast(menuGifFav ? 'Favorilerden çıkarıldı' : 'Favori GIF\'lere eklendi ⭐'))) }] : []),
              ...(menuMedya?.foto.length ? [{ t: menuMedya.foto.length > 1 ? `Fotoğrafları kaydet (${menuMedya.foto.length})` : menuMedya.gif ? 'GIF\'i kaydet' : 'Fotoğrafı kaydet', ic: 'download', on: () => kaydetCalis(() => galeriyeKaydet(menuMedya.foto), menuMedya.foto.length > 1 ? 'Fotoğraflar galerine kaydedildi' : 'Galerine kaydedildi') }] : []),
              ...(menuMedya?.video.length ? [{ t: menuMedya.video.length > 1 ? `Videoları kaydet (${menuMedya.video.length})` : 'Videoyu kaydet', ic: 'download', on: () => kaydetCalis(() => galeriyeKaydet(menuMedya.video), 'Video galerine kaydedildi') }] : []),
              ...(menuMedya?.dosya || []).slice(0, 3).map(d => ({ t: menuMedya!.dosya.length > 1 ? `İndir: ${d.name || 'dosya'}` : 'Dosyayı indir', ic: 'download', on: () => kaydetCalis(() => paylas(d), '') })),
              ...(menuMedya && (menuMedya.foto.length || menuMedya.video.length) ? [{ t: 'Paylaş', ic: 'share', on: () => kaydetCalis(() => paylas((menuMedya.foto[0] || menuMedya.video[0])!), '') }] : []),
              ...(menu && !menu.ephemeral ? [{ t: 'Bağlantıyı kopyala', ic: 'tag', on: () => Clipboard.setStringAsync(msgLink(id, menu.id)) }] : []),
              ...(menu && !menu.ephemeral && menu.kind !== 'system' ? (() => { const k = kayitli.find(x => x.ch === id && x.mid === menu.id); return [
                { t: k ? 'Kaydedilenlerden çıkar' : 'Kaydet', ic: 'bookmark', on: () => (k ? savedDel(k.id) : savedAdd(id, menu.id)).then(e => (e ? Alert.alert('Olmadı', e) : showToast(k ? 'Kaydedilenlerden çıkarıldı' : 'Kaydedildi · Sen › Kaydedilenler'))) },
                { t: k?.remind ? 'Hatırlatmayı değiştir' : 'Bana hatırlat', ic: 'clock', on: () => setHatirlat({ ch: id, mid: menu.id, var: k?.remind || null }) },
              ]; })() : []),
              ...(menu && canPin && !menu.ephemeral && !!menu.author ? [{ t: (menu as any).pinned ? 'Sabitlemeyi kaldır' : 'Sabitle', ic: 'pin', on: () => pinMsg(menu.id) }] : []),
              ...(menu && menu.author && menu.author !== me && users[menu.author] ? [{ t: 'Profili gör', ic: 'users', on: () => openUser(menu.author!) }] : []),
              ...(menu && menu.author && menu.author !== me && !menu.enc ? [{ t: 'Şikayet et', ic: 'bell', on: () => setReport(menu) }] : []),
              ...(menu && (menu.author === me || canDel) ? [{ t: 'Mesajı sil', ic: 'trash', danger: true, on: () => askDel(menu) }] : []),
            ].map((a: { t: string; ic: string; on: () => void; danger?: boolean }) => (
              <Pressable key={a.t} accessibilityRole="button" onPress={() => { setMenu(null); if (Platform.OS === 'ios') setTimeout(a.on, 450); else a.on(); }} style={({ pressed }) => ({ height: 50, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, borderRadius: 12, backgroundColor: pressed ? C.hover : C.card })}>
                <Icon name={a.ic} size={20} color={a.danger ? C.danger : C.muted} /><T style={{ fontFamily: F.heavy, fontSize: 15.5, color: a.danger ? '#f87171' : C.ink }}>{a.t}</T>
              </Pressable>
            ))}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
      <HatirlatSheet hedef={hatirlat} onClose={() => setHatirlat(null)} />
      <EmojiSheet open={!!reactFor} title="Tepki ver" server={f?.server || null} onClose={() => setReactFor(null)} onPick={(_, key) => { if (reactFor) react(reactFor.id, key); setReactFor(null); }} />
      <Sheet open={panel === 'daha'} onClose={() => setPanel(null)} title={isDm ? title : '#' + title}>
        <View style={{ borderRadius: 14, backgroundColor: C.card, overflow: 'hidden' }}>
          <Row icon="pin" title="Sabitlenen mesajlar" sub={`${pins.length} mesaj`} onPress={() => setPanel('pin')} />
          <Row icon="search" title={isDm ? 'Ara, fotoğraflar ve dosyalar' : 'Mesajlarda ara'} onPress={() => setPanel('ara')} />
          {!isDm && f?.channel.news && <Row icon="bell" title="Duyuruları takip et" onPress={() => setPanel('takip')} />}
          {id.startsWith('g:') && <Row icon="settings" title="Grup ayarları" onPress={() => setPanel('grup')} />}
          {!!other && <Row icon="users" title="Profili gör" onPress={() => { setPanel(null); setTimeout(() => openUser(other), Platform.OS === 'ios' ? 450 : 0); }} />}
          <Row icon="pen" title="Notlarım" sub="Sadece sen görürsün" onPress={() => setPanel('not')} last />
        </View>
      </Sheet>
      <Sheet open={panel === 'pin'} onClose={() => setPanel(null)} title="Sabitlenen mesajlar">
        {!pins.length ? <T style={{ color: C.muted, textAlign: 'center', padding: 16 }}>{canPin ? 'Henüz sabitlenen mesaj yok. Bir mesaja basılı tutup "Sabitle"ye dokun.' : 'Henüz sabitlenen mesaj yok.'}</T>
          : pins.map(pm => (
            <Pressable key={pm.id} accessibilityRole="button" accessibilityLabel={`${displayName(pm.author || '')} mesajına git`} onPress={() => { setPanel(null); jumpToMsg(pm.id); }}
              style={({ pressed }) => ({ padding: 12, borderRadius: 14, backgroundColor: pressed ? C.hover : C.card, gap: 4 })}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Avatar name={pm.author || ''} size={22} />
                <T numberOfLines={1} style={{ flex: 1, fontFamily: F.heavy, fontSize: 14 }}>{displayName(pm.author || '')}</T>
                <T style={{ fontSize: 11.5, color: C.faint }}>{dayLabel(pm.time)}</T>
              </View>
              <T numberOfLines={3} style={{ fontSize: 14, color: C.ink2 }}>{pinText(pm)}</T>
            </Pressable>
          ))}
      </Sheet>
      <Modal visible={!!report} transparent animationType="fade" onRequestClose={() => setReport(null)}>
        <Pressable accessibilityLabel="Kapat" onPress={() => setReport(null)} style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'flex-end' }}>
          <Pressable style={{ backgroundColor: C.panel, borderTopLeftRadius: 22, borderTopRightRadius: 22, padding: 16, paddingBottom: insets.bottom + 16, gap: 8 }}>
            <T accessibilityRole="header" style={{ fontFamily: F.black, fontSize: 18, marginBottom: 4 }}>Neden şikayet ediyorsun?</T>
            {REASONS.map(([k, l]) => (
              <Pressable key={k} accessibilityRole="button" onPress={() => sendReport(k)} style={({ pressed }) => ({ height: 48, justifyContent: 'center', paddingHorizontal: 14, borderRadius: 12, backgroundColor: pressed ? C.hover : C.card })}>
                <T style={{ fontFamily: F.heavy, fontSize: 15 }}>{l}</T>
              </Pressable>
            ))}
          </Pressable>
        </Pressable>
      </Modal>
    </KeyboardAvoidingView>
    </Animated.View>
    </View>
  );
}
