// Uygulama sesleri (arama, yayın, mikrofon). Dosyalar scripts/sesler.py ile üretilir; web sürümüyle aynı melodiler.
import { createAudioPlayer, type AudioPlayer } from 'expo-audio';
import { getItem, setItem } from './storage';

const F = {
  join: require('../../assets/sesler/join.wav'), leave: require('../../assets/sesler/leave.wav'),
  mute: require('../../assets/sesler/mute.wav'), unmute: require('../../assets/sesler/unmute.wav'),
  deafen: require('../../assets/sesler/deafen.wav'), undeafen: require('../../assets/sesler/undeafen.wav'),
  live: require('../../assets/sesler/live.wav'), liveEnd: require('../../assets/sesler/liveEnd.wav'),
  camOn: require('../../assets/sesler/camOn.wav'), camOff: require('../../assets/sesler/camOff.wav'),
  callOk: require('../../assets/sesler/callOk.wav'), callEnd: require('../../assets/sesler/callEnd.wav'),
};
export type Snd = keyof typeof F;
export const ZIL = {
  kanka: { ad: 'Kanka', ring: require('../../assets/sesler/zil-kanka.wav'), out: require('../../assets/sesler/bekle-kanka.wav'), gap: 2000, ogap: 3000 },
  pop: { ad: 'Pop', ring: require('../../assets/sesler/zil-pop.wav'), out: require('../../assets/sesler/bekle-pop.wav'), gap: 1800, ogap: 2800 },
  retro: { ad: 'Retro', ring: require('../../assets/sesler/zil-retro.wav'), out: require('../../assets/sesler/bekle-retro.wav'), gap: 1600, ogap: 2600 },
  klasik: { ad: 'Klasik', ring: require('../../assets/sesler/zil-klasik.wav'), out: require('../../assets/sesler/bekle-klasik.wav'), gap: 1600, ogap: 4000 },
} as const;
export type ZilId = keyof typeof ZIL;

let zil: ZilId = 'kanka';
getItem('kanka-zil').then(v => { if (v && v in ZIL) zil = v as ZilId; });
export const getZil = () => zil;
export function setZil(z: ZilId) { zil = z; setItem('kanka-zil', z === 'kanka' ? null : z); }

// Mesaj/etiket bildirim sesi (web: Ayarlar › Ses ve görüntü › Mesaj bildirim sesi). Uygulama açıkken üstte bildirim kartı çıkınca çalar;
// uygulama kapalıyken telefonun kendi bildirim sesi çalar.
const S = (k: string) => ({
  kanka: [require('../../assets/sesler/bildirim-kanka-msg.wav'), require('../../assets/sesler/bildirim-kanka-ment.wav')],
  damla: [require('../../assets/sesler/bildirim-damla-msg.wav'), require('../../assets/sesler/bildirim-damla-ment.wav')],
  pop: [require('../../assets/sesler/bildirim-pop-msg.wav'), require('../../assets/sesler/bildirim-pop-ment.wav')],
  zil: [require('../../assets/sesler/bildirim-zil-msg.wav'), require('../../assets/sesler/bildirim-zil-ment.wav')],
  retro: [require('../../assets/sesler/bildirim-retro-msg.wav'), require('../../assets/sesler/bildirim-retro-ment.wav')],
  sade: [require('../../assets/sesler/bildirim-sade-msg.wav'), require('../../assets/sesler/bildirim-sade-ment.wav')],
} as Record<string, [number, number]>)[k];
export const BILDIRIM = { kanka: 'Kanka', damla: 'Damla', pop: 'Pop', zil: 'Çan', retro: 'Retro', sade: 'Sade (eski)', kapali: 'Kapalı' } as const;
export type BildirimId = keyof typeof BILDIRIM;
export const BSES = { 45: 'Kısık', 70: 'Orta', 100: 'Yüksek' } as const;
let bil: BildirimId = 'kanka', bses = 100;
getItem('kanka-bildirim').then(v => { if (v && v in BILDIRIM) bil = v as BildirimId; });
getItem('kanka-bses').then(v => { const n = parseInt(v || ''); if (n in BSES) bses = n; });
export const getBildirim = () => bil;
export const getBSes = () => bses;
export function setBildirim(b: BildirimId) { bil = b; setItem('kanka-bildirim', b === 'kanka' ? null : b); }
export function setBSes(v: number) { bses = v; setItem('kanka-bses', v === 100 ? null : String(v)); }
export function playNotif(kind: 'msg' | 'mention' = 'mention', b: BildirimId = bil) { const f = S(b); if (f) play(f[kind === 'msg' ? 0 : 1], bses / 100); }

function play(src: number, vol = 1) {
  try { const p = createAudioPlayer(src); p.volume = vol; p.play(); setTimeout(() => { try { p.remove(); } catch {} }, 4000); } catch {}
}
export const playSound = (k: Snd) => play(F[k], .8);

// Tekrarlayan sesler: gelen arama zili ve arayanın bekleme sesi
let loopT: ReturnType<typeof setInterval> | null = null, loopKind: 'ring' | 'out' | null = null;
export function loopStart(kind: 'ring' | 'out', z: ZilId = zil) {
  loopStop();
  const s = ZIL[z]; const src = kind === 'ring' ? s.ring : s.out; const gap = kind === 'ring' ? s.gap : s.ogap;
  loopKind = kind; play(src); loopT = setInterval(() => play(src), gap);
}
export function loopStop(kind?: 'ring' | 'out') { if (kind && loopKind !== kind) return; if (loopT) clearInterval(loopT); loopT = null; loopKind = null; }
export const loopOn = (kind: 'ring' | 'out') => loopKind === kind;
// Ayarlarda dinleme
export const preview = (kind: 'ring' | 'out', z: ZilId) => play(kind === 'ring' ? ZIL[z].ring : ZIL[z].out);
export type { AudioPlayer };
