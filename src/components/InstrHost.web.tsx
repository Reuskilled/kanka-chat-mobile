// Web önizlemesi: motor doğrudan tarayıcıda çalışır
import { useEffect } from 'react';
import { INSTR_JS, setInstrSink } from '@/lib/instrEngine';

let ready: ((i: string, n: number, v: number) => void) | null = null;
function engine() {
  if (ready) return ready;
  // eslint-disable-next-line no-new-func
  const f = new Function(INSTR_JS + '; return insPlay;') as () => (i: string, n: number, v: number) => void;
  ready = f(); return ready;
}
export function InstrHost() {
  useEffect(() => { setInstrSink((i, n, v) => engine()(i, n, v)); return () => setInstrSink(null); }, []);
  return null;
}
