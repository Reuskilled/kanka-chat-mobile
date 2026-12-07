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

// Ses yönü (Discord gibi): Bluetooth / kablolu kulaklık bağlanınca ses kendiliğinden ona geçer; hoparlör düğmesinden
// istenen çıkış seçilir (Bluetooth, kulaklık, hoparlör, telefon ahizesi). Zorla hoparlör kulaklığı ezmesin diye
// kulaklık varken (ve kişi telefonu seçmediyse) zorlama yapılmaz.
let tercihHoparlor = true, kulaklik = false;
let disSecim: string | null = null; // null: otomatik (kulaklık varsa o) · 'dahili': kulaklık olsa da telefon · başka: seçilen cihaz
let andDurum: { list: string[]; sec: string } = { list: [], sec: '' };
function rotaUygula() {
  try {
    if (disSecim === 'dahili' || !kulaklik) {
      if (Platform.OS === 'ios') KankaCall?.rotaSec?.(null);
      InCallManager.setForceSpeakerphoneOn(tercihHoparlor); // true: hoparlör · false: ahize
    } else {
      InCallManager.setForceSpeakerphoneOn(null as any); // zorlama yok: sistem kulaklığı seçer
      if (disSecim && Platform.OS === 'ios' && !disSecim.startsWith('cikis:')) KankaCall?.rotaSec?.(disSecim);
      if (disSecim && Platform.OS === 'android') InCallManager.chooseAudioRoute(disSecim).catch(() => {});
    }
  } catch {}
}
function kulaklikDegisti(k: boolean) { if (k === kulaklik) return; kulaklik = k; disSecim = null; rotaUygula(); onRota?.(k); }

export type Rota = { id: string; ad: string; tur: string; secili: boolean };
const AND_AD: Record<string, [string, string]> = { BLUETOOTH: ['Bluetooth', 'bt'], WIRED_HEADSET: ['Kablolu kulaklık', 'kablolu'], SPEAKER_PHONE: ['Hoparlör', 'hoparlor'], EARPIECE: ['Telefon (ahize)', 'ahize'] };
function andOku(d: { availableAudioDeviceList?: string; selectedAudioDevice?: string } | null) {
  let list: string[] = []; try { list = JSON.parse(d?.availableAudioDeviceList || '[]'); } catch {}
  andDurum = { list, sec: d?.selectedAudioDevice || '' };
}
// Seçilebilecek ses çıkışları ve şu an seçili olan
export async function rotalar(): Promise<Rota[]> {
  if (Platform.OS === 'android') {
    try { const r = await InCallManager.chooseAudioRoute('SORGU'); if (r) andOku(r); } catch {} // bilinmeyen ad: hiçbir şeyi değiştirmez, durumu döner
    const ids = ['BLUETOOTH', 'WIRED_HEADSET', 'SPEAKER_PHONE', 'EARPIECE'].filter(x => andDurum.list.includes(x) || x === 'SPEAKER_PHONE');
    return ids.map(id => ({ id, ad: AND_AD[id][0], tur: AND_AD[id][1], secili: andDurum.sec === id }));
  }
  let r: { dis: { id: string; ad: string; tur: string }[]; secili: string } = { dis: [], secili: tercihHoparlor ? 'hoparlor' : 'ahize' };
  try { r = KankaCall?.rotalar?.() || r; } catch {}
  return [...r.dis.map(x => ({ ...x, secili: r.secili === x.id })), { id: 'hoparlor', ad: 'Hoparlör', tur: 'hoparlor', secili: r.secili === 'hoparlor' }, { id: 'ahize', ad: 'Telefon (ahize)', tur: 'ahize', secili: r.secili === 'ahize' }];
}
export function rotaSec(id: string) {
  if (id === 'hoparlor' || id === 'SPEAKER_PHONE') { tercihHoparlor = true; disSecim = 'dahili'; }
  else if (id === 'ahize' || id === 'EARPIECE') { tercihHoparlor = false; disSecim = 'dahili'; }
  else disSecim = id;
  rotaUygula();
  return tercihHoparlor;
}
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
  tercihHoparlor = speaker; disSecim = null;
  await btIzni();
  if (!dinleyici) {
    if (Platform.OS === 'android') { // InCallManager haber verir (başlarken de bir kez)
      dinleyici = DeviceEventEmitter.addListener('onAudioDeviceChanged', (d: { availableAudioDeviceList?: string; selectedAudioDevice?: string }) => {
        andOku(d);
        kulaklikDegisti(andDurum.list.includes('BLUETOOTH') || andDurum.list.includes('WIRED_HEADSET'));
      });
    } else if (KankaCall?.addListener) dinleyici = KankaCall.addListener('rota', e => kulaklikDegisti(!!e?.kulaklik));
  }
  try { InCallManager.start({ media: 'audio' }); InCallManager.setKeepScreenOn(false); } catch {}
  if (Platform.OS === 'ios') { try { kulaklik = !!KankaCall?.kulaklik?.(); } catch {} }
  rotaUygula();
}
export function audioStop() { try { InCallManager.stop(); } catch {} dinleyici?.remove(); dinleyici = null; kulaklik = false; disSecim = null; }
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
