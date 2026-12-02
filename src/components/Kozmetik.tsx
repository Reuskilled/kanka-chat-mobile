// Market görünümleri telefonda: avatar çerçevesi, isim afişi arka planı, stilli isim (Kurucu), profil efekti.
// Katalog webden üretilir: scripts/kozmetik-uret.py → src/lib/kozmetik.gen.ts
import { memo, useEffect, useMemo, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View, type TextStyle, type StyleProp } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Defs, LinearGradient as SvgGrad, Stop, Text as SvgText } from 'react-native-svg';
import { useFonts } from 'expo-font';
import { PlayfairDisplay_700Bold } from '@expo-google-fonts/playfair-display/700Bold';
import { Cinzel_800ExtraBold } from '@expo-google-fonts/cinzel/800ExtraBold';
import { Fredoka_700Bold } from '@expo-google-fonts/fredoka/700Bold';
import { Pacifico_400Regular } from '@expo-google-fonts/pacifico/400Regular';
import { Silkscreen_700Bold } from '@expo-google-fonts/silkscreen/700Bold';
import { ChakraPetch_700Bold } from '@expo-google-fonts/chakra-petch/700Bold';
import { JetBrainsMono_700Bold } from '@expo-google-fonts/jetbrains-mono/700Bold';
import { abs } from '@/lib/config';
import { C, F } from '@/lib/theme';
import { useKanka } from '@/lib/kanka';
import type { NameStyle } from '@/lib/types';
import { AFISLER, CERCEVELER, EFEKTLER, SAHIP_EFEKTLERI, type Afis, type Cerceve, type Efekt } from '@/lib/kozmetik.gen';

export { AFISLER, CERCEVELER, EFEKTLER, SAHIP_EFEKTLERI };
const byId = <T extends { id: string }>(a: T[]) => Object.fromEntries(a.map(x => [x.id, x])) as Record<string, T>;
const FR = byId(CERCEVELER), AF = byId(AFISLER), EF = byId([...EFEKTLER, ...SAHIP_EFEKTLERI]);
export const cerceveOf = (id?: string | null): Cerceve | null => (id && id !== 'none' ? FR[id] || null : null);
export const afisOf = (id?: string | null): Afis | null => (id && id !== 'none' ? AF[id] || null : null);
export const efektOf = (id?: string | null): Efekt | null => (id && id !== 'none' ? EF[id] || null : null);

// ---- Avatar çerçevesi: resimli çerçeveler avatarın %172'si kadar dışa taşar (webdeki gibi), halkalar ince gradyan çember
export const CerceveKatmani = memo(function CerceveKatmani({ id, size }: { id?: string | null; size: number }) {
  const f = cerceveOf(id);
  if (!f) return null;
  if (f.img) {
    const s = size * 1.72;
    return <Image source={{ uri: abs(f.img) || undefined }} pointerEvents="none" accessibilityIgnoresInvertColors
      style={{ position: 'absolute', width: s, height: s, left: -size * 0.36, top: -size * 0.36 }} contentFit="contain" />;
  }
  const ring = f.ring || ['#d4ff00'], w = Math.max(2, size * 0.075), d = size + w * 2 + 2, r = (d - w) / 2, gid = 'fr-' + f.id;
  return (
    <Svg width={d} height={d} pointerEvents="none" style={{ position: 'absolute', left: -(w + 1), top: -(w + 1) }}>
      <Defs><SvgGrad id={gid} x1="0" y1="0" x2="1" y2="1">{ring.map((c, i) => <Stop key={i} offset={ring.length === 1 ? 0 : i / (ring.length - 1)} stopColor={c} />)}</SvgGrad></Defs>
      <Circle cx={d / 2} cy={d / 2} r={r} stroke={`url(#${gid})`} strokeWidth={w} fill="none" />
    </Svg>
  );
});

