// Yılbaşı teması parçaları. Çizimler webden: scripts/yilbasi-uret.py → src/lib/yilbasi.gen.ts. Hepsi süs: dokunuşu almaz, ekran okuyucu okumaz.
import { useEffect, useMemo, useState } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Path, SvgXml } from 'react-native-svg';
import { C, F } from '@/lib/theme';
import { playYb } from '@/lib/sounds';
import { useYb, useYbAcik, ybAyarla, ybKarBitti } from '@/lib/yilbasi';
import { YB_ADAM, YB_ADAM_KOL, YB_ADAM_PANIK, YB_CAM_SAG, YB_CAM_SOL, YB_CELENK, YB_ISIK, YB_KAR_SAG, YB_KAR_SOL, YB_TYP_1, YB_TYP_LONG, YB_TYP_N } from '@/lib/yilbasi.gen';
import { T } from './ui';

const SUS = { pointerEvents: 'none', accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants' } as const;
export const YB_ALTIN = 'rgba(251,191,36,0.30)';
const nd = Platform.OS !== 'web';

// Kanka logosu: temada koyu yeşil zemin, altın kenar ve kokina çelengi
export function KankaLogo({ size, radius }: { size: number; radius: number }) {
  const yb = useYbAcik();
  const pay = Math.round(size * 0.12);
  return (
    <View style={{ width: size, height: size, borderRadius: radius, backgroundColor: yb ? '#0b1611' : C.accent, borderWidth: yb ? 1 : 0, borderColor: 'rgba(251,191,36,0.48)', alignItems: 'center', justifyContent: 'center' }}>
      {yb && <LinearGradient colors={['rgba(34,197,94,0.36)', 'rgba(11,22,17,0)']} start={{ x: 0.1, y: 0 }} end={{ x: 0.8, y: 1 }} style={[StyleSheet.absoluteFill, { borderRadius: radius }]} />}
      <T style={{ color: yb ? C.accent : C.onAccent, fontFamily: F.black, fontSize: size * 0.46 }}>K</T>
      {yb && <View {...SUS} style={{ position: 'absolute', left: -pay, top: -pay, width: size + pay * 2, height: size + pay * 2 }}><SvgXml xml={YB_CELENK} width="100%" height="100%" /></View>}
    </View>
  );
}

// Üst çubuğun zemini (yeşil geçiş, altın çizgi) ve altından sarkan çam + ışıklar
export function YbBaslik() {
  const yb = useYbAcik(), yagis = useYb(s => !!s.kar);
  const { width } = useWindowDimensions();
  const [op] = useState(() => new Animated.Value(1));
  useEffect(() => { // ışıklar sadece kar yağarken yanıp söner
    if (!yagis) return;
    const a = Animated.loop(Animated.sequence([0.55, 1].map(toValue => Animated.timing(op, { toValue, duration: 1300, easing: Easing.inOut(Easing.ease), useNativeDriver: nd }))));
    a.start(); return () => { a.stop(); op.setValue(1); };
  }, [yagis, op]);
  if (!yb) return null;
  return (
    <View {...SUS} style={StyleSheet.absoluteFill}>
      <LinearGradient colors={['rgba(16,42,30,0.62)', 'rgba(16,42,30,0)']} style={StyleSheet.absoluteFill} />
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: -1, height: 1, backgroundColor: YB_ALTIN }} />
      <Animated.View style={{ position: 'absolute', top: '100%', left: 84, right: 84, height: 20, overflow: 'hidden', flexDirection: 'row', opacity: op }}>
        {Array.from({ length: Math.max(1, Math.ceil((width - 168) / 160)) }, (_, i) => <SvgXml key={i} xml={YB_ISIK} width={160} height={20} style={{ flexShrink: 0 }} />)}
      </Animated.View>
      <View style={{ position: 'absolute', top: '100%', left: 0 }}><SvgXml xml={YB_CAM_SOL} width={118} height={32} /></View>
      <View style={{ position: 'absolute', top: '100%', right: 0 }}><SvgXml xml={YB_CAM_SAG} width={118} height={32} /></View>
    </View>
  );
}

// Bir kutunun üst köşelerine biriken kar (yazma kutusu, alt menü)
export function YbKarTutam({ w = 94, pay = 0 }: { w?: number; pay?: number }) {
  const yb = useYbAcik(), h = w * 22 / 126;
  if (!yb) return null;
  return (
    <View {...SUS} style={{ position: 'absolute', left: pay, right: pay, top: -h * 0.76, height: h, flexDirection: 'row', justifyContent: 'space-between', zIndex: 2 }}>
      <SvgXml xml={YB_KAR_SOL} width={w} height={h} /><SvgXml xml={YB_KAR_SAG} width={w} height={h} />
    </View>
  );
}

