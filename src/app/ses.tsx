import { useEffect, useMemo, useState } from 'react';
import { Alert, Animated, Modal, PanResponder, Platform, Pressable, ScrollView, View, useWindowDimensions } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, F } from '@/lib/theme';
import { useKanka, setVoice, findChannel } from '@/lib/kanka';
import { can } from '@/lib/admin';
import { yayinVar } from '@/lib/yayin';
import { dikKilitle, serbestBirak, yatayKilitle } from '@/lib/yon';
import { leaveVoice, pttHold, setPtt, toggleDeaf, toggleMute, cikisSec, cikisYenile, sesCikislari, type Rota, voiceTitle, toggleCam, toggleScreen, flipCam, watchStream, getLocalVideo, getRemoteVideo, sidOf } from '@/lib/voice';
import { VideoView } from '@/components/VideoView';
import { T, IconButton } from '@/components/ui';
import { Icon } from '@/components/Icon';
import { Avatar } from '@/components/Avatar';
import { AfisArka, StilliIsim } from '@/components/Kozmetik';
import { InstrumentSheet } from '@/components/Instrument';
import { Sheet } from '@/components/AdminUI';
import { PingSheet, SoundboardSheet, StageBar, VoiceModSheet, canModVoice } from '@/components/VoicePanels';

type TileInfo = { name: string; me: boolean; sid: string | null; video: any; mirror: boolean; live: boolean; watching: boolean; sharing: boolean };

