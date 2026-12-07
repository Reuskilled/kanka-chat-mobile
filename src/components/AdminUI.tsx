// Yönetim ekranlarının ortak parçaları: başlık, bölüm, satır, seçim çipleri, alttan açılan pencere
import { ReactNode, useEffect, useRef, useState } from 'react';
import { Animated, KeyboardAvoidingView, Modal, PanResponder, Platform, Pressable, ScrollView, Switch, View, useWindowDimensions, type ScrollViewInstance } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, F } from '@/lib/theme';
import { T, IconButton } from './ui';
import { Icon } from './Icon';

export function Screen({ title, sub, children, right, scroll = true }: { title: string; sub?: string; children: ReactNode; right?: ReactNode; scroll?: boolean }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: C.bgDeep, paddingTop: insets.top }}>
      <View style={{ height: 60, flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 6, borderBottomWidth: 1, borderBottomColor: C.line }}>
        <IconButton label="Geri" onPress={() => router.back()}><Icon name="back" stroke={2.4} /></IconButton>
        <View style={{ flex: 1, minWidth: 0 }}>
          <T accessibilityRole="header" numberOfLines={1} style={{ fontFamily: F.black, fontSize: 18 }}>{title}</T>
          {!!sub && <T numberOfLines={1} style={{ fontSize: 12.5, color: C.muted }}>{sub}</T>}
        </View>
        {right}
      </View>
      {scroll ? <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 14, paddingBottom: insets.bottom + 30, gap: 10 }}>{children}</ScrollView> : children}
    </View>
  );
}

export const Section = ({ title, children, hint }: { title?: string; children: ReactNode; hint?: string }) => (
  <View style={{ gap: 6, marginTop: 6 }}>
    {!!title && <T style={{ fontSize: 12, fontFamily: F.black, color: C.muted, letterSpacing: 0.6, paddingHorizontal: 4 }}>{title.toLocaleUpperCase('tr')}</T>}
    <View style={{ borderRadius: 16, backgroundColor: C.card, overflow: 'hidden' }}>{children}</View>
    {!!hint && <T style={{ fontSize: 12.5, color: C.faint, paddingHorizontal: 4 }}>{hint}</T>}
  </View>
);

export function Row({ title, sub, icon, iconColor, onPress, right, danger, last, left, label }: {
  title: string; sub?: string; icon?: string; iconColor?: string; onPress?: () => void; right?: ReactNode; danger?: boolean; last?: boolean; left?: ReactNode; label?: string;
}) {
  // Sağdaki düğmeler (iptal, yukarı/aşağı…) satırın dokunma alanının dışında: ekran okuyucu her birine ayrı odaklanabilsin
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', borderBottomWidth: last ? 0 : 1, borderBottomColor: C.line }}>
      <Pressable accessibilityRole={onPress ? 'button' : undefined} accessibilityLabel={label || (sub ? `${title}, ${sub}` : title)} onPress={onPress} disabled={!onPress}
        style={({ pressed }) => ({ flex: 1, minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 12, paddingLeft: 14, paddingRight: right ? 4 : 14, paddingVertical: 10, backgroundColor: pressed ? C.hover : 'transparent' })}>
        {left}
        {!!icon && <Icon name={icon} size={20} color={danger ? C.danger : iconColor || C.muted} />}
        <View style={{ flex: 1, minWidth: 0 }}>
          <T numberOfLines={1} style={{ fontFamily: F.heavy, fontSize: 15, color: danger ? '#f87171' : C.ink }}>{title}</T>
          {!!sub && <T numberOfLines={2} style={{ fontSize: 12.5, color: C.muted, marginTop: 1 }}>{sub}</T>}
        </View>
        {!right && onPress ? <Icon name="chevron" size={18} color={C.faint} /> : null}
      </Pressable>
      {!!right && <View style={{ paddingRight: 10 }}>{right}</View>}
    </View>
  );
}

export function ToggleRow({ title, sub, value, onChange, disabled, last }: { title: string; sub?: string; value: boolean; onChange: (v: boolean) => void; disabled?: boolean; last?: boolean }) {
  return (
    <Row title={title} sub={sub} last={last} onPress={disabled ? undefined : () => onChange(!value)}
      right={<Switch value={value} onValueChange={onChange} disabled={disabled} accessibilityLabel={title} trackColor={{ true: C.accent, false: C.field }} thumbColor={value ? C.onAccent : '#d4d4d8'} />} />
  );
}

export function Chips<V extends string | number>({ value, options, onChange }: { value: V; options: [V, string][]; onChange: (v: V) => void }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {options.map(([v, l]) => {
        const on = v === value;
        return (
          <Pressable key={String(v)} accessibilityRole="radio" accessibilityState={{ selected: on }} onPress={() => onChange(v)}
            style={{ height: 36, paddingHorizontal: 14, borderRadius: 18, justifyContent: 'center', backgroundColor: on ? C.accent : C.field }}>
            <T style={{ fontFamily: F.heavy, fontSize: 13.5, color: on ? C.onAccent : C.ink }}>{l}</T>
          </Pressable>
        );
      })}
    </View>
  );
}

