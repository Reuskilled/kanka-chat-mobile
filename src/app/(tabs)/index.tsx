import { useSolaKaydir } from '@/lib/kaydir';
import { memo, useMemo, useState, useEffect, useRef } from 'react';
import { Alert, Animated, PanResponder, Pressable, ScrollView, TextInput, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { router } from 'expo-router';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, F } from '@/lib/theme';
import { abs } from '@/lib/config';
import { fire, getState, liveInfo, type LiveInfo, orderServers, savePrefs, useKanka, railUnits, saveUnits, unitsWithout, newFolderId, folderName, FOLDER_COLORS, FOLDER_COLOR_AD, type Unit, openPicks, isUnread, markRead } from '@/lib/kanka';
import { KaydirSatir } from '@/components/KaydirSatir';
import { getItem, setItem } from '@/lib/storage';
import type { Channel, Folder, Server } from '@/lib/types';
import { OdaAdi, OdaSimgesi, odaSimgeVar } from '@/components/OdaAdi';
import { T, Button } from '@/components/ui';
import { joinVoice } from '@/lib/voice';
import { Icon } from '@/components/Icon';
import { Avatar } from '@/components/Avatar';
import { act, can, canAdmin, inviteUrl, kisiselDavet } from '@/lib/admin';
import { Sheet, Row } from '@/components/AdminUI';
import { maybeWelcome } from '@/components/WelcomeSheet';
import { OnbCard } from '@/components/OnbCard';
import { useTakim } from '@/lib/takim';
import { AddSheet, CatSheet, ChannelSheet, moveCat, moveIn } from '@/components/ChannelAdmin';