function Tile({ t, speaking, muted, deaf, srv, onOpen, onLong }: { t: TileInfo; speaking: boolean; muted?: boolean; deaf?: boolean; srv?: boolean; onOpen: () => void; onLong?: () => void }) {
  const u = useKanka(s => s.users[t.name]);
  const name = u?.displayName || t.name;
  const big = !!t.video || t.sharing || t.live;
  return (
    <Pressable onPress={t.video ? onOpen : t.live && t.sid ? () => watchStream(t.sid!, true) : undefined} onLongPress={onLong} delayLongPress={400} disabled={!t.video && !(t.live && t.sid) && !onLong}
      accessibilityRole={t.video || t.live || onLong ? 'button' : undefined}
      accessibilityLabel={`${name}${t.me ? ' (sen)' : ''}${speaking ? ', konuşuyor' : ''}${muted ? ', mikrofonu kapalı' : ''}${t.live && !t.watching ? ', ekran paylaşıyor, izlemek için dokun' : t.video ? ', görüntüyü büyütmek için dokun' : ''}`}
      style={{ flexBasis: big ? '100%' : '47%', flexGrow: 1, height: big ? 230 : 170, borderRadius: 18, backgroundColor: C.card, borderWidth: 1.5, borderColor: speaking ? C.online : C.line, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
      {!t.video && speaking && <AfisArka id={u?.nameBanner} radius={0} dim={0.2} />}
      {t.video ? <VideoView stream={t.video} mirror={t.mirror} fit={t.live ? 'contain' : 'cover'} style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} />
        : <View style={{ borderRadius: 40, padding: 3, borderWidth: 3, borderColor: speaking ? C.online : 'transparent' }}><Avatar name={t.name} size={68} /></View>}
      {t.sharing && <T style={{ marginTop: 10, fontSize: 13, color: C.muted, fontFamily: F.bold }}>Ekranını paylaşıyorsun</T>}
      {t.live && !t.watching && !t.me && (
        <View style={{ marginTop: 10, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, height: 34, borderRadius: 17, backgroundColor: C.accent }}>
          <Icon name="screen" size={16} color={C.onAccent} /><T style={{ fontFamily: F.black, fontSize: 13.5, color: C.onAccent }}>Yayını izle</T>
        </View>
      )}
      {(t.live || t.sharing) && <View style={{ position: 'absolute', top: 10, left: 10, paddingHorizontal: 8, height: 22, borderRadius: 6, backgroundColor: C.danger, justifyContent: 'center' }}><T style={{ fontFamily: F.black, fontSize: 11, color: '#fff' }}>CANLI</T></View>}
      {t.me && t.video && !t.sharing && (
        <Pressable accessibilityRole="button" accessibilityLabel="Kamerayı çevir" onPress={flipCam} hitSlop={8}
          style={{ position: 'absolute', top: 10, right: 10, width: 38, height: 38, borderRadius: 19, backgroundColor: 'rgba(0,0,0,0.55)', alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="flip" size={19} color="#fff" />
        </Pressable>
      )}
      <View style={{ position: 'absolute', left: 10, bottom: 10, right: 44, flexDirection: 'row' }}>
        <View style={{ flexDirection: 'row', backgroundColor: 'rgba(0,0,0,0.55)', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, flexShrink: 1 }}><StilliIsim text={name + (t.me ? ' (sen)' : '')} ns={u?.nameStyle} style={{ fontFamily: F.heavy, fontSize: 13, color: C.ink }} /></View>
      </View>
      {(muted || deaf || srv) && (
        // yetkili susturduysa kırmızı, kendisi kapattıysa sade (web ile aynı)
        <View style={{ position: 'absolute', right: 8, bottom: 8, width: 28, height: 28, borderRadius: 14, backgroundColor: srv ? C.danger : 'rgba(0,0,0,0.55)', alignItems: 'center', justifyContent: 'center' }}>
          <Icon name={deaf ? 'headphonesOff' : 'micOff'} size={15} color={srv ? '#fff' : '#c4c4cc'} stroke={2.6} />
        </View>
      )}
    </Pressable>
  );
}

// Büyük görüntü (yayın / kamera): açıkken telefon yan çevrilebilir (otomatik döndürme açıksa kendiliğinden),
// "Yan çevir" düğmesi otomatik döndürme kapalı olsa da ekranı yatay yapar. Kapanınca uygulama yine dik olur.
// Kontroller dokununca görünür, birkaç saniye sonra kaybolur (yatayda görüntünün üstünü kapatmasın).
function BuyukGoruntu({ t, title, onClose, onStop }: { t: TileInfo; title: string; onClose: () => void; onStop?: () => void }) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const yatay = width > height;
  const [ui, setUi] = useState(true);
  useEffect(() => { serbestBirak(); return () => { dikKilitle(); }; }, []);
  useEffect(() => { if (!ui) return; const tm = setTimeout(() => setUi(false), 3500); return () => clearTimeout(tm); }, [ui, yatay]);
  const cevir = () => { (yatay ? dikKilitle : yatayKilitle)(); setUi(true); };
  return (
    <View style={{ flex: 1, backgroundColor: '#000' }}>
      <StatusBar hidden={yatay} style="light" />
      <Pressable accessibilityRole="button" accessibilityLabel={ui ? 'Kontrolleri gizle' : 'Kontrolleri göster'} onPress={() => setUi(v => !v)} style={{ flex: 1 }}>
        <VideoView stream={t.video} mirror={t.mirror} fit="contain" style={{ flex: 1 }} />
      </Pressable>
      {ui && (
        <View pointerEvents="box-none" style={{ position: 'absolute', top: yatay ? 10 : insets.top + 8, left: Math.max(insets.left, 8), right: Math.max(insets.right, 8), flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <IconButton label="Küçült" bg="rgba(0,0,0,0.55)" onPress={onClose}><Icon name="down" color="#fff" stroke={2.4} /></IconButton>
          <T numberOfLines={1} style={{ flex: 1, fontFamily: F.heavy, fontSize: 15, textShadowColor: 'rgba(0,0,0,0.6)', textShadowRadius: 6 }}>{title}</T>
          {Platform.OS !== 'web' && <IconButton label={yatay ? 'Dik hâle dön' : 'Yan çevir'} bg="rgba(0,0,0,0.55)" onPress={cevir}><Icon name="rotate" color="#fff" /></IconButton>}
          {onStop && <Pressable accessibilityRole="button" onPress={onStop} style={{ paddingHorizontal: 14, height: 36, borderRadius: 18, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'center' }}><T style={{ fontFamily: F.heavy, fontSize: 13 }}>İzlemeyi bırak</T></Pressable>}
        </View>
      )}
    </View>
  );
}

// Bas-konuş: tek dokunuşla aç/kapat; açıkken büyük düğmeye basılı tuttuğun sürece konuşursun
function PttBar() {
  const ptt = useKanka(s => s.ptt), muted = useKanka(s => s.muted);
  const [down, setDown] = useState(false);
  return (
    <View style={{ backgroundColor: C.panel, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingTop: 12, paddingHorizontal: 14, gap: 12, alignItems: 'center' }}>
      <Pressable accessibilityRole="switch" accessibilityState={{ checked: ptt }} accessibilityLabel="Bas-konuş" onPress={() => setPtt(!ptt)}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 8, height: 34, paddingHorizontal: 14, borderRadius: 17, backgroundColor: ptt ? C.accentSoft : C.field, borderWidth: 1, borderColor: ptt ? C.accent : 'transparent' }}>
        <Icon name="mic" size={16} color={ptt ? C.accent : C.muted} />
        <T style={{ fontFamily: F.heavy, fontSize: 13.5, color: ptt ? C.accent : C.ink2 }}>Bas-konuş {ptt ? 'açık' : 'kapalı'}</T>
      </Pressable>
      {ptt && (
        <Pressable accessibilityRole="button" accessibilityLabel="Konuşmak için basılı tut" accessibilityState={{ selected: down }}
          onPressIn={() => { setDown(true); pttHold(true); }} onPressOut={() => { setDown(false); pttHold(false); }}
          style={{ width: '100%', height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 10, backgroundColor: down && !muted ? C.online : C.field, transform: [{ scale: down ? 0.98 : 1 }] }}>
          <Icon name={down && !muted ? 'mic' : 'micOff'} size={24} color={down && !muted ? '#062b16' : C.ink} />
          <T style={{ fontFamily: F.black, fontSize: 16, color: down && !muted ? '#062b16' : C.ink }}>{down && !muted ? 'Konuşuyorsun…' : 'Konuşmak için basılı tut'}</T>
        </Pressable>
      )}
    </View>
  );
}

function Ctl({ label, icon, on, danger, onPress, short }: { label: string; icon: string; on?: boolean; danger?: boolean; onPress: () => void; short?: string }) {
  const bg = danger ? C.danger : on ? C.ink : C.field, fg = danger ? '#fff' : on ? C.onAccent : C.ink;
  return (
    <View style={{ alignItems: 'center', gap: 6 }}>
      <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: !!on }} onPress={onPress}
        style={({ pressed }) => ({ width: 52, height: 52, borderRadius: 26, backgroundColor: bg, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.8 : 1 })}>
        <Icon name={icon} size={22} color={fg} />
      </Pressable>
      <T numberOfLines={1} style={{ fontSize: 11, color: C.muted, fontFamily: F.bold }}>{short || label}</T>
    </View>
  );
}

