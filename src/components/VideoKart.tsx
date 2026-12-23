// Mesajdaki video: kapak karesi + oynat düğmesi; dokununca sohbetin içinde oynar, tam ekran yapılabilir.
// Oynatıcı ancak dokununca kurulur: listede onlarca video olsa da çözücü ve internet harcanmaz.
import { useContext, useEffect, useState } from 'react';
import { ActivityIndicator, PanResponder, Platform, Pressable, View } from 'react-native';
import { Image } from 'expo-image';
import { createVideoPlayer, useVideoPlayer, VideoView, type VideoPlayer, type VideoThumbnail } from 'expo-video';
import { useEvent } from 'expo';
import { useKanka } from '@/lib/kanka';
import { C, F } from '@/lib/theme';
import { ensureAudioMode } from '@/lib/audioMode';
import { encVideoUri, type EncFile } from '@/lib/encfile';
import { Icon } from './Icon';
import { Bulanik, UzunBas } from './ImageViewer';
import { T } from './ui';

const MAX_W = 270, MAX_H = 360, MIN_W = 180;
type Kapak = { g: VideoThumbnail | null; r: number };
const kapaklar = new Map<string, Kapak>(), KAPAK_MAX = 40;
let sira: Promise<unknown> = Promise.resolve(); // kapaklar tek tek çıkarılır

// Videonun kapak karesi (telefonda; tarayıcı önizlemesinde yok). Olmazsa düz kart kalır.
function kapakAl(uri: string, vazgecti: () => boolean): Promise<Kapak | null> {
  const is = sira.then(async () => {
    const var_ = kapaklar.get(uri); if (var_) return var_;
    if (vazgecti()) return null;
    let p: VideoPlayer | null = null, k: Kapak = { g: null, r: 0 };
    try {
      p = createVideoPlayer(null);
      p.audioMixingMode = 'mixWithOthers'; p.muted = true;
      await zaman(p.replaceAsync({ uri }), 12000);
      const [g] = await zaman(p.generateThumbnailsAsync([0.6], { maxWidth: 720, maxHeight: 720 }), 12000);
      if (g) k = { g, r: g.width && g.height ? g.width / g.height : 0 };
    } catch { /* kapaksız gösterilir */ } finally { try { p?.release(); } catch { /* kapanmış */ } }
    if (kapaklar.size >= KAPAK_MAX) kapaklar.delete(kapaklar.keys().next().value!);
    kapaklar.set(uri, k); return k;
  });
  sira = is.catch(() => {});
  return is.catch(() => null);
}
const zaman = <X,>(p: Promise<X>, ms: number) => { let z: ReturnType<typeof setTimeout>; return Promise.race([p, new Promise<never>((_, red) => { z = setTimeout(() => red(new Error('zaman')), ms); })]).finally(() => clearTimeout(z)); };

let calan: VideoPlayer | null = null; // aynı anda tek video
function Oynatici({ uri, w, h, onHata, onOran }: { uri: string; w: number; h: number; onHata: () => void; onOran: (r: number) => void }) {
  const seste = useKanka(s => !!s.myVoice);
  const player = useVideoPlayer({ uri }, p => {
    p.audioMixingMode = seste ? 'mixWithOthers' : 'auto'; // sesli odadayken konuşmayı kesmesin
  });
  useEffect(() => { player.play(); }, [player]); // görünüm yerleştikten sonra başlar
  // Video açıkken sesli odaya girilirse de konuşma kesilmesin
  // eslint-disable-next-line react-hooks/immutability
  useEffect(() => { player.audioMixingMode = seste ? 'mixWithOthers' : 'auto'; }, [player, seste]);
  const { status } = useEvent(player, 'statusChange', { status: player.status });
  const { isPlaying } = useEvent(player, 'playingChange', { isPlaying: player.playing });
  useEffect(() => { if (status === 'error') onHata(); }, [status]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!isPlaying) return;
    if (calan && calan !== player) { try { calan.pause(); } catch { /* kapanmış */ } }
    calan = player;
  }, [isPlaying, player]);
  useEffect(() => () => { if (calan === player) calan = null; }, [player]);
  useEffect(() => {
    const s = player.addListener('videoTrackChange', ({ videoTrack }) => { const b = videoTrack?.size; if (b?.width && b.height) onOran(b.width / b.height); });
    return () => s.remove();
  }, [player]); // eslint-disable-line react-hooks/exhaustive-deps
  // Zaman çubuğunu sola sararken mesajın "kaydır: yanıtla" hareketi araya girmesin; dikey kaydırma listeye kalır
  const [pan] = useState(() => PanResponder.create({ onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 6 && Math.abs(g.dx) > Math.abs(g.dy), onPanResponderTerminationRequest: () => false }));
  return (
    <View {...pan.panHandlers} style={{ width: w, height: h, backgroundColor: '#000' }}>
      <VideoView player={player} style={{ width: w, height: h }} contentFit="contain" nativeControls allowsPictureInPicture={false} surfaceType="textureView" fullscreenOptions={{ enable: true, orientation: 'default' }} />
      {status === 'loading' && <View pointerEvents="none" style={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator color={C.accent} /></View>}
    </View>
  );
}