// ---- İsim afişi: satırın arkasında, her zaman akış dışında (resimli afişler poster, diğerleri gradyan)
export const AfisArka = memo(function AfisArka({ id, radius = 10, dim = 0.35 }: { id?: string | null; radius?: number; dim?: number }) {
  const a = afisOf(id);
  if (!a) return null;
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: radius, overflow: 'hidden' }]}>
      {a.poster ? <Image source={{ uri: abs(a.poster) || undefined }} style={StyleSheet.absoluteFill} contentFit="cover" contentPosition="right" accessibilityIgnoresInvertColors />
        : a.renk && a.renk.length > 1 ? <LinearGradient colors={a.renk as [string, string, ...string[]]} start={{ x: 0, y: 0.4 }} end={{ x: 1, y: 0.6 }} style={StyleSheet.absoluteFill} />
          : <View style={[StyleSheet.absoluteFill, { backgroundColor: a.renk?.[0] || C.card }]} />}
      {/* yazı okunsun diye soldan karartma */}
      <LinearGradient colors={[`rgba(0,0,0,${dim + 0.25})`, `rgba(0,0,0,${dim})`, 'rgba(0,0,0,0)']} locations={[0, 0.45, 1]} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={StyleSheet.absoluteFill} />
    </View>
  );
});

// ---- Stilli isim (Kurucu): yazı tipi + düz renk / gradyan / ışıltı. Hareketli olanlar telefonda duruk gradyan olarak çizilir.
const FONTS: Record<string, string> = {
  serif: 'PlayfairDisplay_700Bold', cinzel: 'Cinzel_800ExtraBold', rounded: 'Fredoka_700Bold', script: 'Pacifico_400Regular',
  pixel: 'Silkscreen_700Bold', cyber: 'ChakraPetch_700Bold', mono: 'JetBrainsMono_700Bold',
};
const RAINBOW = ['#ff5d5d', '#ffb347', '#f6e05e', '#4cc38a', '#4aa8ff', '#b07cff'];
const hexOk = (c?: string) => (c && /^#[0-9a-f]{6}$/i.test(c) ? c : null);
function useNameFonts() {
  const [ok] = useFonts({ PlayfairDisplay_700Bold, Cinzel_800ExtraBold, Fredoka_700Bold, Pacifico_400Regular, Silkscreen_700Bold, ChakraPetch_700Bold, JetBrainsMono_700Bold });
  return ok;
}
export function stilRenkleri(ns?: NameStyle | null): string[] | null {
  if (!ns) return null;
  const c1 = hexOk(ns.c1) || C.accent, c2 = hexOk(ns.c2) || c1;
  if (ns.anim === 'rainbow') return RAINBOW;
  if (ns.mode === 'gradient') return [c1, c2];
  if (ns.anim === 'flow' || ns.anim === 'shimmer') return ns.mode === 'solid' ? [c1, c1] : ns.mode === 'none' ? [C.ink, C.accent] : [c1, c2];
  return ns.mode === 'solid' ? [c1] : null;
}
export function StilliIsim({ text, ns, style, numberOfLines = 1 }: { text: string; ns?: NameStyle | null; style?: StyleProp<TextStyle>; numberOfLines?: number }) {
  const fontsOk = useNameFonts();
  const [w, setW] = useState(0);
  const flat = StyleSheet.flatten(style) || {};
  if (!ns) return <Text numberOfLines={numberOfLines} style={style}>{text}</Text>;
  const fam = (ns.font && ns.font !== 'default' && fontsOk && FONTS[ns.font]) || (flat.fontFamily as string) || F.black;
  const cols = stilRenkleri(ns), glow = ns.anim === 'glow' ? hexOk(ns.c1) || C.accent : null;
  const base: TextStyle = { ...flat, fontFamily: fam, ...(ns.font === 'pixel' ? { fontSize: (flat.fontSize || 15) * 0.88 } : null), ...(glow ? { textShadowColor: glow, textShadowRadius: 8, textShadowOffset: { width: 0, height: 0 } } : null) };
  if (!cols || cols.length === 1) return <Text numberOfLines={numberOfLines} style={[base, cols ? { color: cols[0] } : null]}>{text}</Text>;
  // gradyan: görünmez metin yerleşimi belirler, üstüne aynı yazı SVG gradyanla çizilir
  const fs = base.fontSize || 15, h = Math.round(fs * 1.35), gid = 'ns' + Math.round(fs * 10);
  return (
    <View style={{ flexShrink: 1 }}>
      <Text numberOfLines={numberOfLines} style={[base, { color: 'transparent' }]} onLayout={e => setW(Math.ceil(e.nativeEvent.layout.width))} accessibilityLabel={text}>{text}</Text>
      {w > 0 && (
        <Svg width={w + 2} height={h} pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0 }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <Defs><SvgGrad id={gid} x1="0" y1="0" x2="1" y2="0">{cols.map((c, i) => <Stop key={i} offset={i / (cols.length - 1)} stopColor={c} />)}</SvgGrad></Defs>
          <SvgText x={0} y={fs * 1.02} fill={`url(#${gid})`} fontFamily={fam} fontSize={fs} fontWeight={fam === F.black ? '900' : undefined}>{text}</SvgText>
        </Svg>
      )}
    </View>
  );
}
// Kullanıcının adını kendi stiliyle (varsa) yazar
export function Isim({ name, style, numberOfLines = 1 }: { name: string; style?: StyleProp<TextStyle>; numberOfLines?: number }) {
  const u = useKanka(s => s.users[name]);
  return <StilliIsim text={u?.displayName || name} ns={u?.nameStyle} style={style} numberOfLines={numberOfLines} />;
}

