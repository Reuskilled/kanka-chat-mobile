// Mesajdaki resimler: kendi oranında (kırpmadan) gösterim ve uygulama içi tam ekran görüntüleyici
import { createContext, useContext, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Alert, Animated, Dimensions, Modal, PanResponder, Pressable, ScrollView, View, type LayoutChangeEvent, type ScrollViewInstance } from 'react-native';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C } from '@/lib/theme';
import { Icon } from './Icon';
import { T } from './ui';
import { showToast } from '@/lib/kanka';
import { galeriyeKaydet } from '@/lib/kaydet';

// Yüklenen resimlerin oranı: tekrar çizimde yer zıplamasın
const ratios = new Map<string, number>();
const MAX_W = 260, MAX_H = 340, MIN_SIDE = 90;
// Mesaj isteği sohbetinde resimler bulanık gelir; dokununca açılır
export const Bulanik = createContext(false);
// Mesajın içindeki resme uzun basınca da mesaj menüsü açılsın (Discord gibi: kaydet, paylaş, yanıtla…)
export const UzunBas = createContext<(() => void) | null>(null);

export function MsgImage({ uri, label, onPress, ratio }: { uri: string; label?: string; onPress: () => void; ratio?: number }) {
  const [r, setR] = useState(() => ratios.get(uri) || ratio || 0); // GIF'in boyutu mesajda geliyor: yüklenince yükseklik zıplamasın
  const bulanik = useContext(Bulanik), [ac, setAc] = useState(false), gizli = bulanik && !ac, uzun = useContext(UzunBas);
  let w = MAX_W, h = 180;
  if (r) { h = w / r; if (h > MAX_H) { h = MAX_H; w = h * r; } w = Math.max(MIN_SIDE, w); h = Math.max(MIN_SIDE, h); }
  return (
    <Pressable accessibilityRole="imagebutton" accessibilityLabel={gizli ? 'Bulanık görsel, göstermek için dokun' : label ? `${label}, görseli aç` : 'Görseli aç'} onPress={gizli ? () => setAc(true) : onPress} onLongPress={uzun || undefined} delayLongPress={300} style={{ marginTop: 6, alignSelf: 'flex-start' }}>
      <Image source={{ uri }} style={{ width: w, height: h, borderRadius: 14, backgroundColor: C.card }} contentFit={r ? 'cover' : 'contain'} transition={150} blurRadius={gizli ? 40 : 0}
        onLoad={e => { const { width, height } = e.source; if (width && height) { const x = width / height; ratios.set(uri, x); if (Math.abs(x - r) > 0.01) setR(x); } }} />
      {gizli && <View pointerEvents="none" style={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center' }}><View style={{ paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12, backgroundColor: 'rgba(0,0,0,0.55)' }}><T style={{ fontSize: 12.5, color: '#fff' }}>Göstermek için dokun</T></View></View>}
    </Pressable>
  );
}

// ---- Tam ekran görüntüleyici (tek kopya, _layout'ta) ----
type St = { list: string[]; i: number; korunan?: boolean } | null;
let st: St = null; const subs = new Set<() => void>();
// korunan: bot kartı görselleri, kaydetme düğmesi çıkmaz
export function openImages(list: string[], i = 0, korunan = false) { const l = list.filter(Boolean); if (!l.length) return; st = { list: l, i: Math.min(Math.max(i, 0), l.length - 1), korunan }; subs.forEach(f => f()); }
const close = () => { st = null; subs.forEach(f => f()); };
const setIdx = (i: number) => { if (st && st.i !== i) { st = { ...st, i }; subs.forEach(f => f()); } };
const useSt = () => useSyncExternalStore(f => { subs.add(f); return () => { subs.delete(f); }; }, () => st);

export function ImageViewer() {
  const s = useSt(), ins = useSafeAreaInsets();
  const [W, setW] = useState(Dimensions.get('window').width), ref = useRef<ScrollViewInstance | null>(null), list = s?.list;
  const idx = s?.i || 0;
  // Aşağı (ya da yukarı) kaydırınca kapanır: resim parmağı izler, arka plan solar
  const [y] = useState(() => new Animated.Value(0));
  useEffect(() => { if (list) y.setValue(0); }, [list, y]);
  const [pan] = useState(() => PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dy) > 12 && Math.abs(g.dy) > Math.abs(g.dx) * 1.5,
    onPanResponderTerminationRequest: () => false,
    onPanResponderMove: (_, g) => y.setValue(g.dy),
    onPanResponderRelease: (_, g) => {
      if (Math.abs(g.dy) > 120 || Math.abs(g.vy) > 0.9) Animated.timing(y, { toValue: Math.sign(g.dy || 1) * Dimensions.get('window').height, duration: 170, useNativeDriver: true }).start(close);
      else Animated.spring(y, { toValue: 0, useNativeDriver: true, bounciness: 4 }).start();
    },
    onPanResponderTerminate: () => Animated.spring(y, { toValue: 0, useNativeDriver: true }).start(),
  }));
  const bgOp = y.interpolate({ inputRange: [-400, 0, 400], outputRange: [0.15, 1, 0.15], extrapolate: 'clamp' });
  // açılınca ya da ekran dönünce doğru resme kaydır
  useEffect(() => { if (list) setTimeout(() => ref.current?.scrollTo({ x: (st?.i || 0) * W, animated: false }), 0); }, [list, W]);
  if (!s) return null;
  const cur = s.list[idx] || s.list[0], http = /^https?:/.test(cur);
  return (
    <Modal visible animationType="fade" transparent statusBarTranslucent onRequestClose={close} supportedOrientations={['portrait', 'landscape']}>
      <View style={{ flex: 1 }} onLayout={(e: LayoutChangeEvent) => setW(e.nativeEvent.layout.width)} {...pan.panHandlers}>
        <Animated.View pointerEvents="none" style={{ position: 'absolute', inset: 0, backgroundColor: '#000000f2', opacity: bgOp }} />
        <Animated.View style={{ flex: 1, transform: [{ translateY: y }] }}>
        <ScrollView ref={ref} horizontal pagingEnabled showsHorizontalScrollIndicator={false} onMomentumScrollEnd={e => setIdx(Math.round(e.nativeEvent.contentOffset.x / W))}>
          {s.list.map((u, i) => (
            // iOS'ta iki parmakla yakınlaştırma; Android'de resim ekrana sığar
            <ScrollView key={i} style={{ width: W }} contentContainerStyle={{ flexGrow: 1, alignItems: 'center', justifyContent: 'center' }} alwaysBounceVertical={false} maximumZoomScale={4} minimumZoomScale={1} centerContent bouncesZoom showsVerticalScrollIndicator={false}>
              <Pressable onPress={close} style={{ width: W, flex: 1 }} accessibilityLabel="Kapat">
                <Image source={{ uri: u }} style={{ width: W, flex: 1 }} contentFit="contain" accessibilityLabel={`Görsel ${i + 1}`} />
              </Pressable>
            </ScrollView>
          ))}
        </ScrollView>
        </Animated.View>
        <View style={{ position: 'absolute', top: ins.top + 10, left: 12, right: 12, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Pressable onPress={close} accessibilityRole="button" accessibilityLabel="Kapat" hitSlop={10} style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: '#ffffff22', alignItems: 'center', justifyContent: 'center' }}><Icon name="close" size={20} color="#fff" /></Pressable>
          <View style={{ flex: 1, alignItems: 'center' }}>{s.list.length > 1 && <T style={{ color: '#fff', fontSize: 14 }}>{idx + 1} / {s.list.length}</T>}</View>
          {!s.korunan && http ? <Pressable onPress={() => { showToast('Kaydediliyor…'); galeriyeKaydet([{ url: cur, tur: 'foto' }]).then(() => showToast('Galerine kaydedildi'), (e: any) => { showToast(null); Alert.alert('Kaydedilemedi', e?.message || 'Tekrar dene.'); }); }} accessibilityRole="button" accessibilityLabel="Galeriye kaydet" hitSlop={10} style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: '#ffffff22', alignItems: 'center', justifyContent: 'center' }}><Icon name="download" size={19} color="#fff" /></Pressable> : <View style={{ width: 40 }} />}
        </View>
      </View>
    </Modal>
  );
}
