// Telefon (Android/iOS): WebRTC react-native-webrtc'den; ses yönlendirme (hoparlör / kulaklık / Bluetooth) InCallManager ile;
// arka planda ses kesilmesin diye Android ön plan hizmeti (Notifee). Web önizlemesinde rtc.web.ts kullanılır.
import { Platform } from 'react-native';
import { RTCPeerConnection, mediaDevices, MediaStream } from 'react-native-webrtc';
import InCallManager from 'react-native-incall-manager';
import notifee, { AndroidImportance, AndroidForegroundServiceType, EventType } from '@notifee/react-native';

export { RTCPeerConnection, mediaDevices, MediaStream };

// Ön plan hizmeti sesli odadan çıkana kadar açık kalır (görev hiç bitmeyen bir söz döndürür)
let stopFg: (() => void) | null = null;
if (Platform.OS === 'android') notifee.registerForegroundService(() => new Promise<void>(res => { stopFg = res; }));

export async function audioStart(speaker: boolean) {
  try { InCallManager.start({ media: 'audio' }); InCallManager.setForceSpeakerphoneOn(speaker); InCallManager.setKeepScreenOn(false); } catch {}
}
export function audioStop() { try { InCallManager.stop(); } catch {} }
export function setSpeaker(on: boolean) { try { InCallManager.setForceSpeakerphoneOn(on); } catch {} }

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