// Ses çıkışı: Discord'daki gibi hoparlör düğmesine basınca Bluetooth / kulaklık / hoparlör / telefon seçilir
const CIKIS: Record<string, [string, string]> = { hoparlor: ['Hoparlör', 'speaker'], ahize: ['Ahize', 'phone'], bt: ['Bluetooth', 'headphones'], kablolu: ['Kulaklık', 'headphones'], araba: ['Araba', 'speaker'] };
function CikisSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [list, setList] = useState<Rota[] | null>(null);
  useEffect(() => { if (!open) return; let ok = true; sesCikislari().then(l => ok && setList(l)); return () => { ok = false; }; }, [open]);
  const sec = (r: Rota) => { cikisSec(r.id); onClose(); };
  return (
    <Sheet open={open} onClose={onClose} title="Ses çıkışı">
      <View style={{ borderRadius: 16, backgroundColor: C.card, overflow: 'hidden' }}>
        {(list || []).map((r, i, a) => (
          <Pressable key={r.id} accessibilityRole="radio" accessibilityState={{ selected: r.secili }} onPress={() => sec(r)}
            style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 58, paddingHorizontal: 16, backgroundColor: pressed ? C.hover : 'transparent', borderBottomWidth: i === a.length - 1 ? 0 : 1, borderBottomColor: C.line })}>
            <Icon name={CIKIS[r.tur]?.[1] || 'speaker'} size={22} color={r.secili ? C.accent : C.ink} />
            <View style={{ flex: 1 }}>
              <T style={{ fontFamily: F.heavy, fontSize: 15.5, color: r.secili ? C.accent : C.ink }}>{r.ad}</T>
              {r.tur === 'ahize' && <T style={{ fontSize: 12.5, color: C.muted }}>Telefonla konuşur gibi, kulağına tut</T>}
            </View>
            {r.secili && <Icon name="check" size={20} color={C.accent} />}
          </Pressable>
        ))}
      </View>
      {list && !list.some(r => r.tur === 'bt' || r.tur === 'kablolu') && <T style={{ fontSize: 12.5, color: C.faint }}>Bluetooth ya da kablolu kulaklık bağlayınca burada çıkar; bağlanınca ses kendiliğinden ona geçer.</T>}
    </Sheet>
  );
}

