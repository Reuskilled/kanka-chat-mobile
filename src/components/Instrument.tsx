// Enstrüman paneli: gitar, piyano, bas, davul, synth. Sesli odadayken çaldığını odadaki herkes duyar (webdeki gibi)
import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { C, F } from '@/lib/theme';
import { fire, useKanka } from '@/lib/kanka';
import { getItem, setItem } from '@/lib/storage';
import { DRUMS, INSTRS, playNote, warmNotes } from '@/lib/instrEngine';
import { Sheet } from './AdminUI';
import { T } from './ui';

const NAMES = ['Do', 'Do#', 'Re', 'Re#', 'Mi', 'Fa', 'Fa#', 'Sol', 'Sol#', 'La', 'La#', 'Si'];
const WHITE = [0, 2, 4, 5, 7, 9, 11];
const KW = 46, KH = 150;

export function InstrumentSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const inVoice = useKanka(s => !!s.myVoice);
  const [ins, setIns] = useState('piyano'), [oct, setOct] = useState(0), [hit, setHit] = useState<number | null>(null);
  useEffect(() => { getItem('kanka-instr').then(v => v && INSTRS.some(x => x[0] === v) && setIns(v)); getItem('kanka-instr-oct').then(v => v && setOct(Math.max(-2, Math.min(2, +v || 0)))); }, []);
  const pick = (k: string) => { setIns(k); setItem('kanka-instr', k); };
  const shift = (d: number) => { const o = Math.max(-2, Math.min(2, oct + d)); setOct(o); setItem('kanka-instr-oct', String(o)); };
  const base = (ins === 'bas' ? 36 : ins === 'gitar' ? 48 : 60) + oct * 12; // hep Do'dan başlar
  const send = (n: number, v = 0.85) => {
    playNote(ins, n, v); // kendin hemen duy
    if (inVoice) fire('instr', { i: ins, n, v });
    setHit(n); setTimeout(() => setHit(h => (h === n ? null : h)), 140);
  };
  // Basar basmaz çalsın (onPressIn); bazı ortamlarda o gelmezse dokunuş bitince (onPress) çal, ikisi birden çalmasın
  const lastIn = useRef(0);
  const keyProps = (n: number) => ({ onPressIn: () => { lastIn.current = Date.now(); send(n); }, onPress: () => { if (Date.now() - lastIn.current > 600) send(n); } });
  useEffect(() => { if (!open) return; const b0 = (ins === 'bas' ? 36 : ins === 'gitar' ? 48 : 60) + oct * 12; warmNotes(ins, ins === 'davul' ? DRUMS.map(d => d[0]) : Array.from({ length: 25 }, (_, k) => b0 + k)); }, [open, ins, oct]);
  const whites: number[] = []; for (let o = 0; o < 2; o++) for (const st of WHITE) whites.push(base + o * 12 + st); whites.push(base + 24);
  return (
    <Sheet open={open} onClose={onClose} title="🎵 Enstrüman">
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {INSTRS.map(([k, t, e]) => (
          <Pressable key={k} accessibilityRole="tab" accessibilityState={{ selected: ins === k }} accessibilityLabel={t} onPress={() => pick(k)}
            style={{ flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: 12, backgroundColor: ins === k ? C.accentSoft : C.card, borderWidth: 1.5, borderColor: ins === k ? C.accent : 'transparent' }}>
            <T style={{ fontSize: 22 }}>{e}</T><T style={{ fontSize: 11.5, fontFamily: F.heavy, color: ins === k ? C.accent : C.muted }}>{t}</T>
          </Pressable>
        ))}
      </View>
      <T style={{ fontSize: 12.5, color: C.muted }}>{inVoice ? 'Çaldığını odadaki herkes duyar.' : 'Sesli bir odaya girince çaldığını odadaki herkes duyar. Şimdilik sadece sen duyarsın.'}</T>
      {ins === 'davul' ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {DRUMS.map(([n, t]) => (
            <Pressable key={n} accessibilityRole="button" accessibilityLabel={t} {...keyProps(n)}
              style={{ width: '23%', aspectRatio: 1, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: hit === n ? C.accent : C.card, borderBottomWidth: 4, borderBottomColor: hit === n ? '#8aa600' : C.lineStrong }}>
              <T style={{ fontFamily: F.black, fontSize: 13.5, color: hit === n ? C.onAccent : C.ink }}>{t}</T>
            </Pressable>
          ))}
        </View>
      ) : (<>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Pressable accessibilityRole="button" accessibilityLabel="Oktav düşür" disabled={oct <= -2} onPress={() => shift(-1)} style={{ width: 40, height: 36, borderRadius: 10, backgroundColor: C.card, alignItems: 'center', justifyContent: 'center', opacity: oct <= -2 ? 0.4 : 1 }}><T style={{ fontFamily: F.black, fontSize: 18 }}>−</T></Pressable>
          <T style={{ fontFamily: F.heavy, color: C.muted }}>Oktav {oct > 0 ? '+' : ''}{oct}</T>
          <Pressable accessibilityRole="button" accessibilityLabel="Oktav yükselt" disabled={oct >= 2} onPress={() => shift(1)} style={{ width: 40, height: 36, borderRadius: 10, backgroundColor: C.card, alignItems: 'center', justifyContent: 'center', opacity: oct >= 2 ? 0.4 : 1 }}><T style={{ fontFamily: F.black, fontSize: 18 }}>+</T></Pressable>
          <T style={{ fontSize: 12, color: C.faint, flex: 1, textAlign: 'right' }}>Kaydırarak iki oktav</T>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 4 }}>
          <View style={{ width: whites.length * KW, height: KH }}>
            {whites.map((n, i) => (
              <Pressable key={n} accessibilityRole="button" accessibilityLabel={NAMES[(n - base + 120) % 12]} {...keyProps(n)}
                style={{ position: 'absolute', left: i * KW, top: 0, width: KW - 3, height: KH, borderRadius: 8, borderTopLeftRadius: 2, borderTopRightRadius: 2, backgroundColor: hit === n ? '#e8ffb0' : '#f6f3ea', borderBottomWidth: 6, borderBottomColor: hit === n ? '#b9d36a' : '#cfc8b4', alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 8 }}>
                <T style={{ fontSize: 11, fontFamily: F.heavy, color: '#6b6b70' }}>{NAMES[(n - base + 120) % 12]}</T>
              </Pressable>
            ))}
            {whites.slice(0, -1).map((n, i) => {
              const st = (n - base + 120) % 12; if (st === 4 || st === 11) return null; // Mi ve Si'den sonra siyah tuş yok
              const b = n + 1;
              return (
                <Pressable key={'b' + b} accessibilityRole="button" accessibilityLabel={NAMES[(b - base + 120) % 12]} {...keyProps(b)}
                  style={{ position: 'absolute', left: (i + 1) * KW - 15, top: 0, width: 28, height: KH * 0.6, borderRadius: 6, borderTopLeftRadius: 1, borderTopRightRadius: 1, backgroundColor: hit === b ? '#8aa600' : '#1b1b20', borderBottomWidth: 5, borderBottomColor: hit === b ? '#5f7300' : '#000', zIndex: 2 }} />
              );
            })}
          </View>
        </ScrollView>
      </>)}
    </Sheet>
  );
}
