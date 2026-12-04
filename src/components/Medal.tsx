// Rozet çizimi: webdeki animasyonlu SVG rozet setinin aynısı (scripts/rozet-uret.py). Nadir rozetler hafifçe parlar.
import { useEffect, useState } from 'react';
import { Animated, Easing, View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { ROZET_NADIR, ROZET_SIRA, ROZET_SVG } from '@/lib/rozet.gen';

const GLOW: Record<number, string> = { 2: 'rgba(139,92,246,0.55)', 3: 'rgba(255,205,110,0.55)' };

export function Medal({ k, size = 28, still }: { k: string; size?: number; still?: boolean }) {
  const xml = ROZET_SVG[k];
  const r = ROZET_NADIR[k] || 0;
  const [a] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (still || r < 2) return;
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(a, { toValue: 1, duration: 1400, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.timing(a, { toValue: 0, duration: 1400, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
    ]));
    loop.start(); return () => loop.stop();
  }, [a, r, still]);
  if (!xml) return null;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      {r >= 2 && !still && (
        <Animated.View pointerEvents="none" style={{ position: 'absolute', width: size * 0.9, height: size * 0.9, borderRadius: size, backgroundColor: GLOW[r],
          opacity: a.interpolate({ inputRange: [0, 1], outputRange: [0.15, 0.6] }), transform: [{ scale: a.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1.15] }) }] }} />
      )}
      <Animated.View style={{ transform: [{ scale: r >= 2 && !still ? a.interpolate({ inputRange: [0, 1], outputRange: [1, 1.06] }) : 1 }] }}>
        <SvgXml xml={xml} width={size} height={size} />
      </Animated.View>
    </View>
  );
}
// Kişinin rozetleri, en nadirden başlayarak
export const sortBadges = (list: string[]) => [...ROZET_SIRA.filter(k => list.includes(k)), ...list.filter(k => !ROZET_SIRA.includes(k))];
