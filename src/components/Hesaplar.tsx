// Discord gibi hesap değiştirme: bu telefonda kayıtlı hesaplar arasında şifresiz geçiş
import { ActivityIndicator, Alert, Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { addAccount, forgetAccount, switchAccount, useKanka } from '@/lib/kanka';
import { C, F } from '@/lib/theme';
import { Sheet, Row } from './AdminUI';
import { Avatar } from './Avatar';
import { Icon } from './Icon';
import { T } from './ui';

const goHome = () => { try { if (router.canDismiss()) router.dismissAll(); router.replace('/'); } catch {} };

export async function hesabaGec(name: string) { goHome(); await switchAccount(name); }

function AcctRow({ name, dn, cur, last, onPress }: { name: string; dn?: string | null; cur: boolean; last?: boolean; onPress: () => void }) {
  const ask = () => Alert.alert('Listeden kaldır', `@${name} bu telefondaki hesap listesinden kaldırılsın mı? Tekrar eklemek için şifresiyle giriş yapman gerekir.`, [
    { text: 'Vazgeç', style: 'cancel' }, { text: 'Kaldır', style: 'destructive', onPress: () => forgetAccount(name) },
  ]);
  return (
    <Row left={<Avatar name={name} size={34} />} title={dn || name} sub={'@' + name + (cur ? ' · şu anki hesap' : '')} last={last} onPress={cur ? undefined : onPress}
      right={cur ? <Icon name="check" size={18} color={C.accent} stroke={3} /> : (
        <Pressable accessibilityRole="button" accessibilityLabel={`${name} hesabını listeden kaldır`} onPress={ask} hitSlop={10} style={{ padding: 6 }}><Icon name="close" size={16} color={C.faint} /></Pressable>
      )} />
  );
}

export function HesapSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const me = useKanka(s => s.me), list = useKanka(s => s.hesaplar);
  const rows = list.some(a => a.name === me) ? list : me ? [{ name: me, dn: null }, ...list] : list;
  return (
    <Sheet open={open} onClose={onClose} title="Hesap değiştir">
      <View style={{ borderRadius: 14, backgroundColor: C.card, overflow: 'hidden' }}>
        {rows.map((a, i) => <AcctRow key={a.name} name={a.name} dn={a.dn} cur={a.name === me} last={i === rows.length - 1} onPress={() => { onClose(); hesabaGec(a.name); }} />)}
      </View>
      {rows.length < 5 ? (
        <View style={{ borderRadius: 14, backgroundColor: C.card, overflow: 'hidden' }}>
          <Row icon="userAdd" title="Hesap ekle" sub="Diğer hesabınla giriş yap; bu hesap listede kalır" onPress={() => { onClose(); addAccount(); }} last />
        </View>
      ) : <T style={{ fontSize: 12.5, color: C.faint, textAlign: 'center' }}>En fazla 5 hesap ekleyebilirsin.</T>}
    </Sheet>
  );
}

// Giriş ekranında: kayıtlı hesaplara tek dokunuşla dön
export function KayitliHesaplar() {
  const list = useKanka(s => s.hesaplar);
  if (!list.length) return null;
  return (
    <View style={{ gap: 8 }}>
      <T style={{ fontSize: 13, fontFamily: F.heavy, color: C.muted }}>Kayıtlı hesapların</T>
      <View style={{ borderRadius: 14, backgroundColor: C.panel, overflow: 'hidden' }}>
        {list.map((a, i) => <AcctRow key={a.name} name={a.name} dn={a.dn} cur={false} last={i === list.length - 1} onPress={() => switchAccount(a.name)} />)}
      </View>
      <T style={{ fontSize: 12.5, color: C.faint, textAlign: 'center' }}>ya da başka bir hesapla giriş yap</T>
    </View>
  );
}

// Geçiş sürerken ekranın üstünde
export function HesapGecis() {
  const sw = useKanka(s => s.switching);
  if (!sw) return null;
  return (
    <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center', gap: 14 }}>
      <ActivityIndicator color={C.accent} size="large" />
      <T style={{ fontFamily: F.heavy, color: C.muted }}>{sw} hesabına geçiliyor…</T>
    </View>
  );
}
