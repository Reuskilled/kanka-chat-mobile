// Web önizlemesi (sadece geliştirme/test): tarayıcının kendi WebRTC'si; ses yönlendirme ve arka plan hizmeti yok.
export const RTCPeerConnection = (globalThis as any).RTCPeerConnection;
export const mediaDevices = (globalThis as any).navigator?.mediaDevices;
export const MediaStream = (globalThis as any).MediaStream;

// Tarayıcıda uzak sesin çalması için <audio> öğesi gerekir
const els = new Map<string, HTMLAudioElement>();
export function webPlay(id: string, stream: any) {
  let a = els.get(id);
  if (!a) { a = document.createElement('audio'); a.autoplay = true; document.body.appendChild(a); els.set(id, a); }
  a.srcObject = stream;
}
export function webStop(id: string) { for (const [k, a] of els) if (k === id || k.startsWith(id + ':')) { a.remove(); els.delete(k); } }

export async function audioStart(_speaker: boolean) {}
export function audioStop() {}
export function setSpeaker(_on: boolean) {}
export async function bgStart(_title: string, _muted = false) {}
export async function bgStop() {}

export async function bgUpdate(_muted: boolean) {}
export type BgAction = 'mic' | 'leave';
export const setBgActionHandler = (_fn: (a: BgAction) => void) => {};

export const setRotaHandler = (_fn: (k: boolean) => void) => {};
export const kulaklikVar = () => false;
export type Rota = { id: string; ad: string; tur: string; secili: boolean };
let hop = true;
export async function rotalar(): Promise<Rota[]> { return [{ id: 'hoparlor', ad: 'Hoparlör', tur: 'hoparlor', secili: hop }, { id: 'ahize', ad: 'Telefon (ahize)', tur: 'ahize', secili: !hop }]; }
export function rotaSec(id: string) { hop = id === 'hoparlor'; return hop; }