const sayi = (s: string) => Math.abs([...s].reduce((a, c) => a + c.charCodeAt(0), 0));
// "Yazıyor" satırı: komik metinler ve karın arkasından çıkan kardan adam. 5 sn'den uzun yazan tek kişide panikler.
export function YbYaziyor({ names }: { names: string[] }) {
  const az = useYb(s => s.az);
  const [tohum] = useState(() => Math.floor(Math.random() * 97));
  const [panik, setPanik] = useState(false);
  const [y] = useState(() => new Animated.Value(az ? 0 : 1)), [kol] = useState(() => new Animated.Value(0));
  useEffect(() => { const t = setTimeout(() => setPanik(true), 5000); return () => clearTimeout(t); }, []);
  useEffect(() => {
    if (az) return;
    Animated.spring(y, { toValue: 0, useNativeDriver: nd, speed: 12, bounciness: 12 }).start();
    const a = Animated.loop(Animated.sequence([1, 0].map(toValue => Animated.timing(kol, { toValue, duration: 650, easing: Easing.inOut(Easing.ease), useNativeDriver: nd }))));
    a.start(); return () => a.stop();
  }, [az, y, kol]);
  const cok = names.length > 1, pn = panik && !cok;
  const liste = cok ? YB_TYP_N : pn ? YB_TYP_LONG : YB_TYP_1;
  const metin = liste[(sayi(cok ? '' : names[0]) + tohum) % liste.length];
  const renk = pn ? '#fde047' : metin.includes('dondu') ? '#7dd3fc' : C.ink2;
  return (
    <View style={{ minHeight: 40, marginLeft: 12, marginRight: 14, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <View {...SUS} style={{ width: 46, height: 40, overflow: 'hidden', alignSelf: 'flex-end' }}>
        <Animated.View style={{ width: 45, height: 40, transform: [{ translateY: y.interpolate({ inputRange: [0, 1], outputRange: [2, 40] }) }] }}>
          <Animated.View style={{ position: 'absolute', inset: 0, transformOrigin: '65% 71%', transform: [{ rotate: kol.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '-28deg'] }) }] }}><SvgXml xml={YB_ADAM_KOL} width={45} height={40} /></Animated.View>
          <SvgXml xml={pn ? YB_ADAM_PANIK : YB_ADAM} width={45} height={40} />
        </Animated.View>
        {pn && <T style={{ position: 'absolute', left: 0, top: 0, fontSize: 11, lineHeight: 13, fontFamily: F.black, color: '#fde047', transform: [{ rotate: '-12deg' }] }}>!?</T>}
      </View>
      <T accessibilityLiveRegion="polite" numberOfLines={2} style={{ flex: 1, fontSize: 12.5, color: C.muted }}>
        <T style={{ fontSize: 12.5, fontFamily: F.heavy, color: renk }}>{names.slice(0, 3).join(', ')}</T> {metin}
      </T>
    </View>
  );
}

const SUSLER: [number, number, string][] = [[7.4, 17.6, '#ff4d61'], [12, 16.4, '#ffd34d'], [16.4, 17.7, '#2ee6d6'], [10, 12.3, '#2ee6d6'], [14, 12.6, '#ff4d61'], [12.1, 9.2, '#d4ff00']];
const ACir = Animated.createAnimatedComponent(Circle);
export function YbAgac({ size = 24, yan }: { size?: number; yan?: Animated.Value }) {
  const on = useYbAcik();
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M10.6 19h2.8v3h-2.8z" fill={on ? '#8a5a3a' : 'none'} stroke={on ? '#6d452b' : C.muted} strokeWidth={1.7} strokeLinejoin="round" />
      <Path d="M12 4.2 16 9.4h-1.9l3.7 4.8h-2.1L20 19.4H4l4.3-5.2H6.2l3.7-4.8H8z" fill={on ? '#1fa463' : 'none'} stroke={on ? '#16804c' : C.muted} strokeWidth={1.7} strokeLinejoin="round" />
      <Path d="m12 .8.95 1.95 2.15.3-1.55 1.5.37 2.15L12 5.7l-1.92 1 .37-2.15-1.55-1.5 2.15-.3z" fill={on ? '#ffd34d' : 'none'} stroke={on ? '#ffb52e' : C.muted} strokeWidth={1.4} strokeLinejoin="round" />
      {SUSLER.map(([cx, cy, c], i) => <ACir key={i} cx={cx} cy={cy} r={1.25} fill={on ? c : C.muted} opacity={!on ? 0.45 : yan ? yan.interpolate({ inputRange: [i / 7, (i + 1) / 7], outputRange: [0, 1], extrapolate: 'clamp' }) : 1} />)}
    </Svg>
  );
}