// ---- Profil efekti: resimli (sahip) efektlerde poster; diğerlerinde efektin simgesi yavaşça süzülen parçacıklar
export function ProfilEfekti({ id, h = 200 }: { id?: string | null; h?: number }) {
  const e = efektOf(id);
  if (!e) return null;
  if (e.poster) return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Image source={{ uri: abs(e.poster) || undefined }} style={[StyleSheet.absoluteFill, { opacity: 0.9 }]} contentFit="cover" contentPosition="top" accessibilityIgnoresInvertColors />
      <LinearGradient colors={['rgba(0,0,0,0)', C.bg + 'cc', C.bg]} locations={[0, 0.7, 1]} style={StyleSheet.absoluteFill} />
    </View>
  );
  return <Parcaciklar ic={e.ic} renk={e.renk} bg={e.bg} h={h} yon={e.id === 'embers' || e.id === 'sparkles' ? -1 : 1} />;
}
function Parcaciklar({ ic, renk, bg, h, yon }: { ic: string; renk: string; bg: string; h: number; yon: 1 | -1 }) {
  const items = useMemo(() => Array.from({ length: 14 }, (_, i) => ({ x: (i * 37 + 11) % 100, d: 3800 + ((i * 677) % 3000), s: 10 + ((i * 7) % 12), o: 0.35 + ((i * 13) % 50) / 100, delay: (i * 431) % 3800 })), []);
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]}>
      <LinearGradient colors={[bg, bg + '00']} style={StyleSheet.absoluteFill} />
      {items.map((p, i) => <Parca key={i} {...p} ic={ic} renk={renk} h={h} yon={yon} />)}
    </View>
  );
}
function Parca({ x, d, s, o, delay, ic, renk, h, yon }: { x: number; d: number; s: number; o: number; delay: number; ic: string; renk: string; h: number; yon: 1 | -1 }) {
  const [v] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const loop = Animated.loop(Animated.timing(v, { toValue: 1, duration: d, easing: Easing.linear, useNativeDriver: true }));
    const t = setTimeout(() => loop.start(), delay);
    return () => { clearTimeout(t); loop.stop(); };
  }, [v, d, delay]);
  const ty = v.interpolate({ inputRange: [0, 1], outputRange: yon === 1 ? [-20, h] : [h, -20] });
  const op = v.interpolate({ inputRange: [0, 0.15, 0.8, 1], outputRange: [0, o, o, 0] });
  return <Animated.Text style={{ position: 'absolute', left: `${x}%`, top: 0, fontSize: s, color: renk, opacity: op, transform: [{ translateY: ty }] }}>{ic}</Animated.Text>;
}
