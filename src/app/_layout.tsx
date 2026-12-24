import { useEffect, useRef } from 'react';
import { HesapGecis } from '@/components/Hesaplar';
import { guardChatPush } from '@/lib/nav';
import { YayinPicker } from '@/components/YayinPicker';
import '@/lib/webAlert';
import { View, ActivityIndicator, Platform } from 'react-native';
import { Stack, router, useGlobalSearchParams, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts, Nunito_600SemiBold, Nunito_700Bold, Nunito_800ExtraBold, Nunito_900Black } from '@expo-google-fonts/nunito';
import { C } from '@/lib/theme';
import { start, useKanka } from '@/lib/kanka';
import { listenPush, setupPush } from '@/lib/push';
import { wireCallKit } from '@/lib/callkit';
import { wireVoice } from '@/lib/voice';
import { wireTakim } from '@/lib/takim';
import { wireSpark } from '@/lib/sparkSync';
import { CountOverlay, IncomingCall } from '@/components/VoiceUI';
import { InstrHost } from '@/components/InstrHost';
import { UserSheet } from '@/components/UserSheet';
import { TakimHazir } from '@/components/TakimHazir';
import { AppFormSheet } from '@/components/BotParts';
import { LockScreen } from '@/components/LockScreen';
import { AccountGates } from '@/components/AccountGates';
import { PicksSheet, WelcomeSheet } from '@/components/WelcomeSheet';
import { ImageViewer } from '@/components/ImageViewer';
import { Banner, Toast } from '@/components/Toast';
import { wireLock } from '@/lib/lock';
import { wireWidget } from '@/widget/sync';
import { wireYb } from '@/lib/yilbasi';
import { YbKarKatman } from '@/components/Yilbasi';

guardChatPush(); // hızlı çift dokunuşta iki sohbet üst üste açılmasın

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const [fontsOk] = useFonts({ Nunito_600SemiBold, Nunito_700Bold, Nunito_800ExtraBold, Nunito_900Black });
  const phase = useKanka(s => s.phase);
  const inVoice = useKanka(s => !!s.myVoice);
  const seg = useSegments();
  const gq = useGlobalSearchParams();
  const afterLogin = useRef<string | null>(null);

  useEffect(() => { wireLock(); wireWidget(); wireYb(); wireVoice(); wireTakim(); wireCallKit(); wireSpark(); start(); return listenPush(); }, []);
  // Giriş yapılınca telefon bildirimlerini aç (ilk seferde izin sorulur)
  useEffect(() => { if (phase === 'in') { const t = setTimeout(() => setupPush(true), 1500); return () => clearTimeout(t); } }, [phase]);
  useEffect(() => { if (fontsOk && phase !== 'boot') SplashScreen.hideAsync().catch(() => {}); }, [fontsOk, phase]);

  // Oturum yoksa giriş ekranına, varsa ana ekrana
  useEffect(() => {
    if (phase === 'boot' || !fontsOk) return;
    const inAuth = seg[0] === 'giris' || seg[0] === 'kayit' || seg[0] === 'sifre';
    if (phase === 'out' && !inAuth) {
      // Davet linkiyle açılıp giriş yoksa: girişten sonra o davete dön
      if (seg[0] === 'sunucu-ekle' && typeof gq.kod === 'string') afterLogin.current = gq.kod;
      router.replace('/giris');
    }
    if (phase === 'in' && inAuth && !(seg[0] === 'sifre' && typeof gq.t === 'string')) { // giriş açıkken gelen şifre sıfırlama linki: yeni şifre ekranı kalsın
      const kod = afterLogin.current; afterLogin.current = null;
      if (kod) router.replace({ pathname: '/sunucu-ekle', params: { kod } }); else router.replace('/');
    }
  }, [phase, seg, fontsOk]);

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg }, animation: 'slide_from_right' }}>
        <Stack.Screen name="(tabs)" />
        {/* Sohbet şeffaf katman olarak açılır: altındaki liste görünür kalır, kayma ve geri hareketi ekranın kendisinde (Discord gibi) */}
        {/* iPhone: sistemin kendi sayfa geçişi, ekranın her yerinden sağa kaydırınca alttaki liste görünür (takılı kalan şeffaf katman
            dokunuşları yutuyordu). Android: şeffaf katman + kendi kayma animasyonu (kanal/[id].tsx). */}
        <Stack.Screen name="kanal/[id]" options={Platform.OS === 'ios'
          ? { gestureEnabled: true, fullScreenGestureEnabled: true, animation: 'slide_from_right' }
          : { presentation: 'transparentModal', animation: 'none', contentStyle: { backgroundColor: 'transparent' } }} />
        <Stack.Screen name="giris" options={{ animation: 'fade' }} />
        <Stack.Screen name="kayit" />
        <Stack.Screen name="sifre" />
        <Stack.Screen name="ses" options={{ animation: 'slide_from_bottom' }} />
      </Stack>
      {phase === 'in' && <IncomingCall />}
      {phase === 'in' && <TakimHazir />}
      {phase === 'in' && <UserSheet />}
      {phase === 'in' && <AppFormSheet />}
      {phase === 'in' && <WelcomeSheet />}
      {phase === 'in' && <PicksSheet />}
      <ImageViewer />
      <HesapGecis />
      {phase === 'in' && <YayinPicker />}
      {phase === 'in' && <AccountGates />}
      {phase === 'in' && <Toast />}
      {phase === 'in' && <Banner />}
      {phase === 'in' && <CountOverlay />}
      {phase === 'in' && inVoice && <InstrHost />}
      <YbKarKatman />
      {phase === 'in' && <LockScreen />}
      {(!fontsOk || phase === 'boot') && (
        <View style={{ position: 'absolute', inset: 0, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator color={C.accent} /></View>
      )}
    </SafeAreaProvider>
  );
}
