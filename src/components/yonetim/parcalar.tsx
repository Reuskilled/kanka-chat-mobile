// Yönetim paneli ekranlarının küçük parçaları: kart, sayı kutuları, rütbe çipi, yükleniyor/hata, metin kutusu
import { ReactNode } from 'react';
import { ActivityIndicator, Pressable, TextInput, View, type TextInputProps } from 'react-native';
import { C, F } from '@/lib/theme';
import { STAFF_CLR, STAFF_TR } from '@/lib/yonetim';
import { T } from '../ui';
import { Icon } from '../Icon';

export const Kart = ({ children, renk, style }: { children: ReactNode; renk?: string; style?: object }) => (
  <View style={[{ borderRadius: 16, backgroundColor: C.card, padding: 14, gap: 8, borderLeftWidth: renk ? 3 : 0, borderLeftColor: renk }, style]}>{children}</View>
);
export const Baslik = ({ children, sag }: { children: ReactNode; sag?: ReactNode }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8, paddingHorizontal: 4 }}>
    <T style={{ flex: 1, fontSize: 12, fontFamily: F.black, color: C.muted, letterSpacing: 0.6 }}>{typeof children === 'string' ? children.toLocaleUpperCase('tr') : children}</T>
    {sag}
  </View>
);
export const Ipucu = ({ children }: { children: ReactNode }) => <T style={{ fontSize: 12.5, color: C.faint, lineHeight: 18 }}>{children}</T>;

// Sayı kutuları: 2 sütun
export function Sayilar({ list }: { list: { l: string; v: string; s?: string; c?: string; on?: () => void }[] }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {list.map(x => (
        <Pressable key={x.l} disabled={!x.on} onPress={x.on} accessibilityRole={x.on ? 'button' : undefined} accessibilityLabel={`${x.l}: ${x.v}${x.s ? ', ' + x.s : ''}`}
          style={({ pressed }) => ({ flexBasis: '47%', flexGrow: 1, padding: 12, borderRadius: 14, backgroundColor: pressed ? C.hover : C.card, gap: 2 })}>
          <T style={{ fontSize: 12, color: C.muted, fontFamily: F.bold }}>{x.l}</T>
          <T style={{ fontSize: 24, fontFamily: F.black, color: x.c || C.ink }}>{x.v}</T>
          {!!x.s && <T numberOfLines={2} style={{ fontSize: 11.5, color: C.faint }}>{x.s}</T>}
        </Pressable>
      ))}
    </View>
  );
}

export const RutbeCip = ({ r }: { r?: string | null }) => r ? (
  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, height: 22, borderRadius: 11, backgroundColor: STAFF_CLR[r] + '26' }}>
    <Icon name="shield" size={12} color={STAFF_CLR[r]} />
    <T style={{ fontSize: 11.5, fontFamily: F.black, color: STAFF_CLR[r] }}>{STAFF_TR[r] || r}</T>
  </View>
) : null;

export const Durum = ({ c, t }: { c: string; t: string }) => (
  <View style={{ paddingHorizontal: 8, height: 22, borderRadius: 11, backgroundColor: c + '26', justifyContent: 'center' }}><T style={{ fontSize: 11.5, fontFamily: F.black, color: c }}>{t}</T></View>
);

export const Yukleniyor = ({ hata }: { hata?: string | null }) => hata
  ? <T style={{ color: C.muted, textAlign: 'center', padding: 24 }}>{hata}</T>
  : <ActivityIndicator color={C.accent} style={{ marginTop: 30 }} />;

// Kısa metin kutusu (etiketsiz, kart içinde)
export const Kutu = (p: TextInputProps) => (
  <TextInput placeholderTextColor={C.faint} {...p} accessibilityLabel={p.accessibilityLabel || p.placeholder}
    style={[{ minHeight: 44, borderRadius: 12, backgroundColor: C.field, borderWidth: 1, borderColor: C.lineStrong, color: C.ink, paddingHorizontal: 12, paddingVertical: 10, fontFamily: F.regular, fontSize: 15 }, p.style]} />
);

// Küçük düğme (kart içinde yan yana)
export function Dugme({ t, on, tur = 'ghost', ic, busy, disabled }: { t: string; on: () => void; tur?: 'ghost' | 'ok' | 'danger' | 'primary'; ic?: string; busy?: boolean; disabled?: boolean }) {
  const bg = tur === 'primary' ? C.accent : tur === 'ok' ? 'rgba(61,220,132,0.16)' : tur === 'danger' ? 'rgba(239,68,68,0.14)' : C.field;
  const fg = tur === 'primary' ? C.onAccent : tur === 'ok' ? C.online : tur === 'danger' ? '#f87171' : C.ink;
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled: !!(disabled || busy) }} disabled={disabled || busy} onPress={on}
      style={({ pressed }) => ({ height: 40, paddingHorizontal: 14, borderRadius: 12, backgroundColor: bg, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, flexGrow: 1, opacity: disabled ? 0.5 : pressed ? 0.8 : 1 })}>
      {busy ? <ActivityIndicator size="small" color={fg} /> : <>{!!ic && <Icon name={ic} size={16} color={fg} />}<T style={{ color: fg, fontFamily: F.black, fontSize: 13.5 }}>{t}</T></>}
    </Pressable>
  );
}
export const Dugmeler = ({ children }: { children: ReactNode }) => <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{children}</View>;

// Yatay çubuk (huni, kaynak oranı)
export const Cubuk = ({ oran, renk = C.accent }: { oran: number; renk?: string }) => (
  <View style={{ height: 6, borderRadius: 3, backgroundColor: C.field, overflow: 'hidden' }}><View style={{ width: `${Math.max(1, Math.min(100, oran))}%`, height: 6, borderRadius: 3, backgroundColor: renk }} /></View>
);
