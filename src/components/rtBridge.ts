// Oyun sayfası ↔ uygulama köprüsü: sayfaya lobi durumunu ve anlık oyun durumunu (arT) iletir,
// sayfadan gelen hamleyi (arenaMove) ve anlık girdiyi (arenaIn) sunucuya gönderir.
import { useCallback, useEffect, useRef } from 'react';
import { ask, fire, getState, onSocket } from '@/lib/kanka';

export type RtProps = { lobby: any; me: string; height: number; onToast: (m: string) => void };
type Out = (o: unknown) => void;

export function useRtBridge(p: RtProps, out: Out, buzz: (ms: number) => void) {
  const ready = useRef(false), outR = useRef(out), pR = useRef(p);
  useEffect(() => { outR.current = out; pR.current = p; });
  const names = () => { const u = getState().users, o: Record<string, string> = {}; for (const n of p.lobby?.players || []) o[n] = u[n]?.displayName || n; return o; };
  // lobi değişince sayfaya bildir
  useEffect(() => { if (ready.current && p.lobby) outR.current({ t: 'lobby', lobby: p.lobby }); }, [p.lobby]);
  // anlık oyun durumu (saniyede onlarca kez)
  useEffect(() => onSocket('arT', (d: { id: string; g: unknown }) => { if (ready.current && d?.id === pR.current.lobby?.id) outR.current({ t: 'rt', id: d.id, g: d.g }); }), []);
  return useCallback((m: any) => {
    if (!m || !m.t) return;
    const L = pR.current.lobby;
    if (m.t === 'ready') { ready.current = true; outR.current({ t: 'init', me: pR.current.me, names: names(), lobby: L }); }
    else if (m.t === 'move' && L) ask<{ error?: string }>('arenaMove', { id: L.id, mv: m.mv }).then(r => { if (r?.error) { pR.current.onToast(r.error); buzz(30); } outR.current({ t: 'res', k: m.k, r }); });
    else if (m.t === 'in' && L) fire('arenaIn', { id: L.id, ...(m.d || {}) });
    else if (m.t === 'buzz') buzz(m.ms);
    else if (m.t === 'toast' && m.m) pR.current.onToast(m.m);
    else if (m.t === 'err') console.warn('oyun sayfası', m.m);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
}
