// Telefon (Android/iOS): WebRTC react-native-webrtc'den; ses yönlendirme (hoparlör / kulaklık / Bluetooth) InCallManager ile;
// arka planda ses kesilmesin diye Android ön plan hizmeti (Notifee). Web önizlemesinde rtc.web.ts kullanılır.
import { DeviceEventEmitter, PermissionsAndroid, Platform } from 'react-native';
import { RTCPeerConnection, mediaDevices, MediaStream } from 'react-native-webrtc';
import InCallManager from 'react-native-incall-manager';
import { KankaCall } from '../../modules/kanka-call';
import notifee, { AndroidImportance, AndroidForegroundServiceType, EventType } from '@notifee/react-native';

export { RTCPeerConnection, mediaDevices, MediaStream };

// Ön plan hizmeti sesli odadan çıkana kadar açık kalır (görev hiç bitmeyen bir söz döndürür)
let stopFg: (() => void) | null = null;
if (Platform.OS === 'android') notifee.registerForegroundService(() => new Promise<void>(res => { stopFg = res; }));

// Ses yönü: Bluetooth / kablolu kulaklık bağlıysa ses ONLARA gider (Discord gibi), değilse hoparlör ya da ahize (seçime göre).
// Eskiden hoparlör her zaman zorlanıyordu; zorla hoparlör bağlı Bluetooth kulaklığı da eziyordu.
let tercihHoparlor = true, kulaklik = false;
function rotaUygula() {
  // null: zorlama yok, sistem seçer (kulaklık önce gelir); true: hoparlör; false: ahize
  try { InCallManager.setForceSpeakerphoneOn(kulaklik ? (null as any) : tercihHoparlor); } catch {}
}
function kulaklikDegisti(k: boolean) { if (k === kulaklik) return; kulaklik = k; rotaUygula(); onRota?.(k); }
// Android 12+: Bluetooth kulaklığı görmek için "Yakındaki cihazlar" izni gerekir (yoksa InCallManager Bluetooth'u hiç başlatmaz)
async function btIzni() {
  if (Platform.OS !== 'android' || Number(Platform.Version) < 31) return;
  try {
    const p = PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT;
    if (!(await PermissionsAndroid.check(p))) await PermissionsAndroid.request(p, { title: 'Bluetooth kulaklık', message: 'Seste Bluetooth kulaklığını kullanabilmek için Kanka\'nın yakındaki cihazlara bağlanmasına izin ver.', buttonPositive: 'İzin ver', buttonNegative: 'Şimdi değil' });
  } catch {}
}
let dinleyici: { remove: () => void } | null = null;
let onRota: ((kulaklik: boolean) => void) | null = null;
export const setRotaHandler = (fn: (k: boolean) => void) => { onRota = fn; };
export const kulaklikVar = () => kulaklik;
export async function audioStart(speaker: boolean) {
  tercihHoparlor = speaker;
  await btIzni();
  if (!dinleyici) {
    if (Platform.OS === 'android') { // InCallManager haber verir (başlarken de bir kez)
      dinleyici = DeviceEventEmitter.addListener('onAudioDeviceChanged', (d: { availableAudioDeviceList?: string }) => {
        let list: string[] = []; try { list = JSON.parse(d?.availableAudioDeviceList || '[]'); } catch {}
        kulaklikDegisti(list.includes('BLUETOOTH') || list.includes('WIRED_HEADSET'));
      });
    } else if (KankaCall?.addListener) dinleyici = KankaCall.addListener('rota', e => kulaklikDegisti(!!e?.kulaklik));
  }
  try { InCallManager.start({ media: 'audio' }); InCallManager.setKeepScreenOn(false); } catch {}
  if (Platform.OS === 'ios') { try { kulaklik = !!KankaCall?.kulaklik?.(); } catch {} }
  rotaUygula();
}
export function audioStop() { try { InCallManager.stop(); } catch {} dinleyici?.remove(); dinleyici = null; kulaklik = false; }
export function setSpeaker(on: boolean) { tercihHoparlor = on; rotaUygula(); }

// Bildirimdeki düğmeler (uygulama arka plandayken de): mikrofonu aç/kapat, sesli odadan ayrıl
let bgTitle = '', bgOn = false;
export type BgAction = 'mic' | 'leave';
let onBgAction: ((a: BgAction) => void) | null = null;
export const setBgActionHandler = (fn: (a: BgAction) => void) => { onBgAction = fn; };
if (Platform.OS === 'android') {
  const h = ({ type, detail }: { type: EventType; detail: { pressAction?: { id?: string } } }) => {
    const id = detail?.pressAction?.id; if (type === EventType.ACTION_PRESS && (id === 'mic' || id === 'leave')) onBgAction?.(id);
  };
  notifee.onForegroundEvent(h);
  notifee.onBackgroundEvent(async e => h(e as any));
}
async function bgShow(muted: boolean) {
  const channelId = await notifee.createChannel({ id: 'ses', name: 'Sesli oda', importance: AndroidImportance.LOW });
  await notifee.displayNotification({
    id: 'kanka-ses', title: bgTitle, body: muted ? '🔇 Mikrofonun kapalı · dokun, geri dön' : '🎙️ Sesli odadasın · dokun, geri dön',
    android: { channelId, asForegroundService: true, ongoing: true, onlyAlertOnce: true, smallIcon: 'ic_stat_kanka', color: '#D4FF00', colorized: false,
      foregroundServiceTypes: [AndroidForegroundServiceType.FOREGROUND_SERVICE_TYPE_MICROPHONE], pressAction: { id: 'default', launchActivity: 'default' },
      actions: [{ title: muted ? 'Mikrofonu aç' : 'Sustur', pressAction: { id: 'mic' } }, { title: 'Ayrıl', pressAction: { id: 'leave' } }] },
  });
}
export async function bgStart(title: string, muted = false) {
  if (Platform.OS !== 'android') return;
  try { await notifee.requestPermission(); bgTitle = title; bgOn = true; await bgShow(muted); } catch (e) { console.warn('arka plan sesi', e); }
}
// Mikrofon değişince bildirimdeki yazı ve düğme de değişsin
export async function bgUpdate(muted: boolean) {
  if (Platform.OS !== 'android' || !bgOn) return;
  try { await bgShow(muted); } catch {}
}
export async function bgStop() {
  if (Platform.OS !== 'android') return;
  bgOn = false;
  try { stopFg?.(); stopFg = null; await notifee.stopForegroundService(); await notifee.cancelNotification('kanka-ses'); } catch {}
}

// Telefonda uzak ses kendiliğinden çalar; bu ikisi sadece web önizlemesinde iş yapar
export function webPlay(_id: string, _stream: unknown) {}
export function webStop(_id: string) {}