const fCol = (f: Folder) => (f.color != null ? FOLDER_COLORS[f.color] : C.accent);
// Kapalı klasör: içindeki ilk dört sunucunun küçük simgeleri
function FolderFace({ f, servers }: { f: Folder; servers: Server[] }) {
  const list = f.ids.map(id => servers.find(s => s.id === id)).filter(Boolean) as Server[];
  return (
    <View style={{ width: 48, height: 48, borderRadius: 16, backgroundColor: fCol(f) + '40', padding: 6, flexDirection: 'row', flexWrap: 'wrap', gap: 3 }}>
      {list.slice(0, 4).map(s => (
        <View key={s.id} style={{ width: 16.5, height: 16.5, borderRadius: 5, overflow: 'hidden', backgroundColor: C.field, alignItems: 'center', justifyContent: 'center' }}>
          {abs(s.iconImg) ? <Image source={{ uri: abs(s.iconImg)! }} style={{ width: 16.5, height: 16.5 }} contentFit="cover" /> : <T style={{ fontSize: 7.5, fontFamily: F.black, color: C.ink2 }}>{(s.icon || s.name.slice(0, 2)).slice(0, 2)}</T>}
        </View>
      ))}
    </View>
  );
}
// Satırlar sadece kendi verileri değişince yeniden çizilir (biri çevrimiçi olunca bütün liste baştan çizilmesin).
// Dokunma işleyicileri karşılaştırılmaz: hepsi ref üzerinden en güncel hali çağırır; sırası değişen simge "sira" ile yenilenir.
const ServerIcon = memo(ServerIconIc, (a, b) => a.s === b.s && a.active === b.active && a.lifted === b.lifted && a.sira === b.sira);
function ServerIconIc({ s, active, onPress, onLongPress, onPressOut, lifted }: { s: Server; active: boolean; onPress: () => void; onLongPress: () => void; onPressOut: () => void; lifted?: boolean; sira?: string }) {
  const img = abs(s.iconImg);
  // Okunmamış oda varsa solda küçük beyaz çizgi (Discord gibi); susturulmuş sunucuda gösterme
  const unread = useKanka(st => !active && !(st.prefs as any)?.muted?.includes(s.id) && s.channels.some(c => c.type !== 'voice' && c.type !== 'stage' && isUnread(st, c.id)));
  return (
    <View style={{ width: 72, alignItems: 'center', opacity: lifted ? 0.3 : 1 }}>
      {unread && <View style={{ position: 'absolute', left: 0, top: 19, width: 4, height: 10, borderTopRightRadius: 4, borderBottomRightRadius: 4, backgroundColor: C.ink }} />}
      {active && <View style={{ position: 'absolute', left: 0, top: 10, width: 4, height: 28, borderTopRightRadius: 4, borderBottomRightRadius: 4, backgroundColor: C.ink }} />}
      <Pressable accessibilityRole="button" accessibilityLabel={s.name} accessibilityHint="Taşımak ya da seçenekler için basılı tut" accessibilityState={{ selected: active }} onPress={onPress} onLongPress={onLongPress} delayLongPress={350} onPressOut={onPressOut}
        style={{ width: 48, height: 48, borderRadius: active ? 16 : 24, backgroundColor: C.field, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
        <SrvFace s={s} img={img} active={active} />
      </Pressable>
    </View>
  );
}
function SrvFace({ s, img, active }: { s: Server; img: string | null; active?: boolean }) {
  return img ? <Image source={{ uri: img }} style={{ width: 48, height: 48 }} contentFit="cover" /> :
    <T style={{ fontFamily: F.black, fontSize: 16, color: active ? C.accent : C.ink2 }}>{(s.icon || s.name.slice(0, 2)).slice(0, 3)}</T>;
}

// Çevrimiçi sayısı ayrı: durum değişiklikleri (en sık gelen güncelleme) sadece bu küçük yazıyı yeniler, ana ekranı değil
function CevrimiciSayi({ members }: { members: string[] }) {
  return <>{useKanka(st => { let n = 0; for (const m of members) { const p = st.presence[m]; if (p && p !== 'offline') n++; } return n; })}</>;
}
const ChannelRow = memo(ChannelRowIc);
function ChannelRowIc({ c, sv, active, voiceUsers, onLong }: { c: Channel; sv?: Server; active?: boolean; voiceUsers?: string[]; onLong: (c: Channel) => void }) {
  const voice = c.type === 'voice' || c.type === 'stage';
  const n = voiceUsers?.length || 0;
  const live = useKanka(st => st.vLive[c.id]);
  const unread = useKanka(st => !voice && !active && isUnread(st, c.id));
  const [peek, setPeek] = useState<string | null>(null);
  return (
    <View>
      <KaydirSatir radius={10} bg={C.panel} sag={unread ? { t: 'Okundu', ic: 'check', c: '#2563eb', on: () => markRead(c.id) } : null}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={(voice ? 'Sesli oda ' : 'Kanal ') + c.name}
        accessibilityHint="Seçenekler için basılı tut"
        onLongPress={() => onLong(c)}
        delayLongPress={350}
        onPress={async () => {
          if (!voice) return router.push({ pathname: '/kanal/[id]', params: { id: c.id } });
          if (getState().myVoice === c.id) return router.push('/ses'); // zaten içindesin
          // Yanlışlıkla dokununca odaya düşmesin: önce sor (Discord gibi)
          const who = n ? `İçeride ${n} kişi var: ${voiceUsers!.slice(0, 4).map(x => getState().users[x]?.displayName || x).join(', ')}${n > 4 ? '…' : ''}` : 'Şu an kimse yok.';
          const go = async () => { const r = await joinVoice(c.id); if (r.error) Alert.alert('Sesli odaya girilemedi', r.error); else router.push('/ses'); };
          Alert.alert(`🔊 ${c.name}`, `${who}\n${getState().myVoice ? 'Bulunduğun sesli odadan çıkıp buraya geçeceksin.' : 'Sesli odaya katılmak istiyor musun?'}`, [
            { text: 'Vazgeç', style: 'cancel' }, { text: 'Katıl', onPress: go }]);
        }}
        style={({ pressed }) => ({ height: 44, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 10, borderRadius: 10, backgroundColor: active ? C.accentSoft : pressed ? C.hover : 'transparent' })}
      >
        {c.private || c.locked ? <Icon name="lock" size={16} color={C.faint} /> : odaSimgeVar(c, sv) ? <OdaSimgesi c={c} s={sv} /> : (voice ? <Icon name="speaker" size={17} color={n ? C.online : C.faint} /> : <T style={{ fontSize: 19, color: C.faint, width: 16, textAlign: 'center' }}>#</T>)}
        <View style={{ flex: 1, minWidth: 0 }}><OdaAdi c={c} s={sv} style={{ fontFamily: n || unread ? F.heavy : F.bold, fontSize: 15, color: n || unread ? C.ink : C.muted }} /></View>
        {unread && <View accessibilityLabel="Okunmamış mesaj var" style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: C.ink }} />}
        {n > 0 && <T style={{ fontSize: 12, color: C.online, fontFamily: F.heavy }}>{n} kişi</T>}
      </Pressable>
      </KaydirSatir>
      {n > 0 && (
        <View style={{ flexDirection: 'row', gap: 4, paddingLeft: 36, paddingBottom: 6 }}>
          {voiceUsers!.slice(0, 8).map(u => live?.includes(u) ? (
            <Pressable key={u} accessibilityRole="button" accessibilityLabel={`${u} yayında, önizle`} onPress={() => setPeek(u)}>
              <Avatar name={u} size={26} />
              <View style={{ position: 'absolute', bottom: -4, left: -2, right: -2, alignItems: 'center' }}><T style={{ fontSize: 7.5, fontFamily: F.black, color: '#fff', backgroundColor: '#ef4444', paddingHorizontal: 3, borderRadius: 3, overflow: 'hidden' }}>CANLI</T></View>
            </Pressable>
          ) : <Avatar key={u} name={u} size={26} />)}
        </View>
      )}
      {!!peek && <LivePeek name={peek} ch={c} onClose={() => setPeek(null)} />}
    </View>
  );
}

const minsSince = (t: number) => Math.max(1, Math.round((Date.now() - t) / 60e3));
// Yayın önizlemesi: yayının küçük görüntüsü, kaç kişinin izlediği; "Katıl ve izle"
function LivePeek({ name, ch, onClose }: { name: string; ch: Channel; onClose: () => void }) {
  const users = useKanka(s => s.users);
  const [info, setInfo] = useState<LiveInfo | undefined>(undefined);
  useEffect(() => { let on = true; const f = () => liveInfo(name, ch.id).then(x => on && setInfo(x)); f(); const t = setInterval(f, 5000); return () => { on = false; clearInterval(t); }; }, [name, ch.id]);
  const join = async () => { onClose(); const r = await joinVoice(ch.id); if (r.error) Alert.alert('Sesli odaya girilemedi', r.error); else router.push('/ses'); };
  return (
    <Sheet open onClose={onClose} title={`${users[name]?.displayName || name} yayında`}>
      <View style={{ aspectRatio: 16 / 9, borderRadius: 14, backgroundColor: '#000', overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
        {info?.thumb ? <Image source={{ uri: info.thumb }} style={{ position: 'absolute', inset: 0 }} contentFit="contain" />
          : <T style={{ color: C.muted }}>{info === undefined ? 'Yükleniyor…' : info?.locked ? 'Bu odaya girme iznin yok' : 'Önizleme yok'}</T>}
        <View style={{ position: 'absolute', top: 8, left: 8, backgroundColor: '#ef4444', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 5 }}><T style={{ fontSize: 11, fontFamily: F.black, color: '#fff' }}>CANLI</T></View>
      </View>
      <T style={{ color: C.muted }}>🔊 {ch.name}{info?.viewers ? ` · ${info.viewers} izleyici` : ''}{info?.q ? ` · ${info.q}` : ''}{info?.since ? ` · ${minsSince(info.since)} dk` : ''}</T>
      {!info?.locked && <Button title="Katıl ve izle" onPress={join} />}
    </Sheet>
  );
}

// Takım Bul şeridi: Kanka HQ'da herkese açık ilanlar, Takım Bul'u açan sunucuda o sunucunun ilanları
function TakimSerit({ srv }: { srv: string | null }) {
  const n = useTakim(st => (srv ? st.list.filter(t => t.srv === srv && t.acik).length : st.ozet.toplam || 0));
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`Takım Bul${n ? `, ${n} açık ilan` : ''}`} onPress={() => router.push(srv ? { pathname: '/takim', params: { srv } } : '/takim')}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 10, marginHorizontal: 4, marginTop: 6, marginBottom: 2, padding: 10, borderRadius: 12, borderWidth: 1, borderColor: 'rgba(255,92,122,0.4)', backgroundColor: pressed ? C.hover : 'rgba(255,92,122,0.1)' })}>
      <T style={{ fontSize: 20 }}>🎯</T>
      <View style={{ flex: 1, minWidth: 0 }}>
        <T style={{ fontFamily: F.black, fontSize: 14 }}>Takım Bul</T>
        <T numberOfLines={1} style={{ fontSize: 12, color: C.muted }}>{n ? `${n} ilan açık${srv ? ' · bu sunucuda' : ''}` : srv ? 'Sunucunun üyeleriyle takım kur' : 'Oyun arkadaşı bul, sesli takım kur'}</T>
      </View>
      {n > 0 && <View style={{ minWidth: 22, height: 22, borderRadius: 11, paddingHorizontal: 6, backgroundColor: '#ff5c7a', alignItems: 'center', justifyContent: 'center' }}><T style={{ fontSize: 12, fontFamily: F.black, color: '#fff' }}>{n}</T></View>}
    </Pressable>
  );
}

