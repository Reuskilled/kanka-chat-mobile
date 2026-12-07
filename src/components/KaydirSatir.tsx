// Kaydırarak işlem: satırı sağa ya da sola çekince arkasındaki eylem görünür; eşiği geçince titrer, bırakınca yapılır.
// Dikey kaydırmayı (listeyi) bozmaz: yatay hareket belirgin olunca devreye girer.
import { ReactNode, useEffect, useRef, useState } from 'react';
import { Animated, PanResponder, View, useWindowDimensions } from 'react-native';
import * as Haptics from 'expo-haptics';
import { C, F } from '@/lib/theme';
import { Icon } from './Icon';
import { T } from './ui';

export type KaydirEylem = { t: string; ic: string; c: string; on: () => void };
const ESIK = 88;

export function KaydirSatir({ children, sag, sol, radius = 16, bg = C.card }: { children: ReactNode; sag?: KaydirEylem | null; sol?: KaydirEylem | null; radius?: number; bg?: string }) {
  const { width: W } = useWindowDimensions();
  const [x] = useState(() => new Animated.Value(0));
  const r = useRef({ sag, sol, gecti: false, W });
  useEffect(() => { r.current.sag = sag; r.current.sol = sol; r.current.W = W; });
  // eslint-disable-next-line react-hooks/refs
  const [pan] = useState(() => PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 14 && Math.abs(g.dx) > Math.abs(g.dy) * 1.6 && (g.dx > 0 ? !!r.current.sag : !!r.current.sol),
    onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: () => { r.current.gecti = false; },
    onPanResponderMove: (_, g) => {
      const d = g.dx > 0 ? (r.current.sag ? g.dx : 0) : (r.current.sol ? g.dx : 0);
      x.setValue(Math.abs(d) > ESIK ? Math.sign(d) * (ESIK + (Math.abs(d) - ESIK) * 0.45) : d);
      const gecti = Math.abs(d) > ESIK;
      if (gecti !== r.current.gecti) { r.current.gecti = gecti; Haptics.selectionAsync().catch(() => {}); }
    },
    onPanResponderRelease: (_, g) => {
      const e = g.dx > 0 ? r.current.sag : r.current.sol;
      if (e && (Math.abs(g.dx) > ESIK || (Math.abs(g.dx) > 40 && Math.abs(g.vx) > 0.8))) {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
        Animated.timing(x, { toValue: Math.sign(g.dx) * r.current.W, duration: 160, useNativeDriver: true }).start(() => {
          e.on();
          // Satır listeden düşmezse (ör. hata) geri gelsin
          setTimeout(() => Animated.spring(x, { toValue: 0, useNativeDriver: true, bounciness: 0 }).start(), 250);
        });
      } else Animated.spring(x, { toValue: 0, useNativeDriver: true, bounciness: 6 }).start();
    },
    onPanResponderTerminate: () => Animated.spring(x, { toValue: 0, useNativeDriver: true }).start(),
  }));
  const sagOp = x.interpolate({ inputRange: [0, 24, ESIK], outputRange: [0, 0.6, 1], extrapolate: 'clamp' });
  const solOp = x.interpolate({ inputRange: [-ESIK, -24, 0], outputRange: [1, 0.6, 0], extrapolate: 'clamp' });
  const ikon = (e: KaydirEylem, yon: 'sag' | 'sol') => (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, ...(yon === 'sag' ? { paddingLeft: 20 } : { paddingRight: 20, marginLeft: 'auto' }) }}>
      <Icon name={e.ic} size={20} color="#fff" />
      <T style={{ color: '#fff', fontFamily: F.black, fontSize: 14 }}>{e.t}</T>
    </View>
  );
  if (!sag && !sol) return <>{children}</>;
  return (
    <View style={{ borderRadius: radius, overflow: 'hidden' }}>
      {!!sag && <Animated.View pointerEvents="none" style={{ position: 'absolute', inset: 0, backgroundColor: sag.c, justifyContent: 'center', opacity: sagOp }}>{ikon(sag, 'sag')}</Animated.View>}
      {!!sol && <Animated.View pointerEvents="none" style={{ position: 'absolute', inset: 0, backgroundColor: sol.c, justifyContent: 'center', opacity: solOp }}>{ikon(sol, 'sol')}</Animated.View>}
      <Animated.View {...pan.panHandlers} style={{ transform: [{ translateX: x }], backgroundColor: bg }}>{children}</Animated.View>
    </View>
  );
}

// Kaydırma ipucu: listenin üstünde bir kez gösterilecek kısa not
export const KaydirIpucu = ({ text }: { text: string }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 4 }}>
    <Icon name="arrowRight" size={14} color={C.faint} />
    <T style={{ fontSize: 12.5, color: C.faint, flex: 1 }}>{text}</T>
  </View>
);
