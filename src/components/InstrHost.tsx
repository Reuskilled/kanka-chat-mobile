// Telefonda enstrüman sesleri: nota ilk çalındığında hesaplanıp önbelleğe yazılır, sonra expo-audio ile çalınır
// (uygulamanın ses oturumunu kullanır; sesli odadaki mikrofonu kesmez)
import { useEffect } from 'react';
import { createAudioPlayer } from 'expo-audio';
import { File, Paths } from 'expo-file-system';
import { setInstrSink, setInstrWarmer } from '@/lib/instrEngine';
import { noteWav } from '@/lib/instrSynth';
import { ensureAudioMode } from '@/lib/audioMode';

const cache = new Map<string, string>();
function uriOf(i: string, n: number) {
  const k = `${i}-${n}`; const hit = cache.get(k); if (hit) return hit;
  const f = new File(Paths.cache, `kanka-nota-v1-${k}.wav`);
  if (!f.exists) { f.create({ overwrite: true }); f.write(noteWav(i, n)); }
  cache.set(k, f.uri); return f.uri;
}
function play(i: string, n: number, v: number) {
  try {
    const p = createAudioPlayer({ uri: uriOf(i, n) }); p.volume = Math.max(0.1, Math.min(1, v)); p.play();
    setTimeout(() => { try { p.remove(); } catch {} }, 3200);
  } catch (e) { console.warn('nota', e); }
}
export function InstrHost() {
  useEffect(() => {
    ensureAudioMode(); setInstrSink(play);
    let q: [string, number][] = [], t: ReturnType<typeof setTimeout> | null = null;
    const step = () => { const x = q.shift(); if (!x) { t = null; return; } try { uriOf(x[0], x[1]); } catch {} t = setTimeout(step, 30); };
    setInstrWarmer((i, ns) => { q = ns.map(n => [i, n] as [string, number]); if (!t) t = setTimeout(step, 30); });
    return () => { setInstrSink(null); setInstrWarmer(null); if (t) clearTimeout(t); };
  }, []);
  return null;
}