export function VideoKart({ url, poster, enc, ad, boyut, yedek }: { url?: string; poster?: string | null; // poster: sunucunun hazır kapağı (Kanka Bot videoları)
  enc?: EncFile; ad: string; boyut?: string; yedek: React.ReactNode }) {
  const [kapak, setKapak] = useState<Kapak | null>(() => (url ? kapaklar.get(url) || null : null));
  const [ac, setAc] = useState<string | null>(null); // oynatılan adres
  const [mesgul, setMesgul] = useState(false), [hata, setHata] = useState(false), [oran, setOran] = useState(0);
  const uzun = useContext(UzunBas), bulanik = useContext(Bulanik);
  useEffect(() => {
    if (!url || poster || kapak || Platform.OS === 'web') return;
    let bitti = false;
    kapakAl(url, () => bitti).then(k => { if (!bitti && k) setKapak(k); });
    return () => { bitti = true; };
  }, [url]); // eslint-disable-line react-hooks/exhaustive-deps

  if (hata) return <>{yedek}</>; // telefon bu biçimi çözemiyorsa eski dosya kartı: dokununca dışarıda açılır
  const r = oran || kapak?.r || 16 / 9;
  let w = MAX_W, h = w / r;
  if (h > MAX_H) { h = MAX_H; w = Math.max(MIN_W, h * r); }
  const oynat = async () => {
    if (mesgul) return;
    let u: string | null = url || null;
    if (enc) { setMesgul(true); u = await encVideoUri(enc); setMesgul(false); }
    if (!u) return setHata(true);
    ensureAudioMode(); setAc(u);
  };
  return (
    <View style={{ marginTop: 6, width: w, borderRadius: 14, overflow: 'hidden', backgroundColor: C.card, borderWidth: 1, borderColor: C.lineStrong }}>
      {ac ? <Oynatici uri={ac} w={w - 2} h={h} onHata={() => setHata(true)} onOran={setOran} /> : (
        <Pressable accessibilityRole="button" accessibilityLabel={`Video: ${ad}, oynatmak için dokun`} onPress={oynat} onLongPress={uzun || undefined} delayLongPress={350}
          style={{ height: h, alignItems: 'center', justifyContent: 'center', backgroundColor: '#0b0b0f' }}>
          {(!!poster || !!kapak?.g) && <Image source={poster ? { uri: poster } : kapak!.g} style={{ position: 'absolute', inset: 0 }} contentFit="cover" blurRadius={bulanik ? 40 : 0} transition={150} />}
          <View style={{ width: 58, height: 58, borderRadius: 29, backgroundColor: C.accent, alignItems: 'center', justifyContent: 'center' }}>
            {mesgul ? <ActivityIndicator color={C.onAccent} /> : <Icon name="play" size={26} color={C.onAccent} />}
          </View>
        </Pressable>
      )}
      <Pressable onLongPress={uzun || undefined} delayLongPress={350} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 10, paddingVertical: 7 }}>
        {!!enc && <Icon name="lock" size={13} color={C.muted} />}
        <T numberOfLines={1} style={{ flex: 1, fontSize: 12.5, fontFamily: F.bold }}>{ad}</T>
        {!!boyut && <T style={{ fontSize: 11.5, color: C.muted }}>{boyut}</T>}
      </Pressable>
    </View>
  );
}
