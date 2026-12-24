// Yılbaşı teması (23 Aralık - 4 Ocak arası kendiliğinden, web: ybMevsim / ybAcik / ybKar). Kar sürekli yağmaz: açılışta 14 sn,
// açık sohbete "mutlu / iyi yıllar" gelince 8 sn (dakikada bir), tema açılınca 10 sn. Kapatma: sunucu listesindeki ağaç ya da Profil.
import { useSyncExternalStore } from 'react';
import { AccessibilityInfo, AppState } from 'react-native';
import { getItem, setItem } from './storage';

const KEY = 'kanka-yb-kapali';
export const ybMevsim = (d = new Date()) => { const a = d.getMonth(), g = d.getDate(); return (a === 11 && g >= 23) || (a === 0 && g <= 4); };

// kar: 0 = yok; artan sayı = yeni yağış, karSn = süresi. az: "hareketi azalt" açık (kar ve animasyon yok)
type S = { mevsim: boolean; kapali: boolean; hazir: boolean; az: boolean; kar: number; karSn: number };
let st: S = { mevsim: ybMevsim(), kapali: false, hazir: false, az: false, kar: 0, karSn: 0 };
const subs = new Set<() => void>();
const set = (p: Partial<S>) => { st = { ...st, ...p }; subs.forEach(f => f()); };
export const useYb = <T,>(pick: (s: S) => T) => useSyncExternalStore(cb => { subs.add(cb); return () => { subs.delete(cb); }; }, () => pick(st), () => pick(st));
const acik = (s: S) => s.hazir && s.mevsim && !s.kapali;
export const ybAcik = () => acik(st);
export const useYbAcik = () => useYb(acik);

let no = 0, son = 0;
export function ybKar(sn = 14) {
  if (!ybAcik() || st.az || st.kar || AppState.currentState === 'background') return;
  set({ kar: ++no, karSn: sn });
}
export const ybKarBitti = () => set({ kar: 0 });
export function ybMesaj(t?: string | null) {
  if (t && Date.now() - son > 60e3 && /(mutlu|iyi|güzel) (yıl|sene)lar|mutlu noel/i.test(t)) { son = Date.now(); ybKar(8); }
}
export function ybAyarla(on: boolean) {
  setItem(KEY, on ? null : '1'); set({ kapali: !on, kar: 0 });
  if (on) ybKar(10);
}

let wired = false;
export async function wireYb() {
  if (wired) return; wired = true;
  const mevsim = () => { const m = ybMevsim(); if (m !== st.mevsim) set({ mevsim: m, ...(m ? {} : { kar: 0 }) }); };
  AppState.addEventListener('change', s => { if (s === 'active') mevsim(); else if (s === 'background' && st.kar) set({ kar: 0 }); });
  setInterval(mevsim, 600e3);
  AccessibilityInfo.addEventListener('reduceMotionChanged', az => set({ az, ...(az ? { kar: 0 } : {}) }));
  const [k, az] = await Promise.all([getItem(KEY), AccessibilityInfo.isReduceMotionEnabled().catch(() => false)]);
  set({ kapali: k === '1', az, hazir: true });
  setTimeout(() => ybKar(), 1500);
}
