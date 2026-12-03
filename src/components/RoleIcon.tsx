// Rol simgesi: normal emoji ya da sunucunun özel emojisi (":ad:" yazısı değil, resmi görünsün)
import { Image } from 'expo-image';
import { abs } from '@/lib/config';
import { emojiMap } from '@/lib/kanka';
import { T } from './ui';

export function RoleIcon({ icon, chId, size = 15 }: { icon?: string | null; chId?: string; size?: number }) {
  if (!icon) return null;
  const m = /^:([\w-]+):$/.exec(icon.trim());
  if (m) {
    const url = abs(emojiMap(chId)[m[1]]);
    return url ? <Image source={{ uri: url }} accessibilityLabel={icon} style={{ width: size + 3, height: size + 3 }} contentFit="contain" /> : null;
  }
  return <T style={{ fontSize: size }}>{icon}</T>;
}
