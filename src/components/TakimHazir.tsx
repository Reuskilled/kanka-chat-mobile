// Takım Bul'un her yerde görünen parçaları: hazır kontrolü paneli (takım dolunca) ve takım alarmı kartı (uygun ilan açılınca)
import { useEffect, useState } from 'react';
import { Pressable, Vibration, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { displayName, useKanka } from '@/lib/kanka';
import { hazirKapat, takimAyril, takimHazirim, TK_MOD, uyariKapat, useTakim } from '@/lib/takim';
import { C, F } from '@/lib/theme';
import { Avatar } from './Avatar';
import { Button, T } from './ui';
import { Icon } from './Icon';

function Hazir() {
  const t = useTakim(s => s.hazir), me = useKanka(s => s.me) || '';
  const insets = useSafeAreaInsets();
  const [simdi, setSimdi] = useState(() => Date.now());
  const key = t ? t.id + '|' + t.hazir?.bitis : '';
  useEffect(() => { if (!t?.hazir) return; if (!t.hazir.ok.includes(me)) Vibration.vibrate([0, 120, 60, 120]); const i = setInterval(() => setSimdi(Date.now()), 250); return () => clearInterval(i); }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!t?.hazir) return null;
  const ben = t.hazir.ok.includes(me), kalan = Math.max(0, Math.min(90e3, t.hazir.bitis - simdi)), oran = Math.min(1, kalan / 45e3);
  return (
    <View accessibilityRole="alert" style={{ position: 'absolute', top: insets.top + 8, left: 10, right: 10, zIndex: 70, padding: 14, borderRadius: 20, backgroundColor: C.panel, borderWidth: 1.5, borderColor: C.accent, shadowColor: '#000', shadowOpacity: 0.5, shadowRadius: 16, elevation: 14, gap: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <T style={{ fontSize: 26 }}>🎯</T>
        <View style={{ flex: 1, minWidth: 0 }}>
          <T style={{ fontFamily: F.black, fontSize: 15.5 }}>{t.oyun} takımı {t.uyeler.length >= t.kisi ? 'tamam' : 'hazırlanıyor'}!</T>
          <T style={{ fontSize: 12.5, color: C.muted }}>{ben ? 'Hazırsın. Diğerleri bekleniyor…' : 'Hazır mısın? Herkes hazır olunca arama başlar.'}</T>
        </View>
        <T style={{ fontFamily: F.black, fontSize: 18, color: C.accent }}>{Math.ceil(kalan / 1000)} sn</T>
      </View>
      <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
        {t.uyeler.map(n => { const ok = t.hazir!.ok.includes(n); return (
          <View key={n} accessibilityLabel={`${displayName(n)} ${ok ? 'hazır' : 'bekleniyor'}`} style={{ opacity: ok ? 1 : 0.55 }}>
            <View style={{ borderRadius: 22, borderWidth: 2.5, borderColor: ok ? C.online : 'transparent' }}><Avatar name={n} size={38} frame={false} /></View>
            <View style={{ position: 'absolute', right: -3, bottom: -3, width: 18, height: 18, borderRadius: 9, backgroundColor: ok ? C.online : '#2a2838', alignItems: 'center', justifyContent: 'center' }}><T style={{ fontSize: 10, fontFamily: F.black, color: ok ? C.onAccent : '#fff' }}>{ok ? '✓' : '…'}</T></View>
          </View>); })}
      </View>
      <View style={{ height: 5, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.1)', overflow: 'hidden' }}><View style={{ width: `${oran * 100}%`, height: '100%', backgroundColor: C.accent }} /></View>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <View style={{ flex: 1 }}><Button title={ben ? 'Hazırsın ✓' : 'Hazırım'} disabled={ben} onPress={() => takimHazirim(t.id)} /></View>
        {t.by !== me && <Button title="Çık" kind="ghost" onPress={() => takimAyril(t.id)} />}
        <Pressable accessibilityRole="button" accessibilityLabel="Gizle" onPress={hazirKapat} style={{ width: 44, height: 44, borderRadius: 12, backgroundColor: C.field, alignItems: 'center', justifyContent: 'center' }}><Icon name="down" size={18} /></Pressable>
      </View>
    </View>
  );
}

function Alarm() {
  const t = useTakim(s => s.uyari), hazir = useTakim(s => !!s.hazir);
  const insets = useSafeAreaInsets();
  useEffect(() => { if (!t) return; const i = setTimeout(uyariKapat, 9000); return () => clearTimeout(i); }, [t]);
  if (!t || hazir) return null;
  const ac = () => { uyariKapat(); router.push({ pathname: '/takim', params: { odak: t.id } }); };
  return (
    <Pressable accessibilityRole="alert" accessibilityLabel={`Takım alarmı: ${t.oyun}, ${displayName(t.by)} takım arıyor. Açmak için dokun`} onPress={ac}
      style={{ position: 'absolute', top: insets.top + 8, left: 10, right: 10, zIndex: 62, padding: 12, borderRadius: 18, backgroundColor: C.panel, borderWidth: 1, borderColor: C.accent, flexDirection: 'row', alignItems: 'center', gap: 12, shadowColor: '#000', shadowOpacity: 0.45, shadowRadius: 14, elevation: 10 }}>
      <Avatar name={t.by} size={40} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <T numberOfLines={1} style={{ fontFamily: F.black, fontSize: 14.5 }}>🔔 {t.oyun} takım ilanı</T>
        <T numberOfLines={2} style={{ fontSize: 13, color: C.ink2 }}>{displayName(t.by)} takım arıyor: {[TK_MOD[t.mod], t.rank, `${t.uyeler.length}/${t.kisi}`].filter(Boolean).join(' · ')}{t.srvAd ? ' · ' + t.srvAd : ''}</T>
      </View>
      <View style={{ paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, backgroundColor: C.accent }}><T style={{ fontFamily: F.black, fontSize: 13, color: C.onAccent }}>Bak</T></View>
    </Pressable>
  );
}

export function TakimHazir() { return <><Alarm /><Hazir /></>; }
