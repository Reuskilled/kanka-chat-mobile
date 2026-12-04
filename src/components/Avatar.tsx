import { View, Text } from 'react-native';
import { Image } from 'expo-image';
import { C, F, statusColor } from '@/lib/theme';
import { abs } from '@/lib/config';
import { useKanka } from '@/lib/kanka';
import { CerceveKatmani } from '@/components/Kozmetik';

// Kullanıcı resmi: varsa resmi, yoksa baş harfi rengiyle. İsteğe bağlı durum noktası.
// Market çerçevesi (frame) her yerde çizilir; çok küçük avatarlarda (20 px altı) ve frame={false} verilince çizilmez.
export function Avatar({ name, size = 40, status = false, ring, frame = true }: { name: string; size?: number; status?: boolean; ring?: string; frame?: boolean }) {
  const u = useKanka(s => s.users[name]);
  const pres = useKanka(s => (status ? s.presence[name] : undefined));
  const mob = useKanka(s => status && !!s.onMobile[name] && !!s.presence[name] && s.presence[name] !== 'offline');
  const url = abs(u?.avatar) || (name === 'Kanka Bot' ? abs('/icon-192.png') : undefined); // Kanka Bot'un resmi yoksa uygulama simgesi (webdeki gibi)
  const dot = Math.max(10, Math.round(size * 0.3));
  return (
    <View style={{ width: size, height: size }}>
      <View style={{ width: size, height: size, borderRadius: size / 2, overflow: 'hidden', backgroundColor: u?.color || C.hover, alignItems: 'center', justifyContent: 'center', ...(ring ? { borderWidth: 2.5, borderColor: ring } : null) }}>
        {url ? (
          <Image source={{ uri: url }} style={{ width: '100%', height: '100%' }} contentFit="cover" transition={120} accessibilityIgnoresInvertColors />
        ) : (
          <Text style={{ color: '#fff', fontFamily: F.black, fontSize: size * 0.42 }}>{(u?.displayName || name || '?').slice(0, 1).toLocaleUpperCase('tr')}</Text>
        )}
      </View>
      {frame && size >= 20 && !ring && <CerceveKatmani id={u?.frame} size={size} />}
      {status && !u?.bot && name !== 'Kanka Bot' && (mob ? (
        // Telefondan bağlı: Discord'daki gibi küçük telefon şekli
        <View accessibilityLabel="Telefondan bağlı" style={{ position: 'absolute', right: -2, bottom: -2, width: dot * 0.78 + 4, height: dot * 1.15 + 4, borderRadius: 4, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center' }}>
          <View style={{ width: dot * 0.78, height: dot * 1.15, borderRadius: 3, backgroundColor: statusColor(pres), alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 1.5 }}>
            <View style={{ width: Math.max(2, dot * 0.22), height: Math.max(2, dot * 0.22), borderRadius: 2, backgroundColor: C.bg }} />
          </View>
        </View>
      ) : (
        <View style={{ position: 'absolute', right: -1, bottom: -1, width: dot, height: dot, borderRadius: dot / 2, backgroundColor: statusColor(pres), borderWidth: Math.max(2, dot * 0.22), borderColor: C.bg }} />
      ))}
    </View>
  );
}
