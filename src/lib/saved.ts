// Kaydedilenler listesi: ekranlar ve mesaj menüsü aynı listeyi okur; sunucu "savedChanged" deyince yenilenir
import { useEffect, useSyncExternalStore } from 'react';
import { onSavedChange, savedList, useReady, type Saved } from './kanka';

let list: Saved[] = [], loaded = false, busy = false;
const subs = new Set<() => void>();
const emit = () => subs.forEach(f => f());
export async function refreshSaved() {
  if (busy) return; busy = true;
  try { const l = await savedList(); if (l) { list = l; loaded = true; emit(); } } catch {} finally { busy = false; }
}
onSavedChange(() => { refreshSaved(); });
const sub = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
export function useSaved() {
  const l = useSyncExternalStore(sub, () => list, () => list);
  const ready = useReady();
  useEffect(() => { if (ready && !loaded) refreshSaved(); }, [ready]);
  return l;
}

// Hatırlatma seçenekleri (yerel saate göre)
export function remindOpts(): [string, number][] {
  const n = new Date(), y = new Date(n); y.setDate(n.getDate() + 1); y.setHours(9, 0, 0, 0);
  const ak = new Date(n); ak.setHours(20, 0, 0, 0);
  return [['20 dakika sonra', Date.now() + 20 * 60e3], ['1 saat sonra', Date.now() + 3600e3], ['3 saat sonra', Date.now() + 3 * 3600e3],
    ...(+ak - +n > 30 * 60e3 ? [['Bu akşam 20:00', +ak] as [string, number]] : []), ['Yarın 09:00', +y], ['1 hafta sonra', Date.now() + 7 * 864e5]];
}
export function remindLabel(t: number) {
  const d = new Date(t), n = new Date(), pad = (x: number) => String(x).padStart(2, '0'), tm = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  if (d.toDateString() === n.toDateString()) return 'bugün ' + tm;
  const y = new Date(n); y.setDate(n.getDate() + 1);
  if (d.toDateString() === y.toDateString()) return 'yarın ' + tm;
  const AY = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
  return `${d.getDate()} ${AY[d.getMonth()]} ${tm}`;
}