export default function Sunucular() {
  const insets = useSafeAreaInsets();
  const solaKaydir = useSolaKaydir(); // sola kaydır: en son açık sohbete dön
  const servers = useKanka(s => s.servers);
  const voice = useKanka(s => s.voice);
  const [sel, setSel] = useState<string | null>(null);
  useEffect(() => { getItem('kanka-son-sunucu').then(v => v && setSel(v)); }, []);
  const want = useKanka(s => s.selServer); // katılınca / kurunca başka ekrandan seçilen sunucu
  const [pickedAt, setPickedAt] = useState(0);
  const order = useKanka(s => s.prefs?.order);
  const prefs = useKanka(s => s.prefs);
  const list = useMemo(() => orderServers(servers, order), [servers, order]);
  const units = useMemo(() => railUnits(servers, prefs), [servers, prefs]);
  const [folderMenu, setFolderMenu] = useState<Folder | null>(null);
  const [folderPick, setFolderPick] = useState<Server | null>(null);
  const cur = want && want.n > pickedAt ? want.id : sel;
  const server = list.find(s => s.id === cur) || list[0];
  useEffect(() => { maybeWelcome(server); }, [server]);
  const [srvMenu, setSrvMenu] = useState<Server | null>(null);
  const [chMenu, setChMenu] = useState<Channel | null>(null);
  const [catMenu, setCatMenu] = useState<{ id: string; name: string } | null>(null);
  const [editCh, setEditCh] = useState<Channel | null>(null);
  const [editCat, setEditCat] = useState<{ id: string | null; name: string } | null>(null);
  const [addIn, setAddIn] = useState<{ cat: string | null } | null>(null);
  const [closed, setClosed] = useState<Record<string, boolean>>({});

  // ---- Sıra: basılı tut ve sürükle (bırakmadan kaydırırsan taşır, kaydırmadan bırakırsan menü açılır) ----
  // Taşınan şey bir "birim": tek sunucu ya da klasörün tamamı. Klasör açıkken boyu farklı olduğu için yerler ölçülerek bulunur.
  const [drag, setDrag] = useState<{ key: string; from: number; to: number } | null>(null);
  const dragRef = useRef<{ key: string; from: number; to: number } | null>(null);
  const moved = useRef(false);
  const [dy] = useState(() => new Animated.Value(0));
  const unitsRef = useRef(units);
  useEffect(() => { unitsRef.current = units; }, [units]);
  const centers = useRef<number[]>([]);
  // PanResponder bir kez kurulur; ref'leri sadece dokunma olaylarında okur (render sırasında değil)
  // eslint-disable-next-line react-hooks/refs
  const [pan] = useState(() => {
    const end = (commit: boolean) => {
      const d = dragRef.current; dragRef.current = null; setDrag(null); dy.setValue(0);
      if (!d || !commit || d.to === d.from) return;
      const u = [...unitsRef.current]; const [x] = u.splice(d.from, 1); u.splice(d.to, 0, x);
      saveUnits(u);
    };
    return PanResponder.create({
      onMoveShouldSetPanResponderCapture: () => !!dragRef.current,
      onPanResponderGrant: () => { moved.current = true; },
      onPanResponderMove: (_, g) => {
        const d = dragRef.current; if (!d) return;
        dy.setValue(g.dy);
        const c = (centers.current[d.from] ?? 0) + g.dy;
        const to = centers.current.filter((y, j) => j !== d.from && j < unitsRef.current.length && y < c).length;
        if (to !== d.to) { dragRef.current = { ...d, to }; setDrag(dragRef.current); }
      },
      onPanResponderRelease: () => end(true),
      onPanResponderTerminate: () => end(false),
      onPanResponderTerminationRequest: () => false,
    });
  });
  const cancelDrag = () => { dragRef.current = null; setDrag(null); dy.setValue(0); };
  const startDrag = (key: string, i: number) => { moved.current = false; dragRef.current = { key, from: i, to: i }; setDrag(dragRef.current); };
  const pressOut = (key: string, open: () => void) => setTimeout(() => { if (dragRef.current?.key === key && !moved.current) { cancelDrag(); open(); } }, 120);
  const unitKey = (u: Unit) => (u.f ? 'f:' + u.f.id : u.id);
  const toggleFolder = (fid: string) => { const u = units.map(x => (x.f?.id === fid ? { f: { ...x.f, open: !x.f.open } } : x)); saveUnits(u); };
  // Menüden taşıma: klasördeyse klasörün içinde, değilse birimler arasında
  const menuPos = (sv: Server) => {
    const inF = units.find(u => u.f?.ids.includes(sv.id))?.f;
    return inF ? { inF, index: inF.ids.indexOf(sv.id), count: inF.ids.length } : { inF: undefined, index: units.findIndex(u => u.id === sv.id), count: units.length };
  };
  const moveSrv = (sv: Server, to: number) => {
    const { inF, index } = menuPos(sv); if (index < 0) return;
    if (inF) { const ids = [...inF.ids]; ids.splice(index, 1); ids.splice(Math.max(0, Math.min(ids.length, to)), 0, sv.id); saveUnits(units.map(u => (u.f?.id === inF.id ? { f: { ...inF, ids } } : u))); return; }
    const u = [...units]; const [x] = u.splice(index, 1); u.splice(Math.max(0, Math.min(u.length, to)), 0, x); saveUnits(u);
  };
  const unfolder = (sv: Server) => { const inF = menuPos(sv).inF; if (!inF) return; const u = unitsWithout(units, sv.id), at = u.findIndex(x => x.f?.id === inF.id); u.splice(at < 0 ? u.length : at + 1, 0, { id: sv.id }); saveUnits(u); };
  const wantRef = useRef(want); useEffect(() => { wantRef.current = want; }, [want]);
  const pick = (id: string) => { setSel(id); setPickedAt(wantRef.current?.n ?? 0); setItem('kanka-son-sunucu', id); };

  const groups = useMemo(() => {
    if (!server) return [];
    const out: { id: string; name: string; list: Channel[] }[] = [];
    const none = server.channels.filter(c => !c.cat || !server.categories.some(k => k.id === c.cat));
    if (none.length) out.push({ id: '_', name: '', list: none });
    for (const k of server.categories) { const list = server.channels.filter(c => c.cat === k.id); if (list.length) out.push({ id: k.id, name: k.name, list }); }
    return out;
  }, [server]);
  const banner = abs(server?.banner);

  return (
    <View style={{ flex: 1, flexDirection: 'row', backgroundColor: C.bgDeep, paddingTop: insets.top }} {...solaKaydir}>
      <ScrollView accessibilityLabel="Sunucular" scrollEnabled={!drag} style={{ width: 72, flexGrow: 0 }} contentContainerStyle={{ gap: 10, paddingVertical: 14, alignItems: 'center' }} showsVerticalScrollIndicator={false}>
        <Pressable accessibilityRole="button" accessibilityLabel="Mesajlar" onPress={() => router.navigate('/mesajlar')} style={{ width: 48, height: 48, borderRadius: 16, backgroundColor: C.accent, alignItems: 'center', justifyContent: 'center' }}>
          <T style={{ color: C.onAccent, fontFamily: F.black, fontSize: 22 }}>K</T>
        </Pressable>
        <View style={{ width: 32, height: 2, borderRadius: 2, backgroundColor: C.lineStrong }} />
        <View {...pan.panHandlers} style={{ gap: 10 }}>
          {units.map((u, i) => {
            const key = unitKey(u), lifted = drag?.key === key;
            const sv = u.f ? null : servers.find(x => x.id === u.id);
            if (!u.f && !sv) return null;
            return (
              <View key={key} onLayout={e => { centers.current[i] = e.nativeEvent.layout.y + e.nativeEvent.layout.height / 2; }}>
                {drag && drag.to === i && drag.to < drag.from && <View style={{ position: 'absolute', top: -6, left: 16, right: 16, height: 3, borderRadius: 2, backgroundColor: C.accent }} />}
                {sv ? (
                  <ServerIcon s={sv} active={sv.id === server?.id} lifted={lifted} sira={key + ':' + i} onPress={() => pick(sv.id)} onLongPress={() => startDrag(key, i)} onPressOut={() => pressOut(key, () => setSrvMenu(sv))} />
                ) : u.f && (
                  <View style={{ width: 72, alignItems: 'center', opacity: lifted ? 0.3 : 1 }}>
                    <View style={{ width: 62, alignItems: 'center', gap: 10, borderRadius: 18, paddingBottom: u.f.open ? 7 : 0, backgroundColor: u.f.open ? fCol(u.f) + '29' : 'transparent' }}>
                      <View style={{ width: 72, alignItems: 'center' }}>
                        {!u.f.open && u.f.ids.includes(server?.id || '') && <View style={{ position: 'absolute', left: 0, top: 10, width: 4, height: 28, borderTopRightRadius: 4, borderBottomRightRadius: 4, backgroundColor: C.ink }} />}
                        <Pressable accessibilityRole="button" accessibilityLabel={`${folderName(u.f, servers)} klasörü, ${u.f.ids.length} sunucu`} accessibilityState={{ expanded: u.f.open }} accessibilityHint="Açıp kapatmak için dokun, seçenekler için basılı tut"
                          onPress={() => toggleFolder(u.f!.id)} onLongPress={() => startDrag(key, i)} onPressOut={() => { const f = u.f!; pressOut(key, () => setFolderMenu(f)); }} delayLongPress={350}
                          style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}>
                          {u.f.open ? <Icon name="folder" size={26} color={fCol(u.f)} stroke={2.2} /> : <FolderFace f={u.f} servers={servers} />}
                        </Pressable>
                      </View>
                      {u.f.open && u.f.ids.map(id => { const m = servers.find(x => x.id === id); return m ? <ServerIcon key={id} s={m} active={m.id === server?.id} sira={id} onPress={() => pick(m.id)} onLongPress={() => setSrvMenu(m)} onPressOut={() => {}} /> : null; })}
                    </View>
                  </View>
                )}
                {drag && drag.to === i && drag.to > drag.from && <View style={{ position: 'absolute', bottom: -6, left: 16, right: 16, height: 3, borderRadius: 2, backgroundColor: C.accent }} />}
                {lifted && (
                  <Animated.View pointerEvents="none" style={{ position: 'absolute', left: 12, top: 0, width: 48, height: 48, borderRadius: 16, overflow: 'hidden', backgroundColor: C.field, alignItems: 'center', justifyContent: 'center', transform: [{ translateY: dy }, { scale: 1.08 }], borderWidth: 2, borderColor: C.accent, zIndex: 10 }}>
                    {sv ? <SrvFace s={sv} img={abs(sv.iconImg)} /> : u.f && <FolderFace f={u.f} servers={servers} />}
                  </Animated.View>
                )}
              </View>
            );
          })}
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Sunucu ekle" onPress={() => router.push('/sunucu-ekle' as any)} style={({ pressed }) => ({ width: 48, height: 48, borderRadius: 24, backgroundColor: pressed ? C.accentSoft : C.field, alignItems: 'center', justifyContent: 'center' })}>
          <Icon name="plus" size={22} color={C.online} stroke={2.6} />
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Sunucu keşfet" onPress={() => router.push('/kesfet' as any)} style={({ pressed }) => ({ width: 48, height: 48, borderRadius: 24, backgroundColor: pressed ? C.accentSoft : C.field, alignItems: 'center', justifyContent: 'center' })}>
          <Icon name="search" size={20} color={C.online} stroke={2.4} />
        </Pressable>
      </ScrollView>
      <View style={{ flex: 1, backgroundColor: C.panel, borderTopLeftRadius: 18, overflow: 'hidden' }}>
        {!server ? (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 8 }}>
            <T style={{ fontFamily: F.black, fontSize: 18 }}>Henüz bir sunucun yok</T>
            <T style={{ color: C.muted, textAlign: 'center' }}>Bir davet linkiyle katıl ya da + ile kendi sunucunu kur.</T>
          </View>
        ) : (
          <>
            <View style={[{ justifyContent: 'flex-end', padding: 16, backgroundColor: server.bannerColor || '#1c1410' }, banner ? { aspectRatio: 16 / 9, maxHeight: 190 } : { height: 120 }]}>{/* afiş tam görünsün: ortadaki logo ismin altına girmesin */}
              {banner && <Image source={{ uri: banner }} style={{ position: 'absolute', inset: 0 }} contentFit="cover" />}
              <LinearGradient colors={banner ? ['rgba(0,0,0,0)', 'rgba(0,0,0,0.1)', 'rgba(0,0,0,0.85)'] : ['rgba(255,255,255,0.06)', 'rgba(0,0,0,0.35)']} locations={banner ? [0, 0.5, 1] : undefined} style={{ position: 'absolute', inset: 0 }} />
              <Pressable accessibilityRole="button" accessibilityLabel="Sunucu ayarları ve davet" onPress={() => router.push(`/sunucu/${server.id}` as any)} hitSlop={8}
                style={{ position: 'absolute', top: 12, right: 12, width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(0,0,0,0.45)', alignItems: 'center', justifyContent: 'center' }}>
                <Icon name={canAdmin(server) ? 'settings' : 'userAdd'} size={20} color="#fff" />
              </Pressable>
              <T accessibilityRole="header" numberOfLines={1} style={{ fontFamily: F.black, fontSize: 19 }}>{server.name}</T>
              <T style={{ fontSize: 12.5, color: '#d4d4d8', marginTop: 2 }}>{server.members.length} üye · <CevrimiciSayi members={server.members} /> çevrimiçi</T>
            </View>
            <ScrollView contentContainerStyle={{ padding: 8, paddingBottom: 24 }}>
              <OnbCard serverId={server.id} />
              {(server.id === 's1' || server.takimOn) && <TakimSerit srv={server.id === 's1' ? null : server.id} />}
              {groups.map(g => (
                <View key={g.id}>
                  {!!g.name && (
                    <Pressable accessibilityRole="button" accessibilityLabel={`${g.name} kategorisi`} accessibilityState={{ expanded: !closed[g.id] }} accessibilityHint="Daraltmak için dokun, seçenekler için basılı tut"
                      onPress={() => setClosed(x => ({ ...x, [g.id]: !x[g.id] }))} onLongPress={() => setCatMenu({ id: g.id, name: g.name })} delayLongPress={350}
                      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 6, paddingTop: 12, paddingBottom: 4, opacity: pressed ? 0.6 : 1 })}>
                      <View style={{ transform: [{ rotate: closed[g.id] ? '-90deg' : '0deg' }] }}><Icon name="down" size={12} color={C.muted} stroke={2.6} /></View>
                      <T style={{ flex: 1, fontSize: 11.5, fontFamily: F.black, color: C.muted, letterSpacing: 0.7 }}>{g.name.toLocaleUpperCase('tr')}</T>
                    </Pressable>
                  )}
                  {(closed[g.id] ? g.list.filter(c => voice[c.id]?.length) : g.list).map(c => <ChannelRow key={c.id} c={c} sv={server} voiceUsers={voice[c.id]} onLong={setChMenu} />)}
                </View>
              ))}
            </ScrollView>
          </>
        )}
      </View>
      {srvMenu && (() => { const mp = menuPos(srvMenu); return <ServerMenu s={srvMenu} index={mp.index} count={mp.count} folder={mp.inF ? folderName(mp.inF, servers) : null} onClose={() => setSrvMenu(null)} onMove={to => moveSrv(srvMenu, to)}
        onFolder={() => { const sv = srvMenu; setSrvMenu(null); if (mp.inF) unfolder(sv); else setTimeout(() => setFolderPick(sv), 350); }} />; })()}
      {folderPick && <FolderPick s={folderPick} units={units} servers={servers} onClose={() => setFolderPick(null)} />}
      {folderMenu && <FolderMenu f={folderMenu} units={units} servers={servers} onClose={() => setFolderMenu(null)} />}
      {server && chMenu && <ChannelMenu s={server} c={chMenu} onClose={() => setChMenu(null)} onEdit={() => { const c = chMenu; setChMenu(null); setTimeout(() => setEditCh(c), 350); }} />}
      {server && catMenu && <CatMenu s={server} cat={catMenu} onClose={() => setCatMenu(null)}
        onEdit={() => { const k = catMenu; setCatMenu(null); setTimeout(() => setEditCat(k), 350); }}
        onAdd={() => { const k = catMenu; setCatMenu(null); setTimeout(() => setAddIn({ cat: k.id }), 350); }} />}
      {server && <ChannelSheet s={server} c={editCh} onClose={() => setEditCh(null)} />}
      {server && <CatSheet s={server} cat={editCat} onClose={() => setEditCat(null)} />}
      {server && <AddSheet s={server} open={!!addIn} cat={addIn?.cat ?? null} onClose={() => setAddIn(null)} />}
    </View>
  );
}