// Temayı açıp kapatır: açılınca ışıklar melodiyle sırayla yanar, ağaç zıplar, kar başlar
export function ybDegis(on: boolean) {
  ybAyarla(on); playYb(on ? 'ac' : 'kap');
  if (nd) (on ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success) : Haptics.selectionAsync()).catch(() => {});
}
export function YbAgacDugme() {
  const mevsim = useYb(s => s.mevsim && s.hazir), on = useYbAcik(), az = useYb(s => s.az);
  const [yan] = useState(() => new Animated.Value(1)), [zip] = useState(() => new Animated.Value(1));
  if (!mevsim) return null;
  const bas = () => {
    ybDegis(!on);
    if (az) return;
    if (!on) { yan.setValue(0); Animated.timing(yan, { toValue: 1, duration: 1400, easing: Easing.linear, useNativeDriver: false }).start(); }
    zip.setValue(on ? 0.85 : 0.5); Animated.spring(zip, { toValue: 1, useNativeDriver: nd, speed: 14, bounciness: on ? 4 : 20 }).start();
  };
  return (
    <Pressable accessibilityRole="switch" accessibilityLabel="Yılbaşı teması" accessibilityState={{ checked: on }} onPress={bas}
      style={({ pressed }) => ({ width: 48, height: 48, borderRadius: 24, backgroundColor: on ? '#10241a' : pressed ? C.accentSoft : C.field, borderWidth: on ? 1 : 0, borderColor: YB_ALTIN, alignItems: 'center', justifyContent: 'center' })}>
      <Animated.View style={{ transform: [{ scale: zip }] }}><YbAgac size={27} yan={yan} /></Animated.View>
    </Pressable>
  );
}

// Kar yağışı: ekranın üstünde, dokunuşu engellemez, süresi dolunca tamamen kalkar
export function YbKarKatman() {
  const kar = useYb(s => s.kar), sn = useYb(s => s.karSn);
  return kar ? <Yagis key={kar} sn={sn} /> : null;
}
function Yagis({ sn }: { sn: number }) {
  const { width: W, height: H } = useWindowDimensions();
  const [op] = useState(() => new Animated.Value(0));
  // Rastgele yerler bir kez seçilir (ekran dönünce de aynı kalır: 0-1 arası oran)
  const [taneler] = useState(() => Array.from({ length: 38 }, () => ({ x: Math.random(), r: 1.2 + Math.random() * 2.4, v: 55 + Math.random() * 65, g: Math.random() * 4500, s: 8 + Math.random() * 14, t: new Animated.Value(0) })));
  useEffect(() => {
    const l = taneler.map(p => Animated.sequence([Animated.delay(p.g), Animated.loop(Animated.timing(p.t, { toValue: 1, duration: (H + 20) / p.v * 1000, easing: Easing.linear, useNativeDriver: nd }))]));
    l.forEach(a => a.start());
    Animated.timing(op, { toValue: 1, duration: 700, useNativeDriver: nd }).start();
    const s = setTimeout(() => Animated.timing(op, { toValue: 0, duration: 1200, useNativeDriver: nd }).start(), sn * 1000), b = setTimeout(ybKarBitti, sn * 1000 + 1300);
    return () => { l.forEach(a => a.stop()); clearTimeout(s); clearTimeout(b); };
  }, [H, op, sn, taneler]);
  const stiller = useMemo(() => taneler.map(p => ({ left: p.x * W, d: p.r * 2,
    ty: p.t.interpolate({ inputRange: [0, 1], outputRange: [-10, H + 10] }), tx: p.t.interpolate({ inputRange: [0, 0.25, 0.5, 0.75, 1], outputRange: [0, p.s, 0, -p.s, 0] }) })), [taneler, W, H]);
  return (
    <Animated.View {...SUS} style={[StyleSheet.absoluteFill, { opacity: op, overflow: 'hidden' }]}>
      {stiller.map((s, i) => <Animated.View key={i} style={{ position: 'absolute', top: 0, left: s.left, width: s.d, height: s.d, borderRadius: s.d, backgroundColor: 'rgba(255,255,255,0.8)', transform: [{ translateY: s.ty }, { translateX: s.tx }] }} />)}
    </Animated.View>
  );
}
