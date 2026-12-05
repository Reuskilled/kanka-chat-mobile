// Oda adı ve simgesi, webdeki gibi: Energy avantajlarına göre renk (Lv1), yazı tipi (Lv2), renk geçişi (Lv3), # yerine simge (Lv1)
import { Image } from 'expo-image';
import type { StyleProp, TextStyle } from 'react-native';
import type { Channel, NameStyle, Server } from '@/lib/types';
import { abs } from '@/lib/config';
import { StilliIsim } from './Kozmetik';
import { T } from './ui';

export function odaStili(c: Channel, s?: Server | null): NameStyle | null {
  const p = s?.perks || {}, col = p.chColor && c.color ? c.color : null, font = p.chFont && c.font ? c.font : undefined;
  if (!col && !font) return null;
  return { font, mode: col ? (p.chGrad && c.color2 ? 'gradient' : 'solid') : 'none', c1: col || undefined, c2: (p.chGrad && c.color2) || undefined };
}
export function OdaAdi({ c, s, style }: { c: Channel; s?: Server | null; style?: StyleProp<TextStyle> }) {
  return <StilliIsim text={c.name} ns={odaStili(c, s)} style={style} />;
}
export const odaSimgeVar = (c: Channel, s?: Server | null) => !!(c.icon && (c.icon.u || c.icon.e) && !(s?.perks && !s.perks.chIcon));
// # yerine oda simgesi (yoksa null: çağıran kendi simgesini çizer)
export function OdaSimgesi({ c, s, size = 17 }: { c: Channel; s?: Server | null; size?: number }) {
  const ic = c.icon; if (!ic || !odaSimgeVar(c, s)) return null;
  if (ic.u) return <Image source={{ uri: abs(ic.u) || undefined }} style={{ width: size + 1, height: size + 1, borderRadius: 4 }} contentFit="contain" accessibilityIgnoresInvertColors />;
  if (ic.e) return <T style={{ fontSize: size - 1, width: size + 2, textAlign: 'center', lineHeight: size + 4 }}>{ic.e}</T>;
  return null;
}