// ---- Basılı tutunca açılan menüler ----
function ServerMenu({ s, index, count, folder, onClose, onMove, onFolder }: { s: Server; index: number; count: number; folder: string | null; onClose: () => void; onMove: (to: number) => void; onFolder: () => void }) {
  const leave = () => Alert.alert(`${s.name} sunucusundan ayrıl`, 'Davetle tekrar katılabilirsin.', [
    { text: 'Vazgeç', style: 'cancel' },
    { text: 'Ayrıl', style: 'destructive', onPress: async () => { const e = await act('leaveServer', s.id); if (e) Alert.alert('Ayrılamadın', e); else onClose(); } },
  ]);
  return (
    <Sheet open onClose={onClose} title={s.name}>
      <T style={{ fontSize: 12.5, color: C.muted, marginTop: -6 }}>Sıra: {index + 1}/{count} · simgeyi basılı tutup sürükleyerek de taşıyabilirsin</T>
      <View style={{ borderRadius: 14, backgroundColor: C.card, overflow: 'hidden' }}>
        <Row icon="up" title="Yukarı taşı" onPress={index > 0 ? () => onMove(index - 1) : undefined} />
        <Row icon="down" title="Aşağı taşı" onPress={index < count - 1 ? () => onMove(index + 1) : undefined} />
        <Row icon="star" title="En üste taşı" onPress={index > 0 ? () => { onMove(0); onClose(); } : undefined} />
        <Row icon="folder" title={folder ? 'Klasörden çıkar' : 'Klasöre ekle'} sub={folder || undefined} onPress={onFolder} last />
      </View>
      <View style={{ borderRadius: 14, backgroundColor: C.card, overflow: 'hidden' }}>
        <Row icon="bell" title="Bildirimler" onPress={() => { onClose(); router.push({ pathname: '/bildirim-ayarlari', params: { sid: s.id } }); }} />
        {!!s.picks && <Row icon="check" title="İlgi alanlarım" onPress={() => { onClose(); openPicks(s.id); }} />}
        <Row icon={canAdmin(s) ? 'settings' : 'userAdd'} title={canAdmin(s) ? 'Sunucu ayarları' : 'Davet et ve bilgiler'} onPress={() => { onClose(); router.push(`/sunucu/${s.id}` as any); }} />
        {!!(s.invite || s.vanity) && <Row icon="userAdd" title="Davet linkini kopyala" onPress={async () => { Clipboard.setStringAsync(await kisiselDavet(s)); onClose(); }} />}
        {!s.public && s.owner !== getMe() && <Row icon="logout" title="Sunucudan ayrıl" danger onPress={leave} last />}
      </View>
    </Sheet>
  );
}
const getMe = () => getState().me;