export default function Ses() {
  const insets = useSafeAreaInsets();
  const me = useKanka(s => s.me)!;
  const ch = useKanka(s => s.myVoice);
  const voice = useKanka(s => s.voice);
  const vPeers = useKanka(s => s.vPeers);
  const flags = useKanka(s => (ch ? s.vflags[ch] : undefined));
  const speaking = useKanka(s => s.speaking);
  const ptt = useKanka(s => s.ptt), muted = useKanka(s => s.muted), deaf = useKanka(s => s.deaf), speaker = useKanka(s => s.speaker), cikis = useKanka(s => s.sesCikis);
  const outgoing = useKanka(s => s.outgoing);
  const connecting = useKanka(s => s.vConnecting);
  const myCam = useKanka(s => s.myCam), myScreen = useKanka(s => s.myScreen), camFront = useKanka(s => s.camFront);
  const vMedia = useKanka(s => s.vMedia), vWatch = useKanka(s => s.vWatch);
  useKanka(s => s.vVer); // görüntü akışı gelince/gidince yeniden çiz
  const vToast = useKanka(s => s.vToast);
  const users = useKanka(s => s.users);
  const [full, setFull] = useState<string | null>(null);
  const [sheet, setSheet] = useState<'ping' | 'sb' | 'ins' | 'cikis' | null>(null), [modOf, setModOf] = useState<string | null>(null);
  useEffect(() => { if (!vToast) return; const t = setTimeout(() => setVoice({ vToast: null }), 5000); return () => clearTimeout(t); }, [vToast]);
  const run = async (f: () => Promise<{ error?: string }>) => { const r = await f(); if (r.error) Alert.alert('Olmadı', r.error); };
  // Discord gibi: aşağı kaydırınca ses ekranı küçülür (sesten çıkmaz, alttaki çubukta kalır)
  const [ty] = useState(() => new Animated.Value(0));
  const [kucult] = useState(() => PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) => g.dy > 24 && g.dy > Math.abs(g.dx) * 1.6,
    onPanResponderMove: (_, g) => ty.setValue(Math.max(0, g.dy)),
    onPanResponderRelease: (_, g) => {
      if (g.dy > 140 || (g.dy > 60 && g.vy > 0.8)) Animated.timing(ty, { toValue: 900, duration: 180, useNativeDriver: true }).start(() => { router.back(); setTimeout(() => ty.setValue(0), 400); });
      else Animated.spring(ty, { toValue: 0, useNativeDriver: true, bounciness: 4 }).start();
    },
    onPanResponderTerminate: () => Animated.spring(ty, { toValue: 0, useNativeDriver: true }).start(),
  }));

  const people = useMemo(() => {
    const list = ch && !ch.startsWith('call:') && voice[ch] ? voice[ch] : [me, ...vPeers];
    return [...new Set([me, ...list])];
  }, [ch, voice, vPeers, me]);

  if (!ch) return (
    <View style={{ flex: 1, backgroundColor: C.bgDeep, alignItems: 'center', justifyContent: 'center', gap: 14, padding: 24 }}>
      <T style={{ fontFamily: F.black, fontSize: 18 }}>{connecting ? 'Bağlanılıyor…' : 'Sesli odada değilsin'}</T>
      {!connecting && <Pressable accessibilityRole="button" onPress={() => router.back()} style={{ paddingHorizontal: 20, height: 44, borderRadius: 14, backgroundColor: C.field, justifyContent: 'center' }}><T style={{ fontFamily: F.heavy }}>Geri dön</T></Pressable>}
    </View>
  );
  const isCall = ch.startsWith('call:');
  const modOk = !isCall && canModVoice(ch);
  const kendiSustur = !isCall && !!ch && (() => { const fc = findChannel(ch); return !!fc && can(fc.server, 'voiceMute'); })(); // yetkisi varsa kendini de susturabilir
  const tiles: TileInfo[] = people.map(n => {
    if (n === me) { const v = myCam ? getLocalVideo() : null; return { name: n, me: true, sid: null, video: v, mirror: camFront, live: false, watching: false, sharing: myScreen }; }
    const sid = sidOf(n), m = sid ? vMedia[sid] : undefined, rv = sid ? getRemoteVideo(sid) : null;
    const watching = !!sid && vWatch === sid;
    const show = !!rv && !!m && (m.cam || (m.screen && watching));
    return { name: n, me: false, sid, video: show ? rv : null, mirror: false, live: !!m?.screen, watching, sharing: false };
  });
  const fullTile = full ? tiles.find(t => t.name === full && t.video) : null;
  const status = outgoing && !vPeers.length ? 'Çalıyor…' : 'Bağlı';

  return (
    <Animated.View {...kucult.panHandlers} style={{ flex: 1, backgroundColor: C.bgDeep, paddingTop: insets.top, transform: [{ translateY: ty }] }}>
      <View accessible accessibilityLabel="Küçültmek için aşağı kaydır" style={{ alignItems: 'center', paddingTop: 6 }}><View style={{ width: 40, height: 4, borderRadius: 2, backgroundColor: C.lineStrong }} /></View>
      <View style={{ height: 58, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 8 }}>
        <IconButton label="Küçült" onPress={() => router.back()}><Icon name="down" stroke={2.4} /></IconButton>
        <View style={{ flex: 1, minWidth: 0 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Icon name={isCall ? 'phone' : 'speaker'} size={16} color={C.online} />
            <T accessibilityRole="header" numberOfLines={1} style={{ fontFamily: F.black, fontSize: 17, flexShrink: 1 }}>{voiceTitle(ch)}</T>
          </View>
          <T style={{ fontSize: 12, color: C.online, fontFamily: F.bold }}>{status} · {people.length} kişi</T>
        </View>
        <IconButton label="Bağlantı ve ping" onPress={() => setSheet('ping')}><Icon name="zap" size={20} color={C.online} /></IconButton>
        <IconButton label="Ses paneli" onPress={() => setSheet('sb')}><T style={{ fontSize: 20 }}>🔊</T></IconButton>
        <IconButton label="Enstrüman" onPress={() => setSheet('ins')}><T style={{ fontSize: 20 }}>🎹</T></IconButton>
        {!isCall && <IconButton label="Arena oyunları" onPress={() => router.push({ pathname: '/arena' as any, params: { ch } })}><Icon name="game" size={22} color={C.muted} /></IconButton>}
        {!isCall && <IconButton label="Oda sohbeti" onPress={() => router.push({ pathname: '/kanal/[id]', params: { id: ch } })}><Icon name="chat" size={21} color={C.muted} /></IconButton>}
      </View>
      <ScrollView alwaysBounceVertical={false} contentContainerStyle={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, padding: 12 }}>
        {tiles.map(t => {
          const f = flags?.[t.name];
          return <Tile key={t.name} t={t} onOpen={() => setFull(t.name)} onLong={modOk && (!t.me || kendiSustur) ? () => setModOf(t.name) : undefined} speaking={!!speaking[t.name]} muted={t.me ? muted || deaf : f?.m} deaf={t.me ? deaf : f?.d} srv={!!(f?.sm || f?.sd)} />;
        })}
      </ScrollView>
      {!isCall && <StageBar ch={ch} />}
      {!!vToast && (
        <Pressable onPress={() => setVoice({ vToast: null })} accessibilityLiveRegion="polite" style={{ marginHorizontal: 14, marginBottom: 10, padding: 12, borderRadius: 14, backgroundColor: C.card, borderWidth: 1, borderColor: C.lineStrong }}>
          <T style={{ fontSize: 13.5, fontFamily: F.bold }}>{vToast}</T>
        </Pressable>
      )}
      <PttBar />
      <View style={{ paddingTop: 16, paddingBottom: insets.bottom + 22, paddingHorizontal: 12, backgroundColor: C.panel, borderTopLeftRadius: ptt ? 0 : 24, borderTopRightRadius: ptt ? 0 : 24, flexDirection: 'row', justifyContent: 'space-between' }}>
        <Ctl label={`Ses çıkışı: ${CIKIS[cikis]?.[0] || 'Hoparlör'}, değiştirmek için dokun`} short={CIKIS[cikis]?.[0] || (speaker ? 'Hoparlör' : 'Ahize')} icon={CIKIS[cikis]?.[1] || 'speaker'} on={cikis !== 'ahize'} onPress={() => { cikisYenile(); setSheet('cikis'); }} />
        <Ctl label={muted || deaf ? 'Mikrofon kapalı' : 'Mikrofon'} short="Mikrofon" icon={muted || deaf ? 'micOff' : 'mic'} on={!(muted || deaf)} onPress={toggleMute} />
        <Ctl label={myCam ? 'Kamerayı kapat' : 'Kamerayı aç'} short="Kamera" icon={myCam ? 'video' : 'videoOff'} on={myCam} onPress={() => run(toggleCam)} />
        {(Platform.OS !== 'ios' || yayinVar()) && <Ctl label={myScreen ? 'Ekran paylaşımını durdur' : 'Ekranı paylaş'} short="Ekran" icon="screen" on={myScreen} onPress={() => run(toggleScreen)} />}
        <Ctl label={deaf ? 'Ses kapalı' : 'Ses'} icon={deaf ? 'headphonesOff' : 'headphones'} on={!deaf} onPress={toggleDeaf} />
        <Ctl label="Ayrıl" icon="hangup" danger onPress={() => { leaveVoice(); router.back(); }} />
      </View>
      <PingSheet open={sheet === 'ping'} onClose={() => setSheet(null)} />
      <CikisSheet open={sheet === 'cikis'} onClose={() => setSheet(null)} />
      <SoundboardSheet ch={ch} open={sheet === 'sb'} onClose={() => setSheet(null)} />
      <InstrumentSheet open={sheet === 'ins'} onClose={() => setSheet(null)} />
      <VoiceModSheet ch={ch} name={modOf} onClose={() => setModOf(null)} />
      <Modal visible={!!fullTile} animationType="fade" supportedOrientations={['portrait', 'landscape']} statusBarTranslucent onRequestClose={() => setFull(null)}>
        {fullTile && <BuyukGoruntu t={fullTile} title={fullTile.me ? 'Sen' : users[fullTile.name]?.displayName || fullTile.name} onClose={() => setFull(null)}
          onStop={fullTile.live && fullTile.sid ? () => { watchStream(fullTile.sid!, false); setFull(null); } : undefined} />}
      </Modal>
    </Animated.View>
  );
}
