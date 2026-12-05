// Sunucu etiketi: ismin yanında küçük renkli rozet (ör. 🦝 KNK). Webdeki gibi: piksel simge (px:…) ya da emoji,
// stiller (cam / neon hat / çift renk) ve efektler (parıltı, nabız, dokununca zıplama).
import { memo, useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Rect } from 'react-native-svg';
import { useKanka, type TagDef } from '@/lib/kanka';
import { TAG_PX, TAG_DUO } from '@/lib/etiket.gen';
import { F } from '@/lib/theme';
import { T } from './ui';

// #rrggbb + saydamlık (0-1) → #rrggbbaa
const alfa = (c: string, a: number) => c + Math.round(a * 255).toString(16).padStart(2, '0');

export const PikselSimge = memo(function PikselSimge({ id, size }: { id: string; size: number }) {
  const sp = TAG_PX[id]; if (!sp) return null;
  return (
    <Svg width={size} height={size} viewBox="0 0 16 16" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {sp.r.map(([x, y, w, c], i) => <Rect key={i} x={x} y={y} width={w + 0.03} height={1.03} fill={c} />)}
    </Svg>
  );
});

let azHareket = false; // "hareketi azalt" açıksa efektler durur
AccessibilityInfo.isReduceMotionEnabled?.().then(v => { azHareket = !!v; }).catch(() => {});

export function TagView({ d, big, small, onPress }: { d: TagDef; big?: boolean; small?: boolean; onPress?: () => void }) {
  const c = d.c || '#c8ff00', c2 = TAG_DUO[c] || '#4aa8ff';
  const sz = big ? 14 : small ? 10 : 11.5, isz = big ? 18 : small ? 12 : 14;
  const px = d.i?.startsWith('px:') && TAG_PX[d.i.slice(3)] ? d.i.slice(3) : null;
  const emoji = !px && d.i && !d.i.startsWith('px:') ? d.i : !px ? '🦝' : null;
  const fx = !azHareket && d.fx && d.fx !== 'none' ? d.fx : null;
  // parıltı: etiketin üstünden geçen ışık; nabız: simge hafifçe büyüyüp küçülür; zıplama: dokununca simge zıplar
  const [shine] = useState(() => new Animated.Value(0)), [pulse] = useState(() => new Animated.Value(0)), [hop] = useState(() => new Animated.Value(0));
  const [w, setW] = useState(0);
  useEffect(() => {
    if (fx === 'shimmer') { const a = Animated.loop(Animated.sequence([Animated.timing(shine, { toValue: 1, duration: 1400, easing: Easing.inOut(Easing.quad), useNativeDriver: true }), Animated.delay(1400), Animated.timing(shine, { toValue: 0, duration: 0, useNativeDriver: true })])); a.start(); return () => a.stop(); }
    if (fx === 'pulse') { const a = Animated.loop(Animated.sequence([Animated.timing(pulse, { toValue: 1, duration: 1100, easing: Easing.inOut(Easing.sin), useNativeDriver: true }), Animated.timing(pulse, { toValue: 0, duration: 1100, easing: Easing.inOut(Easing.sin), useNativeDriver: true })])); a.start(); return () => a.stop(); }
  }, [fx, shine, pulse]);
  const zipla = () => { if (fx !== 'bounce') return; hop.setValue(0); Animated.sequence([Animated.timing(hop, { toValue: 1, duration: 160, easing: Easing.out(Easing.quad), useNativeDriver: true }), Animated.spring(hop, { toValue: 0, useNativeDriver: true, bounciness: 14 })]).start(); };
  const iconT = fx === 'pulse' ? [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.18] }) }] : fx === 'bounce' ? [{ translateY: hop.interpolate({ inputRange: [0, 1], outputRange: [0, -4] }) }] : [];
  const neon = d.st === 'neon', duo = d.st === 'duo';
  const body = (
    <View onLayout={e => setW(e.nativeEvent.layout.width)}
      style={{ flexDirection: 'row', alignItems: 'center', gap: big ? 6 : 3, paddingLeft: big ? 7 : small ? 3.5 : 4, paddingRight: big ? 10 : small ? 5 : 6, paddingVertical: big ? 4 : small ? 0.5 : 1.5, borderRadius: big ? 8 : 6, overflow: 'hidden',
        backgroundColor: neon ? '#0b0b0f' : duo ? 'transparent' : alfa(c, 0.15), borderWidth: neon || duo ? 1 : 0, borderColor: neon ? c : duo ? alfa(c, 0.7) : 'transparent',
        ...(neon && Platform.OS === 'ios' ? { shadowColor: c, shadowOpacity: 0.55, shadowRadius: 5, shadowOffset: { width: 0, height: 0 } } : null) }}>
      {duo && <LinearGradient colors={[alfa(c, 0.24), alfa(c2, 0.24)]} start={{ x: 0, y: 0.3 }} end={{ x: 1, y: 0.7 }} style={{ position: 'absolute', inset: 0 }} />}
      {neon && <View style={{ position: 'absolute', inset: 0, backgroundColor: alfa(c, 0.1) }} />}
      <Animated.View style={{ transform: iconT }}>{px ? <PikselSimge id={px} size={isz} /> : <T style={{ fontSize: sz + 0.5, lineHeight: sz + 4 }}>{emoji}</T>}</Animated.View>
      <T style={{ fontSize: sz, fontFamily: F.black, color: c, letterSpacing: 0.4 }}>{d.t}</T>
      {fx === 'shimmer' && w > 0 && (
        <Animated.View pointerEvents="none" style={{ position: 'absolute', top: 0, bottom: 0, width: w * 0.6, transform: [{ translateX: shine.interpolate({ inputRange: [0, 1], outputRange: [-w * 0.8, w * 1.2] }) }] }}>
          <LinearGradient colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.32)', 'rgba(255,255,255,0)']} start={{ x: 0, y: 0.4 }} end={{ x: 1, y: 0.6 }} style={{ flex: 1 }} />
        </Animated.View>
      )}
    </View>
  );
  return onPress || fx === 'bounce'
    ? <Pressable accessibilityRole="button" accessibilityLabel={`${d.ad} etiketi`} onPress={() => { zipla(); onPress?.(); }} hitSlop={4}>{body}</Pressable>
    : <View accessible accessibilityLabel={`${d.ad} etiketi`}>{body}</View>;
}

// Kullanıcının taktığı etiket (yoksa hiçbir şey)
export function UserTag({ name, big, small, onPress }: { name?: string | null; big?: boolean; small?: boolean; onPress?: (sid: string) => void }) {
  const sid = useKanka(s => (name ? s.users[name]?.tg : null) || null);
  const d = useKanka(s => (sid ? s.acct.tagDefs[sid] : undefined));
  if (!sid || !d) return null;
  return <TagView d={d} big={big} small={small} onPress={onPress ? () => onPress(sid) : undefined} />;
}
