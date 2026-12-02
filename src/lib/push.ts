// Telefon bildirimleri: sunucu Android'e FCM, iPhone'a doğrudan APNs ile gönderir (kanka-chat server.js: nativePush).
// Uygulama cihaz jetonunu 'pushNative' ile kaydeder; bildirime basınca ilgili sohbet açılır.
import { AppState, Platform } from 'react-native';
import { router } from 'expo-router';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { ask, fire, getState } from './kanka';

// Uygulama açıkken telefon bildirimi gösterme: sunucu zaten göndermiyor, gelse de uygulama içinde görünüyor
// (Bildirim testi hariç: "Bildirimleri test et"e basınca test bildirimi uygulama açıkken de görünsün)
Notifications.setNotificationHandler({
  handleNotification: async n => {
    const d = (n.request.content.data as any) || (n.request.trigger as any)?.payload || {};
    const test = d?.tag === 'test';
    return { shouldShowBanner: test, shouldShowList: test, shouldPlaySound: test, shouldSetBadge: false };
  },
});

let registered: string | null = null;
// Jetonu sunucuya kaydet: aynı jeton için aynı anda tek istek, hata olursa 10 dk tekrar denenmez
let inFlight: string | null = null; const failedAt: Record<string, number> = {};
async function register(token: string) {
  if (inFlight === token || Date.now() - (failedAt[token] || 0) < 600e3) return;
  inFlight = token;
  try {
    // iPhone: geliştirme derlemesi APNs deneme ortamına, TestFlight/App Store derlemesi yayın ortamına kayıtlıdır
    const r = await ask<{ error?: string }>('pushNative', { token, platform: Platform.OS === 'ios' ? 'ios' : 'android', ...(Platform.OS === 'ios' ? { sandbox: __DEV__ } : {}) });
    if (!r?.error) registered = token; else if (!/Bağlantı yok/.test(r.error)) failedAt[token] = Date.now();
  } finally { inFlight = null; }
}
export async function setupPush(askUser = true): Promise<'acik' | 'kapali' | 'yok'> {
  if (Platform.OS === 'web') return 'yok';
  try {
    if (Platform.OS === 'android') {
      // Kanal adları sunucunun gönderdiğiyle aynı olmalı (mesajlar / sosyal / aramalar)
      await Notifications.setNotificationChannelAsync('mesajlar', { name: 'Mesajlar', importance: AndroidImportance.HIGH, lightColor: '#D4FF00', vibrationPattern: [0, 180, 120, 180] });
      await Notifications.setNotificationChannelAsync('sosyal', { name: 'Arkadaşlık ve bahsetmeler', importance: AndroidImportance.DEFAULT });
      await Notifications.setNotificationChannelAsync('aramalar', { name: 'Aramalar', importance: AndroidImportance.MAX, vibrationPattern: [0, 600, 400, 600] });
    }
    let st = await Notifications.getPermissionsAsync();
    if (!st.granted && st.canAskAgain && askUser) st = await Notifications.requestPermissionsAsync();
    if (!st.granted) return 'kapali';
    const t = await Notifications.getDevicePushTokenAsync();
    const token = typeof t.data === 'string' ? t.data : '';
    if (!token) return 'yok';
    if (registered !== token) await register(token);
    return 'acik';
  } catch (e) { console.warn('bildirim', e); return 'yok'; }
}

export async function stopPush() {
  if (!registered) return;
  fire('pushNativeOff', { token: registered }); registered = null;
}

// iPhone'da sunucunun ek verisi bildirimin tam yükünde (trigger.payload) durur; Android'de content.data'da
function dataOf(r: Notifications.NotificationResponse): Record<string, unknown> | undefined {
  const req = r.notification.request;
  const d = req.content.data as Record<string, unknown> | null;
  if (d && Object.keys(d).length) return d;
  return ((req.trigger as any)?.payload as Record<string, unknown>) || undefined;
}
// Bildirime basıldı: sohbeti aç; arama bildirimiyse doğrudan aramaya katıl (uygulama kapalıyken basıldıysa giriş bitince)
function openFrom(data: Record<string, unknown> | undefined) {
  const ch = typeof data?.ch === 'string' ? data.ch : null;
  if (!ch) return;
  const call = data?.call === '1' || data?.call === true;
  const go = async () => {
    router.push({ pathname: '/kanal/[id]', params: { id: ch } });
    if (!call || getState().myVoice) return;
    const { joinCallFromPush } = await import('./voice');
    joinCallFromPush(ch);
  };
  if (getState().phase === 'in') go(); else { const t = setInterval(() => { if (getState().phase === 'in') { clearInterval(t); setTimeout(go, 300); } }, 300); setTimeout(() => clearInterval(t), 20000); }
}
export function listenPush() {
  if (Platform.OS === 'web') return () => {};
  const sub = Notifications.addNotificationResponseReceivedListener(r => openFrom(dataOf(r)));
  Notifications.getLastNotificationResponseAsync().then(r => { if (r) openFrom(dataOf(r)); }).catch(() => {});
  // Jeton değişirse (Android bazen yeniler) yeniden kaydet
  // iPhone'da getDevicePushTokenAsync her çağrıldığında bu dinleyici de tetikleniyor: eskiden kayıt yeniden başlıyor,
  // o da yine jeton isteyip dinleyiciyi tetikliyordu (saniyede onlarca 'pushNative', sunucu bağlantıyı kesiyordu).
  // Artık sadece jeton gerçekten değiştiyse, gelen jetonla doğrudan kayıt yapılır.
  const tsub = Notifications.addPushTokenListener(t => { const tok = typeof t?.data === 'string' ? t.data : ''; if (tok && tok !== registered) register(tok); });
  const asub = AppState.addEventListener('change', s => { if (s === 'active') Notifications.dismissAllNotificationsAsync().catch(() => {}); });
  return () => { sub.remove(); tsub.remove(); asub.remove(); };
}

