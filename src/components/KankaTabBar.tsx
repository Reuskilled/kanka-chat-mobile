// Alt menü (Instagram gibi): seçili sekmenin arkasında kayan bir vurgu var. Parmağını menünün üstünde
// sağa sola sürükleyince vurgu parmağı izler, her sekmeden geçerken hafif titreşir; bırakınca o sekmeye geçer.
import { useEffect, useRef, useState } from 'react';
import { Animated, PanResponder, Platform, Pressable, View, type LayoutChangeEvent } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { BottomTabBarProps } from 'expo-router/build/layouts/Tabs';
import { C, F } from '@/lib/theme';
import { T } from './ui';
import { YB_ALTIN, YbKarTutam } from './Yilbasi';
import { useYbAcik } from '@/lib/yilbasi';

export const TAB_H = 64;
const tik = () => { if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {}); };

export function KankaTabBar({ state, descriptors, emitter, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const n = state.routes.length, yb = useYbAcik();
  const [w, setW] = useState(0);
  const [x] = useState(() => new Animated.Value(0)), [sc] = useState(() => new Animated.Value(1));
  const [hover, setHover] = useState<number | null>(null); // sürüklerken vurgunun altındaki sekme
  const r = useRef({ left: 8, w: 0, n, index: state.index, last: -1, startX: 0, moved: false, emitter, go: navigateToTab, routes: state.routes });
  useEffect(() => { Object.assign(r.current, { w, n, index: state.index, emitter, go: navigateToTab, routes: state.routes }); });
  const tw = w / n;
  useEffect(() => { if (w) Animated.spring(x, { toValue: state.index * (w / n), useNativeDriver: true, speed: 18, bounciness: 6 }).start(); }, [state.index, w, n, x]);

  const git = (i: number) => {
    const c = r.current, route = c.routes[i];
    if (!route) return;
    const ev = c.emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
    if (c.index !== i && !ev.defaultPrevented) c.go(route.key);
  };
  // eslint-disable-next-line react-hooks/refs
  const [pan] = useState(() => {
    const at = (px: number) => { const c = r.current; return Math.max(0, Math.min(c.n - 1, Math.floor(px / (c.w / c.n)))); };
    const follow = (px: number) => {
      const c = r.current, t = c.w / c.n;
      x.setValue(Math.max(0, Math.min(c.w - t, px - t / 2)));
      const i = at(px); if (i !== c.last) { c.last = i; setHover(i); tik(); }
    };
    return PanResponder.create({
      // dokunuşu simgeler alır (tıklama); parmak yana kayınca menü devralır (sürükleme)
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 8 && Math.abs(g.dx) > Math.abs(g.dy),
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (_, g) => { const c = r.current; c.startX = g.x0 - c.left; c.moved = false; c.last = at(c.startX); },
      onPanResponderMove: (e, g) => {
        const c = r.current;
        if (!c.moved && Math.abs(g.dx) < 8) return;
        if (!c.moved) { c.moved = true; Animated.spring(sc, { toValue: 1.12, useNativeDriver: true, speed: 30 }).start(); }
        follow(c.startX + g.dx);
      },
      onPanResponderRelease: (_, g) => {
        const c = r.current, i = at(c.startX + (c.moved ? g.dx : 0));
        Animated.spring(sc, { toValue: 1, useNativeDriver: true, speed: 24 }).start();
        setHover(null);
        if (i === c.index) Animated.spring(x, { toValue: i * (c.w / c.n), useNativeDriver: true, speed: 18, bounciness: 6 }).start();
        if (!c.moved) tik();
        git(i);
      },
      onPanResponderTerminate: () => { const c = r.current; setHover(null); Animated.spring(sc, { toValue: 1, useNativeDriver: true }).start(); Animated.spring(x, { toValue: c.index * (c.w / c.n), useNativeDriver: true }).start(); },
    });
  });

  return (
    <View style={{ backgroundColor: C.bgDeep, borderTopWidth: 1, borderTopColor: yb ? YB_ALTIN : C.line, paddingBottom: insets.bottom, paddingHorizontal: 8 }}>
      <YbKarTutam pay={2} />
      <View accessibilityRole="tablist" onLayout={(e: LayoutChangeEvent) => setW(e.nativeEvent.layout.width)} style={{ height: TAB_H, flexDirection: 'row' }} {...pan.panHandlers}>
        {w > 0 && (
          <Animated.View pointerEvents="none" style={{ position: 'absolute', top: 6, bottom: 6, left: 0, width: tw, paddingHorizontal: 4, transform: [{ translateX: x }, { scale: sc }] }}>
            <View style={{ flex: 1, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.09)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.10)' }} />
          </Animated.View>
        )}
        {state.routes.map((route, i) => {
          const o = descriptors[route.key].options, on = (hover ?? state.index) === i;
          const color = on ? C.accent : C.muted;
          const badge = o.tabBarBadge;
          return (
            <Pressable key={route.key} accessibilityRole="tab" accessibilityState={{ selected: state.index === i }} accessibilityLabel={`${o.title}${badge ? `, ${badge} yeni` : ''}`}
              onPress={() => git(i)} onLongPress={() => emitter.emit({ type: 'tabLongPress', target: route.key })}
              style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3 }}>
              <View>
                {o.tabBarIcon?.({ focused: state.index === i, color, size: 24 })}
                {badge != null && badge !== '' && (
                  <View style={{ position: 'absolute', top: -4, right: -10, minWidth: 18, height: 18, paddingHorizontal: 4, borderRadius: 9, backgroundColor: C.danger, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: C.bgDeep }}>
                    <T style={{ color: '#fff', fontFamily: F.black, fontSize: 10 }}>{String(badge)}</T>
                  </View>
                )}
              </View>
              <T numberOfLines={1} selectable={false} style={{ fontFamily: F.heavy, fontSize: 11, color, userSelect: 'none' }}>{o.title}</T>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