// Sunucuyu bir klasöre koy ya da başka bir sunucuyla yeni klasör aç
function FolderPick({ s, units, servers, onClose }: { s: Server; units: Unit[]; servers: Server[]; onClose: () => void }) {
  const folders = units.filter(u => u.f).map(u => u.f!), others = units.filter(u => !u.f && u.id !== s.id).map(u => servers.find(x => x.id === u.id)).filter(Boolean) as Server[];
  const into = (fid: string) => { const u = unitsWithout(units, s.id).map(x => (x.f?.id === fid ? { f: { ...x.f, ids: [...x.f.ids, s.id] } } : x)); saveUnits(u); onClose(); };
  const withOne = (o: Server) => { const u = unitsWithout(units, s.id), at = u.findIndex(x => x.id === o.id); u.splice(at, 1, { f: { id: newFolderId(), name: '', color: null, open: true, ids: [o.id, s.id] } }); saveUnits(u); onClose(); };
  return (
    <Sheet open onClose={onClose} title="Klasöre ekle">
      {folders.length > 0 && (
        <View style={{ borderRadius: 14, backgroundColor: C.card, overflow: 'hidden' }}>
          {folders.map((f, k) => <Row key={f.id} icon="folder" iconColor={fCol(f)} title={folderName(f, servers)} sub={`${f.ids.length} sunucu`} onPress={() => into(f.id)} last={k === folders.length - 1} />)}
        </View>
      )}
      {others.length > 0 && <T style={{ fontSize: 12.5, color: C.muted }}>Yeni klasör: {s.name} şununla birlikte</T>}
      {others.length > 0 && (
        <View style={{ borderRadius: 14, backgroundColor: C.card, overflow: 'hidden' }}>
          {others.map((o, k) => <Row key={o.id} icon="plus" title={o.name} onPress={() => withOne(o)} last={k === others.length - 1} />)}
        </View>
      )}
      {!folders.length && !others.length && <T style={{ color: C.muted }}>Klasöre koyacak başka sunucun yok.</T>}
    </Sheet>
  );
}

