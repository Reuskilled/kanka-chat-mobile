// Mesaj istekleri: sohbetin altında yazma kutusu yerine çıkan kart (bana gelen istek) ve gönderdiğim, kabul edilmemiş istek notu
import { useState } from 'react';
import { Alert, Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { ask, displayName, useKanka } from '@/lib/kanka';
import { REASONS } from '@/lib/report';
import { C, F } from '@/lib/theme';
import { T } from './ui';
import { Icon } from './Icon';
import { Avatar } from './Avatar';

export async function istekIslem(chId: string, act: 'kabul' | 'sil' | 'engelle' | 'hepsiniSil') {
  const r = await ask<{ ok?: boolean; error?: string }>('dmReqAct', { chId, act }).catch(() => ({ error: 'Bağlantı yok, tekrar dene' }));
  if (r?.error) { Alert.alert('Olmadı', r.error); return false; }
  return true;
}

const Btn = ({ t, icon, onPress, kind }: { t: string; icon: Parameters<typeof Icon>[0]['name']; onPress: () => void; kind?: 'ana' | 'kirmizi' }) => (
  <Pressable accessibilityRole="button" accessibilityLabel={t} onPress={onPress}
    style={({ pressed }) => ({ flexGrow: kind === 'ana' ? 2 : 1, flexBasis: 0, height: 42, borderRadius: 12, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.7 : 1,
      backgroundColor: kind === 'ana' ? C.accent : kind === 'kirmizi' ? 'rgba(239,68,68,0.14)' : C.field })}>
    <Icon name={icon} size={16} color={kind === 'ana' ? C.onAccent : kind === 'kirmizi' ? '#f87171' : C.ink} />
    <T style={{ fontFamily: F.black, fontSize: 13.5, color: kind === 'ana' ? C.onAccent : kind === 'kirmizi' ? '#f87171' : C.ink }}>{t}</T>
  </Pressable>
);

export function IstekKart({ chId, other, bottom }: { chId: string; other: string; bottom: number }) {
  const [rep, setRep] = useState(false);
  const bulanik = useKanka(s => s.privCfg?.bulanik !== false);
  const ad = displayName(other);
  const engelle = () => Alert.alert(`${ad} engellensin mi?`, 'Sana bir daha mesaj atamaz, seni arayamaz ve arkadaşlık isteği gönderemez. Engellediğini ona söylemeyiz.', [
    { text: 'Vazgeç', style: 'cancel' },
    { text: 'Engelle', style: 'destructive', onPress: async () => { if (await istekIslem(chId, 'engelle')) router.back(); } },
  ]);
  const sikayet = async (reason: string) => {
    setRep(false);
    const r = await ask<{ error?: string; dup?: boolean }>('report', { kind: 'user', name: other, reason });
    Alert.alert(r?.error ? 'Gönderilemedi' : 'Teşekkürler', r?.error || (r?.dup ? 'Bu kişiyi zaten bildirmiştin.' : 'Şikayetin Kanka ekibine iletildi. İstersen kişiyi engelleyebilirsin.'));
  };
  return (
    <View style={{ marginHorizontal: 10, marginBottom: bottom, padding: 14, borderRadius: 18, backgroundColor: C.card, borderWidth: 1, borderColor: 'rgba(212,255,0,0.3)', gap: 12 }}>
      <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
        <Avatar name={other} size={40} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <T style={{ fontFamily: F.black, fontSize: 15 }}>{ad} sana mesaj isteği gönderdi</T>
          <T style={{ fontSize: 12.5, color: C.muted, lineHeight: 17 }}>Arkadaşın değil. Kabul edersen sohbet açılır ve cevap yazabilirsin; o zamana kadar okuduğunu bilmez.{bulanik ? ' Resimler bulanık, dokununca açılır.' : ''}</T>
        </View>
      </View>
      {rep ? (
        <View style={{ gap: 8 }}>
          <T style={{ fontFamily: F.heavy, fontSize: 13.5 }}>Neden şikayet ediyorsun?</T>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {REASONS.map(([k, l]) => (
              <Pressable key={k} accessibilityRole="button" onPress={() => sikayet(k)} style={{ height: 34, paddingHorizontal: 12, borderRadius: 17, backgroundColor: C.field, justifyContent: 'center' }}>
                <T style={{ fontFamily: F.heavy, fontSize: 13 }}>{l}</T>
              </Pressable>
            ))}
            <Pressable accessibilityRole="button" onPress={() => setRep(false)} style={{ height: 34, paddingHorizontal: 12, justifyContent: 'center' }}><T style={{ color: C.muted, fontFamily: F.heavy, fontSize: 13 }}>Vazgeç</T></Pressable>
          </View>
        </View>
      ) : (<>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Btn t="Kabul et" icon="check" kind="ana" onPress={() => istekIslem(chId, 'kabul')} />
          <Btn t="Sil" icon="trash" onPress={async () => { if (await istekIslem(chId, 'sil')) router.back(); }} />
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Btn t="Engelle" icon="close" kind="kirmizi" onPress={engelle} />
          <Btn t="Şikayet et" icon="alert" onPress={() => setRep(true)} />
        </View>
      </>)}
    </View>
  );
}

// Benim gönderdiğim, karşı tarafın henüz kabul etmediği istek
export function IstekNotu({ other }: { other: string }) {
  const reqOut = useKanka(s => s.reqOut.includes(other)), friends = useKanka(s => s.friends.includes(other));
  const [gitti, setGitti] = useState(false);
  const ekle = async () => {
    const r = await ask<{ ok?: boolean; accepted?: boolean; error?: string }>('friendRequest', other);
    if (r?.error) return Alert.alert('Olmadı', r.error);
    setGitti(true);
  };
  return (
    <View style={{ marginHorizontal: 10, marginBottom: 6, padding: 12, borderRadius: 14, backgroundColor: C.card, gap: 8 }}>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Icon name="mail" size={17} color={C.muted} />
        <T style={{ flex: 1, fontSize: 13, color: C.ink2, lineHeight: 18 }}>
          <T style={{ fontSize: 13, fontFamily: F.black }}>Mesaj isteği olarak gitti. </T>
          {displayName(other)} kabul edene kadar en fazla 3 mesaj atabilirsin, arama yapamazsın. Arkadaş olursanız sohbet hemen açılır.
        </T>
      </View>
      {!reqOut && !friends && !gitti && (
        <Pressable accessibilityRole="button" onPress={ekle} style={{ alignSelf: 'flex-start', flexDirection: 'row', gap: 6, alignItems: 'center', height: 34, paddingHorizontal: 12, borderRadius: 10, backgroundColor: C.field }}>
          <Icon name="userAdd" size={15} /><T style={{ fontFamily: F.heavy, fontSize: 13 }}>Arkadaşlık isteği gönder</T>
        </Pressable>
      )}
    </View>
  );
}