// Alttan açılan pencere (klavye açılınca yukarı kayar). Discord gibi: aşağı kaydırınca kapanır.
// İçerik en üstteyken kaydırma pencereye geçer: aşağı çekince kapanır, yukarı çekince içerik kayar.
// buyur: yarım açılır, yukarı çekince tam ekran olur (profil kartı gibi); tam ekrandan aşağı çekince önce küçülür.
export function Sheet({ open, onClose, title, children, buyur }: { open: boolean; onClose: () => void; title?: string; children: ReactNode; buyur?: boolean }) {
  const insets = useSafeAreaInsets();
  const { height: H } = useWindowDimensions();
  const fullH = H - insets.top - 6, ofs = buyur ? Math.max(0, fullH - Math.round(H * 0.68)) : 0;
  const [ty] = useState(() => new Animated.Value(0));
  const [tam, setTam] = useState(false), [kaydir, setKaydir] = useState(false);
  const scRef = useRef<ScrollViewInstance | null>(null);
  const sc = useRef({ y: 0, H, ofs, base: ofs, tam: false, kay: false, close: onClose, setTam, setKaydir, buyur: !!buyur });
  useEffect(() => { Object.assign(sc.current, { H, ofs, close: onClose, buyur: !!buyur }); if (!sc.current.tam) sc.current.base = ofs; });
  // Her açılışta yarım boyda ve en üstte başla
  const [acik0, setAcik0] = useState(open);
  if (open !== acik0) { setAcik0(open); if (open) { setTam(false); setKaydir(false); } }
  useEffect(() => {
    if (!open) return;
    Object.assign(sc.current, { y: 0, tam: false, kay: false, base: sc.current.ofs });
    ty.setValue(sc.current.ofs);
  }, [open, ty]);
  // eslint-disable-next-line react-hooks/refs
  const [pan] = useState(() => {
    const c = sc.current;
    const git = (to: number, done?: () => void) => Animated.spring(ty, { toValue: to, useNativeDriver: true, bounciness: 2, speed: 16 }).start(done);
    const kapat = () => Animated.timing(ty, { toValue: c.H, duration: 180, useNativeDriver: true }).start(() => c.close());
    const want = (g: { dx: number; dy: number }) => Math.abs(g.dy) > 6 && Math.abs(g.dy) > Math.abs(g.dx) * 1.4 && (c.y <= 0 || (c.buyur && !c.tam));
    return PanResponder.create({
      onMoveShouldSetPanResponderCapture: (_, g) => want(g),
      onMoveShouldSetPanResponder: (_, g) => want(g),
      onPanResponderTerminationRequest: () => false,
      onPanResponderMove: (_, g) => {
        if (g.dy >= 0) { ty.setValue(c.base + g.dy); return; }
        if (c.buyur && !c.tam) { ty.setValue(Math.max(0, c.base + g.dy)); return; } // yukarı: büyüt
        ty.setValue(c.base); scRef.current?.scrollTo({ y: -g.dy, animated: false }); // tam ekranda en üstteyken yukarı: içeriği kaydır
      },
      onPanResponderRelease: (_, g) => {
        if (g.dy > 0) {
          if (g.dy > 120 || g.vy > 0.9) {
            if (c.buyur && c.tam && g.dy < c.H * 0.4 && g.vy < 1.8) { c.tam = false; c.base = c.ofs; c.setTam(false); git(c.ofs); } // tam ekrandan: önce küçül
            else kapat();
          } else git(c.base);
          return;
        }
        if (c.buyur && !c.tam) {
          if (-g.dy > 60 || g.vy < -0.6) { c.tam = true; c.base = 0; c.setTam(true); git(0); } else git(c.base);
          return;
        }
        if (-g.dy > 4) { const y = -g.dy + Math.max(0, -g.vy) * 220; scRef.current?.scrollTo({ y, animated: true }); }
      },
      onPanResponderTerminate: () => git(c.base),
    });
  });
  const dim = ty.interpolate({ inputRange: [ofs, ofs + 400], outputRange: [1, 0], extrapolate: 'clamp' });
  const kaydirAcik = kaydir && (!buyur || tam);
  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, justifyContent: 'flex-end' }}>
        <Animated.View style={{ position: 'absolute', inset: 0, opacity: dim }}><Pressable accessibilityLabel="Kapat" onPress={onClose} style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.55)' }} /></Animated.View>
        <Animated.View {...pan.panHandlers} style={{ ...(buyur ? { height: fullH } : { maxHeight: '88%' }), backgroundColor: C.panel, borderTopLeftRadius: 22, borderTopRightRadius: 22, paddingBottom: insets.bottom + 12, transform: [{ translateY: ty }] }}>
          <View accessible accessibilityLabel={buyur ? 'Büyütmek için yukarı, kapatmak için aşağı kaydır' : 'Kapatmak için aşağı kaydır'} style={{ alignItems: 'center', paddingTop: 8, paddingBottom: 4 }}><View style={{ width: 40, height: 4, borderRadius: 2, backgroundColor: C.lineStrong }} /></View>
          {!!title && <T accessibilityRole="header" numberOfLines={1} style={{ fontFamily: F.black, fontSize: 18, paddingHorizontal: 18, paddingTop: 10 }}>{title}</T>}
          <ScrollView ref={scRef} keyboardShouldPersistTaps="handled" bounces={false} overScrollMode="never" scrollEnabled={kaydirAcik} scrollEventThrottle={16}
            onScroll={e => { const y = e.nativeEvent.contentOffset.y, k = y > 0.5; sc.current.y = y; if (k !== sc.current.kay) { sc.current.kay = k; setKaydir(k); } }}
            contentContainerStyle={{ padding: 16, gap: 12, ...(buyur ? { paddingBottom: 16 + ofs * (tam ? 0 : 1) } : {}) }}>{children}</ScrollView>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export const Empty = ({ text }: { text: string }) => <T style={{ color: C.muted, textAlign: 'center', padding: 24 }}>{text}</T>;
export const Dot = ({ color, size = 14 }: { color?: string; size?: number }) => <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color || '#99aab5' }} />;