// Klasöre basılı tutunca: ad, renk, aç/kapat, dağıt
function FolderMenu({ f, units, servers, onClose }: { f: Folder; units: Unit[]; servers: Server[]; onClose: () => void }) {
  const [name, setName] = useState(f.name || '');
  const [color, setColor] = useState<number | null>(f.color ?? null);
  const put = (nf: Folder | null) => { const u: Unit[] = []; for (const x of units) { if (x.f?.id !== f.id) u.push(x); else if (nf) u.push({ f: nf }); else u.push(...x.f.ids.map(id => ({ id }))); } saveUnits(u); };
  return (
    <Sheet open onClose={onClose} title={folderName(f, servers)}>
      <View style={{ gap: 8 }}>
        <T style={{ fontSize: 12.5, color: C.muted, fontFamily: F.bold }}>KLASÖR ADI</T>
        <TextInput value={name} onChangeText={setName} maxLength={32} placeholder={folderName({ ...f, name: '' }, servers)} placeholderTextColor={C.faint} accessibilityLabel="Klasör adı"
          style={{ height: 46, borderRadius: 12, paddingHorizontal: 14, backgroundColor: C.field, color: C.ink, fontFamily: F.bold, fontSize: 15 }} />
        <T style={{ fontSize: 12.5, color: C.muted, fontFamily: F.bold, marginTop: 4 }}>RENK</T>
        <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          {FOLDER_COLORS.map((c, k) => (
            <Pressable key={c} accessibilityRole="radio" accessibilityLabel={FOLDER_COLOR_AD[k]} accessibilityState={{ checked: color === k }} onPress={() => setColor(k)}
              style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: c, borderWidth: 3, borderColor: color === k ? C.ink : 'transparent' }} />
          ))}
        </View>
        <Button title="Kaydet" style={{ marginTop: 6 }} onPress={() => { put({ ...f, name: name.trim().slice(0, 32), color }); onClose(); }} />
      </View>
      <View style={{ borderRadius: 14, backgroundColor: C.card, overflow: 'hidden' }}>
        <Row icon="folder" title={f.open ? 'Klasörü kapat' : 'Klasörü aç'} onPress={() => { put({ ...f, open: !f.open }); onClose(); }} />
        <Row icon="trash" title="Klasörü dağıt" sub="Sunucular yerinde kalır" danger onPress={() => { put(null); onClose(); }} last />
      </View>
    </Sheet>
  );
}

