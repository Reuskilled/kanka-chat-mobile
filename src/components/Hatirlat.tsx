// "Bana hatırlat": seçilen zamanda mesaj bildirim olarak gelir (mesaj Kaydedilenler'de de durur)
import { Alert, Pressable, View } from 'react-native';
import { savedAdd, showToast } from '@/lib/kanka';
import { remindLabel, remindOpts } from '@/lib/saved';
import { C, F } from '@/lib/theme';
import { Sheet } from './AdminUI';
import { T } from './ui';
import { Icon } from './Icon';

export function HatirlatSheet({ hedef, onClose }: { hedef: { ch: string; mid: string; var?: number | null } | null; onClose: () => void }) {
  const kur = async (t: number | null) => {
    if (!hedef) return;
    const e = await savedAdd(hedef.ch, hedef.mid, t);
    onClose();
    if (e) Alert.alert('Olmadı', e); else showToast(t ? `Tamam, ${remindLabel(t)} hatırlatacağım ⏰` : 'Hatırlatma kaldırıldı');
  };
  return (
    <Sheet open={!!hedef} onClose={onClose} title="Bana hatırlat">
      <T style={{ fontSize: 13, color: C.muted, lineHeight: 18, marginBottom: 4 }}>Seçtiğin zamanda bu mesajı bildirim olarak hatırlatırız. Mesaj Kaydedilenler’de de durur.</T>
      <View style={{ gap: 8 }}>
        {remindOpts().map(([t, v]) => (
          <Pressable key={t} accessibilityRole="button" accessibilityLabel={`${t}, ${remindLabel(v)}`} onPress={() => kur(v)}
            style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, height: 52, paddingHorizontal: 14, borderRadius: 14, backgroundColor: pressed ? C.hover : C.card })}>
            <Icon name="clock" size={19} color={C.accent} />
            <T style={{ flex: 1, fontFamily: F.heavy, fontSize: 15 }}>{t}</T>
            <T style={{ fontSize: 12.5, color: C.muted }}>{remindLabel(v)}</T>
          </Pressable>
        ))}
        {!!hedef?.var && (
          <Pressable accessibilityRole="button" onPress={() => kur(null)} style={{ height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: C.field }}>
            <T style={{ fontFamily: F.heavy, color: '#f87171' }}>Hatırlatmayı kaldır ({remindLabel(hedef.var)})</T>
          </Pressable>
        )}
      </View>
    </Sheet>
  );
}
