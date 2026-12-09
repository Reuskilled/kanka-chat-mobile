// Sunucudan gelen kısa bilgiler (ör. "Başvurun onaylandı"): üstte 4 saniye görünür, dokununca kapanır
import { useEffect } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { Avatar } from './Avatar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { closeBanner, displayName, showToast, useKanka } from '@/lib/kanka';
import { C, F } from '@/lib/theme';
import { T } from './ui';

export function Toast() {
  const toast = useKanka(s => s.toast);
  const insets = useSafeAreaInsets();
  useEffect(() => { if (!toast) return; const t = setTimeout(() => showToast(null), 4500); return () => clearTimeout(t); }, [toast]);
  if (!toast) return null;
  return (
    <Pressable accessibilityRole="alert" accessibilityLiveRegion="polite" onPress={() => showToast(null)}
      style={{ position: 'absolute', top: insets.top + 8, left: 14, right: 14, zIndex: 60, padding: 14, borderRadius: 16, backgroundColor: C.panel, borderWidth: 1, borderColor: C.lineStrong, shadowColor: '#000', shadowOpacity: 0.4, shadowRadius: 12, elevation: 8 }}>
      <T style={{ fontFamily: F.bold, fontSize: 14 }}>{toast.t}</T>
    </Pressable>
  );
}

// Uygulama açıkken gelen bildirim: üstte 5 saniye, dokununca sohbet (ya da arkadaşlar) açılır
export function Banner() {
  const b = useKanka(s => s.banner);
  const insets = useSafeAreaInsets();
  useEffect(() => { if (!b) return; const t = setTimeout(closeBanner, 5000); return () => clearTimeout(t); }, [b]);
  if (!b) return null;
  const open = () => { closeBanner(); if (b.friend) router.push('/arkadaslar' as any); else if (b.ch) router.push({ pathname: '/kanal/[id]', params: { id: b.ch, ...(b.mid ? { m: b.mid } : {}) } }); };
  return (
    <Pressable accessibilityRole="alert" accessibilityLabel={`${b.baslik || displayName(b.from)}: ${b.text}. Açmak için dokun`} onPress={open}
      style={{ position: 'absolute', top: insets.top + 8, left: 10, right: 10, zIndex: 61, padding: 12, borderRadius: 18, backgroundColor: C.panel, borderWidth: 1, borderColor: C.lineStrong, flexDirection: 'row', alignItems: 'center', gap: 12, shadowColor: '#000', shadowOpacity: 0.45, shadowRadius: 14, elevation: 10 }}>
      <Avatar name={b.from} size={40} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <T numberOfLines={1} style={{ fontFamily: F.black, fontSize: 14.5 }}>{b.baslik || displayName(b.from)}{b.where ? <T style={{ fontSize: 12.5, color: C.muted, fontFamily: F.bold }}>{'  ' + b.where}</T> : null}</T>
        <T numberOfLines={2} style={{ fontSize: 13.5, color: C.ink2 }}>{b.text}</T>
      </View>
    </Pressable>
  );
}