function ChannelMenu({ s, c, onClose, onEdit }: { s: Server; c: Channel; onClose: () => void; onEdit: () => void }) {
  const voice = c.type === 'voice' || c.type === 'stage';
  const lvl = useKanka(st => st.prefs?.ch?.[c.id]);
  const admin = can(s, 'manageChannels');
  const same = s.channels.filter(x => (x.cat || null) === (c.cat || null)), pos = same.findIndex(x => x.id === c.id);
  const setLvl = (v: 'all' | 'none' | null) => savePrefs(p => { const ch = { ...(p.ch || {}) }; if (v) ch[c.id] = v; else delete ch[c.id]; return { ...p, ch }; });
  const del = () => Alert.alert('Odayı sil', `${voice ? '' : '#'}${c.name}${voice ? '' : ' ve içindeki tüm mesajlar'} silinecek. Emin misin?`, [
    { text: 'Vazgeç', style: 'cancel' },
    { text: 'Sil', style: 'destructive', onPress: async () => { const e = await act('deleteChannel', { serverId: s.id, channelId: c.id }); if (e) Alert.alert('Silinemedi', e); else onClose(); } },
  ]);
  return (
    <Sheet open onClose={onClose} title={(voice ? '🔊 ' : '# ') + c.name}>
      {!voice && (
        <View style={{ borderRadius: 14, backgroundColor: C.card, overflow: 'hidden' }}>
          <Row icon="check" title="Okundu olarak işaretle" onPress={() => { fire('read', c.id); onClose(); }} last />
        </View>
      )}
      {!voice && (
        <View style={{ gap: 6 }}>
          <T style={{ fontSize: 12, fontFamily: F.black, color: C.muted, letterSpacing: 0.6, paddingLeft: 4 }}>BİLDİRİMLER</T>
          <View style={{ borderRadius: 14, backgroundColor: C.card, overflow: 'hidden' }}>
            {([[null, 'Sunucu ayarını kullan', 'Varsayılan: sadece etiketlenince'], ['all', 'Tüm mesajlar', 'Her yeni mesajda bildirim'], ['none', 'Kapalı', 'Bu odadan hiç bildirim gelmez']] as const).map(([v, t, sub], i) => (
              <Row key={t} title={t} sub={sub} onPress={() => setLvl(v)} last={i === 2} right={(lvl || null) === v ? <Icon name="check" size={18} color={C.accent} stroke={3} /> : undefined} />
            ))}
          </View>
        </View>
      )}
      {admin && (
        <View style={{ borderRadius: 14, backgroundColor: C.card, overflow: 'hidden' }}>
          <Row icon="pen" title="Odayı düzenle" onPress={onEdit} />
          <Row icon="up" title="Yukarı taşı" onPress={pos > 0 ? () => moveIn(s, c, -1) : undefined} />
          <Row icon="down" title="Aşağı taşı" onPress={pos >= 0 && pos < same.length - 1 ? () => moveIn(s, c, 1) : undefined} />
          <Row icon="plus" title="Odayı çoğalt" onPress={async () => { const e = await act('chDuplicate', { serverId: s.id, channelId: c.id }); if (e) Alert.alert('Olmadı', e); else onClose(); }} />
          <Row icon="trash" title="Odayı sil" danger onPress={del} last />
        </View>
      )}
    </Sheet>
  );
}