// Bildirim sorun gidericisi: zincirin her halkasını sırayla dener, ilk kopan yeri söyler.
// 1) telefonun izni  2) Apple/Google'dan cihaz kodu  3) sunucuya kayıt + sunucuda APNs/FCM anahtarı  4) test gönderimi
export type PushAdim = { ad: string; ok: boolean; not: string };
export async function diagnosePush(): Promise<PushAdim[]> {
  const out: PushAdim[] = [], ios = Platform.OS === 'ios', servis = ios ? 'Apple (APNs)' : 'Google (FCM)';
  if (Platform.OS === 'web') return [{ ad: 'Telefon', ok: false, not: 'Bu test sadece telefon uygulamasında çalışır.' }];
  let st = await Notifications.getPermissionsAsync().catch(() => null);
  if (st && !st.granted && st.canAskAgain) st = await Notifications.requestPermissionsAsync().catch(() => st);
  out.push({ ad: 'Bildirim izni', ok: !!st?.granted, not: st?.granted ? 'Açık' : ios ? 'Kapalı. Ayarlar › Bildirimler › Kanka Chat › Bildirimlere İzin Ver.' : 'Kapalı. Ayarlar › Uygulamalar › Kanka Chat › Bildirimler.' });
  if (!st?.granted) return out;
  let token = '';
  try { const t = await Notifications.getDevicePushTokenAsync(); token = typeof t.data === 'string' ? t.data : ''; }
  catch (e: any) { out.push({ ad: 'Cihaz kodu', ok: false, not: `${servis} cihaz kodu vermedi: ${String(e?.message || e).slice(0, 140)}` }); return out; }
  out.push({ ad: 'Cihaz kodu', ok: !!token, not: token ? `${servis} kodu alındı (…${token.slice(-6)})` : `${servis} boş kod döndü` });
  if (!token) return out;
  const r = await ask<{ ok?: boolean; error?: string; hazir?: boolean }>('pushNative', { token, platform: ios ? 'ios' : 'android', ...(ios ? { sandbox: __DEV__ } : {}) });
  if (r?.ok) registered = token;
  out.push({ ad: 'Sunucuya kayıt', ok: !!r?.ok, not: r?.ok ? 'Bu telefon hesabına kayıtlı' : r?.error || 'Sunucu cevap vermedi' });
  if (!r?.ok) return out;
  out.push({ ad: 'Sunucunun bildirim anahtarı', ok: !!r.hazir, not: r.hazir ? `Sunucuda ${ios ? 'APNs' : 'Firebase'} anahtarı var` : `Sunucuda ${ios ? 'APNs anahtarı' : 'Firebase hizmet hesabı'} ayarlı değil: sunucu telefonlara bildirim gönderemez. Webde Yönetim paneli › Mobil bildirimler'den eklenmeli.` });
  if (!r.hazir) return out;
  const t0 = Date.now();
  const x = await ask<{ ok?: boolean; error?: string; apns?: number; fcm?: number; hata?: number; sonHata?: { at: number; p: string; msg: string } | null }>('pushNativeTest', null);
  const taze = x?.sonHata && x.sonHata.at >= t0 - 2000 ? x.sonHata : null;
  out.push({ ad: 'Test bildirimi', ok: !!x?.ok && !taze, not: x?.error ? x.error : taze ? `${servis} reddetti: ${taze.msg}` : 'Gönderildi. Birkaç saniye içinde "Bildirimler çalışıyor 🎉" gelmeli. Gelmediyse telefonun Odak/Rahatsız Etmeyin modunu kontrol et.' });
  return out;
}