function CatMenu({ s, cat, onClose, onEdit, onAdd }: { s: Server; cat: { id: string; name: string }; onClose: () => void; onEdit: () => void; onAdd: () => void }) {
  const admin = can(s, 'manageChannels');
  const i = s.categories.findIndex(k => k.id === cat.id);
  const del = () => Alert.alert('Kategoriyi sil', 'İçindeki odalar silinmez, kategorisiz kalır.', [
    { text: 'Vazgeç', style: 'cancel' },
    { text: 'Sil', style: 'destructive', onPress: async () => { const e = await act('catDelete', { serverId: s.id, catId: cat.id }); if (e) Alert.alert('Silinemedi', e); else onClose(); } },
  ]);
  const readAll = () => { s.channels.filter(c => c.cat === cat.id && c.type !== 'voice' && c.type !== 'stage').forEach(c => fire('read', c.id)); onClose(); };
  return (
    <Sheet open onClose={onClose} title={cat.name}>
      <View style={{ borderRadius: 14, backgroundColor: C.card, overflow: 'hidden' }}>
        <Row icon="check" title="Hepsini okundu işaretle" onPress={readAll} last={!admin} />
        {admin && <Row icon="plus" title="Bu kategoriye oda ekle" onPress={onAdd} />}
        {admin && <Row icon="pen" title="Kategoriyi düzenle" onPress={onEdit} />}
        {admin && <Row icon="up" title="Yukarı taşı" onPress={i > 0 ? () => moveCat(s, cat.id, -1) : undefined} />}
        {admin && <Row icon="down" title="Aşağı taşı" onPress={i >= 0 && i < s.categories.length - 1 ? () => moveCat(s, cat.id, 1) : undefined} />}
        {admin && <Row icon="trash" title="Kategoriyi sil" danger onPress={del} last />}
      </View>
      {!admin && <T style={{ fontSize: 12.5, color: C.faint, textAlign: 'center' }}>Kategoriyi düzenlemek için “Odaları yönet” yetkin olmalı.</T>}
    </Sheet>
  );
}
