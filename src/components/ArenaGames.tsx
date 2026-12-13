// Arena: sıra tabanlı oyunların telefondaki çizimi. Oyun durumu sunucuda; burada sadece görünüm ve hamle.
import { useState } from 'react';
import { Pressable, ScrollView, TextInput, View, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { C, F } from '@/lib/theme';
import { displayName } from '@/lib/kanka';
import { T, Button } from './ui';
import { Avatar } from './Avatar';

export type Move = (mv: Record<string, unknown>) => void;
const who = (p: string, me: string) => (p === me ? 'Sen' : displayName(p));
type G = Record<string, any>;

// ---------- Ortak ----------
function Seats({ ps, me, turn, extra }: { ps: string[]; me: string; turn?: string; extra?: (p: string) => string }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 2 }}>
      {ps.map(p => (
        <View key={p} accessibilityLabel={`${displayName(p)}${p === turn ? ', sıra onda' : ''}${extra ? ', ' + extra(p) : ''}`}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 14, backgroundColor: p === turn ? C.accentSoft : C.card, borderWidth: 1.5, borderColor: p === turn ? C.accent : 'transparent' }}>
          <Avatar name={p} size={28} />
          <View>
            <T numberOfLines={1} style={{ fontFamily: F.heavy, fontSize: 13, maxWidth: 110 }}>{p === me ? 'Sen' : displayName(p)}</T>
            {!!extra && <T style={{ fontSize: 11.5, color: C.muted }}>{extra(p)}</T>}
          </View>
        </View>
      ))}
    </ScrollView>
  );
}
const TurnLine = ({ mine, who }: { mine: boolean; who?: string }) => (
  <T accessibilityLiveRegion="polite" style={{ textAlign: 'center', fontFamily: F.black, fontSize: 16, color: mine ? C.accent : C.muted }}>{mine ? 'Sıra sende' : who ? `${displayName(who)} oynuyor…` : ''}</T>
);

// ---------- Pişti ----------
const SUIT: Record<string, [string, string]> = { S: ['♠', 'maça'], H: ['♥', 'kupa'], D: ['♦', 'karo'], C: ['♣', 'sinek'] };
const RANK_TR: Record<string, string> = { A: 'as', J: 'vale', Q: 'kız', K: 'papaz' };
const cardName = (c: string) => { const r = c.slice(0, -1), s = SUIT[c.slice(-1)]; return `${s?.[1] || ''} ${RANK_TR[r] || r}`; };
export function PlayingCard({ c, w = 58, onPress, dim, back }: { c?: string | null; w?: number; onPress?: () => void; dim?: boolean; back?: boolean }) {
  const h = Math.round(w * 1.42);
  if (back || !c) return <View style={{ width: w, height: h, borderRadius: 8, backgroundColor: '#1e293b', borderWidth: 2, borderColor: '#334155', alignItems: 'center', justifyContent: 'center' }}><T style={{ color: '#475569', fontFamily: F.black, fontSize: w * 0.35 }}>K</T></View>;
  const r = c.slice(0, -1), s = c.slice(-1), red = s === 'H' || s === 'D', col = red ? '#dc2626' : '#111827';
  return (
    <Pressable accessibilityRole={onPress ? 'button' : 'image'} accessibilityLabel={cardName(c)} onPress={onPress} disabled={!onPress}
      style={({ pressed }) => ({ width: w, height: h, borderRadius: 8, backgroundColor: '#fafafa', padding: 4, opacity: dim ? 0.45 : 1, transform: [{ translateY: pressed ? -6 : 0 }], shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 4, elevation: 3 })}>
      <T style={{ color: col, fontFamily: F.black, fontSize: w * 0.28, lineHeight: w * 0.32 }}>{r}</T>
      <T style={{ color: col, fontSize: w * 0.24, lineHeight: w * 0.28 }}>{SUIT[s]?.[0]}</T>
      <T style={{ position: 'absolute', right: 5, bottom: 2, color: col, fontSize: w * 0.5 }}>{SUIT[s]?.[0]}</T>
    </Pressable>
  );
}
export function Pisti({ g, ps, me, move }: { g: G; ps: string[]; me: string; move: Move }) {
  const mine = g.turn === me && !!g.hand;
  const ev = g.ev ? (g.ev.pisti ? `${who(g.ev.by, me)} PİŞTİ yaptı! +${g.ev.pisti}` : g.ev.cap ? `${who(g.ev.by, me)} masayı topladı` : '') : '';
  return (
    <View style={{ gap: 14 }}>
      <Seats ps={ps} me={me} turn={g.turn} extra={p => `${g.score?.[p] ?? 0} puan · ${g.caps?.[p] ?? 0} kart`} />
      <View style={{ alignItems: 'center', gap: 8, paddingVertical: 14, borderRadius: 20, backgroundColor: '#0f3d26' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 18 }}>
          <View style={{ alignItems: 'center', gap: 4 }}><PlayingCard back w={50} /><T style={{ fontSize: 11.5, color: '#bbf7d0' }}>Deste {g.deck}</T></View>
          <View style={{ width: 90, height: 100, alignItems: 'center', justifyContent: 'center' }}>
            {g.under && <View style={{ position: 'absolute', transform: [{ rotate: '-8deg' }] }}><PlayingCard c={g.under} w={64} /></View>}
            {g.top ? <View style={{ transform: [{ rotate: '4deg' }] }}><PlayingCard c={g.top} w={64} /></View> : <T style={{ color: '#86efac', fontSize: 13 }}>Masa boş</T>}
          </View>
          <T style={{ fontSize: 12, color: '#bbf7d0', width: 50 }}>{g.tableN} kart masada</T>
        </View>
        {!!ev && <T accessibilityLiveRegion="polite" style={{ color: '#fde047', fontFamily: F.black }}>{ev}</T>}
      </View>
      <TurnLine mine={mine} who={g.turn} />
      {g.hand ? (
        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 10 }}>
          {g.hand.map((c: string) => <PlayingCard key={c} c={c} w={72} dim={!mine} onPress={mine ? () => move({ card: c }) : undefined} />)}
        </View>
      ) : <T style={{ textAlign: 'center', color: C.muted }}>İzliyorsun</T>}
      <T style={{ fontSize: 12, color: C.faint, textAlign: 'center' }}>Aynı sayı ya da vale masayı alır. Tek kartı aynısıyla alırsan Pişti: 10 puan (vale ile 20).</T>
    </View>
  );
}

// ---------- Kanka Kart ----------
// Görünüm webdeki gibi: koyu kart, renkli iç çerçeve, köşede renk işareti (●▲◆■, renk körleri için de). Klasik dört renk, beyaz kenar ve eğik oval yok.
const KC: Record<string, [string, string, string]> = { r: ['#ff5c7a', 'mercan', '●'], y: ['#d4ff00', 'asit', '▲'], g: ['#2ee6d6', 'turkuaz', '◆'], b: ['#a66bff', 'mor', '■'] };
const kLabel = (c: string) => (c === 'w' ? '★' : c === 'w4' ? '+4' : ({ s: '⊘', r: '⇄', d: '+2' } as Record<string, string>)[c.slice(1)] || c.slice(1));
const kName = (c: string) => (c === 'w' ? 'renk seçme kartı' : c === 'w4' ? 'artı dört renk seçme' : `${KC[c[0]]?.[1]} ${({ s: 'atla', r: 'yön değiştir', d: 'artı iki' } as Record<string, string>)[c.slice(1)] || c.slice(1)}`);
function KartCard({ c, w = 54, onPress, dim }: { c: string; w?: number; onPress?: () => void; dim?: boolean }) {
  const wild = c[0] === 'w', col = wild ? '#ffffff' : KC[c[0]]?.[0] || '#ffffff', pad = Math.round(w * 0.07);
  return (
    <Pressable accessibilityRole={onPress ? 'button' : 'image'} accessibilityLabel={kName(c)} onPress={onPress} disabled={!onPress}
      style={({ pressed }) => ({ width: w, height: w * 1.45, borderRadius: w * 0.2, backgroundColor: '#121218', borderWidth: onPress ? 2 : 1, borderColor: onPress ? '#ffffff' : 'rgba(255,255,255,0.08)', alignItems: 'center', justifyContent: 'center', opacity: dim ? 0.4 : 1, transform: [{ translateY: pressed ? -6 : 0 }] })}>
      <View pointerEvents="none" style={wild
        ? { position: 'absolute', top: pad, left: pad, right: pad, bottom: pad, borderRadius: w * 0.13, borderWidth: 2, borderTopColor: KC.r[0], borderRightColor: KC.y[0], borderBottomColor: KC.g[0], borderLeftColor: KC.b[0] }
        : { position: 'absolute', top: pad, left: pad, right: pad, bottom: pad, borderRadius: w * 0.13, borderWidth: 2, borderColor: col, opacity: 0.85 }} />
      {!wild && <T style={{ position: 'absolute', top: w * 0.12, left: w * 0.15, fontSize: w * 0.17, lineHeight: w * 0.2, color: col }}>{KC[c[0]]?.[2]}</T>}
      <T style={{ color: col, fontFamily: F.black, fontSize: w * 0.46, textShadowColor: wild ? 'rgba(0,0,0,0.5)' : col, textShadowRadius: wild ? 3 : w * 0.18 }}>{kLabel(c)}</T>
    </Pressable>
  );
}
export function Kart({ g, ps, me, move }: { g: G; ps: string[]; me: string; move: Move }) {
  const [pick, setPick] = useState<number | null>(null);
  const mine = g.turn === me && !!g.hand;
  const play = (i: number) => { const c = g.hand[i]; if (c[0] === 'w') setPick(i); else move({ i }); };
  const ev = g.ev ? (g.ev.left ? `${who(g.ev.left, me)} oyundan ayrıldı` : g.ev.hit ? `${who(g.ev.hit.who, me)} ${g.ev.hit.n} kart çekti` : g.ev.kanka ? `${who(g.ev.by, me)}: KANKA! (1 kart kaldı)` : g.ev.draw ? `${who(g.ev.by, me)} kart çekti${g.ev.pass ? ' ve pas geçti' : ''}` : '') : '';
  return (
    <View style={{ gap: 14 }}>
      <Seats ps={ps} me={me} turn={g.turn} extra={p => `${g.counts?.[p] ?? 0} kart`} />
      <View style={{ alignItems: 'center', gap: 10, paddingVertical: 16, borderRadius: 20, backgroundColor: C.card }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 22 }}>
          <Pressable accessibilityRole="button" accessibilityLabel={`Desteden kart çek, ${g.deck} kart kaldı`} disabled={!mine || g.drew} onPress={() => move({ draw: true })}
            style={{ width: 56, height: 80, borderRadius: 10, backgroundColor: '#111827', borderWidth: 3, borderColor: mine && !g.drew ? C.accent : '#374151', alignItems: 'center', justifyContent: 'center' }}>
            <T style={{ fontFamily: F.black, color: '#fff' }}>ÇEK</T><T style={{ fontSize: 11, color: '#9ca3af' }}>{g.deck}</T>
          </Pressable>
          <KartCard c={g.top} w={64} />
          <View style={{ alignItems: 'center', gap: 4 }}>
            <View accessibilityLabel={`Geçerli renk ${KC[g.color]?.[1]}`} style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: '#121218', borderWidth: 2, borderColor: KC[g.color]?.[0], alignItems: 'center', justifyContent: 'center' }}><T style={{ color: KC[g.color]?.[0], fontSize: 13 }}>{KC[g.color]?.[2]}</T></View>
            <T style={{ fontSize: 18 }}>{g.dir === 1 ? '↻' : '↺'}</T>
          </View>
        </View>
        {!!ev && <T accessibilityLiveRegion="polite" style={{ color: '#fde047', fontFamily: F.black, textAlign: 'center' }}>{ev}</T>}
      </View>
      <TurnLine mine={mine} who={g.turn} />
      {mine && g.drew && <Button kind="ghost" title="Pas geç" onPress={() => move({ pass: true })} />}
      {pick !== null && (
        <View style={{ gap: 8 }}>
          <T style={{ textAlign: 'center', fontFamily: F.heavy }}>Bir renk seç</T>
          <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 12 }}>
            {Object.entries(KC).map(([k, [col, ad, isr]]) => <Pressable key={k} accessibilityRole="button" accessibilityLabel={ad} onPress={() => { move({ i: pick, color: k }); setPick(null); }} style={{ width: 54, height: 54, borderRadius: 27, backgroundColor: '#121218', borderWidth: 3, borderColor: col, alignItems: 'center', justifyContent: 'center' }}><T style={{ color: col, fontSize: 20 }}>{isr}</T></Pressable>)}
          </View>
          <Button kind="ghost" title="Vazgeç" onPress={() => setPick(null)} />
        </View>
      )}
      {g.hand ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 }}>
          {g.hand.map((c: string, i: number) => {
            const ok = mine && !!g.playable?.[i];
            return <KartCard key={i + c} c={c} dim={mine && !ok} onPress={ok ? () => play(i) : undefined} />;
          })}
        </View>
      ) : <T style={{ textAlign: 'center', color: C.muted }}>İzliyorsun</T>}
    </View>
  );
}

// ---------- Harf Tahmin ----------
const ALPHA = 'ABCÇDEFGĞHIİJKLMNOÖPRSŞTUÜVYZ';
export function Asmaca({ g, ps, me, move }: { g: G; ps: string[]; me: string; move: Move }) {
  const [word, setWord] = useState('');
  const mine = g.turn === me && ps.includes(me);
  const ev = g.prev ? `Kelime: ${g.prev.word} · ${g.prev.why}` : g.ev ? (g.ev.left ? `${who(g.ev.left, me)} ayrıldı` : g.ev.word ? `${who(g.ev.by, me)} "${g.ev.word}" dedi${g.ev.ok ? ` · bildi! +${g.ev.pts}` : ' · yanlış'}` : g.ev.letter ? `${who(g.ev.by, me)}: ${g.ev.letter}${g.ev.n ? ` · ${g.ev.n} tane var` : ' · yok'}` : '') : '';
  return (
    <View style={{ gap: 14 }}>
      <Seats ps={ps} me={me} turn={g.turn} extra={p => `${g.scores?.[p] ?? 0} puan`} />
      <View style={{ alignItems: 'center', gap: 10, padding: 16, borderRadius: 20, backgroundColor: C.card }}>
        <T style={{ fontSize: 12.5, color: C.muted, fontFamily: F.heavy }}>Tur {g.round}/{g.rounds} · Kategori: {g.cat}</T>
        <T accessibilityLabel={`Kelime: ${[...String(g.mask)].map(ch => (ch === '_' ? 'boş' : ch === ' ' ? 'boşluk' : ch)).join(', ')}`} style={{ fontFamily: F.black, fontSize: 28, letterSpacing: 6, textAlign: 'center' }}>{g.mask}</T>
        <View accessibilityLabel={`${g.miss} / ${g.maxMiss} hata`} style={{ flexDirection: 'row', gap: 6 }}>
          {Array.from({ length: g.maxMiss }, (_, i) => <View key={i} style={{ width: 16, height: 16, borderRadius: 8, backgroundColor: i < g.miss ? C.danger : C.lineStrong }} />)}
        </View>
        {!!ev && <T accessibilityLiveRegion="polite" style={{ color: '#fde047', fontFamily: F.bold, textAlign: 'center' }}>{ev}</T>}
      </View>
      <TurnLine mine={mine} who={g.turn} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 6 }}>
        {[...ALPHA].map(L => {
          const used = g.got?.includes(L) ? 'ok' : g.wrong?.includes(L) ? 'no' : '';
          return (
            <Pressable key={L} accessibilityRole="button" accessibilityLabel={`${L} harfi${used === 'ok' ? ', var' : used === 'no' ? ', yok' : ''}`} disabled={!mine || !!used} onPress={() => move({ letter: L })}
              style={{ width: 40, height: 44, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: used === 'ok' ? 'rgba(34,197,94,0.25)' : used === 'no' ? 'rgba(239,68,68,0.18)' : C.field, opacity: !mine && !used ? 0.5 : 1 }}>
              <T style={{ fontFamily: F.black, fontSize: 16, color: used === 'no' ? '#f87171' : C.ink }}>{L}</T>
            </Pressable>
          );
        })}
      </View>
      {mine && (
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <TextInput value={word} onChangeText={setWord} placeholder="Kelimeyi biliyorsan yaz" placeholderTextColor={C.faint} accessibilityLabel="Kelime tahmini" autoCapitalize="characters"
            style={{ flex: 1, height: 48, borderRadius: 14, backgroundColor: C.card, color: C.ink, paddingHorizontal: 14, fontFamily: F.bold, fontSize: 15 }} />
          <Button title="Tahmin" style={{ height: 48, paddingHorizontal: 16 }} disabled={!word.trim()} onPress={() => { move({ word }); setWord(''); }} />
        </View>
      )}
      <T style={{ fontSize: 12, color: C.faint, textAlign: 'center' }}>Doğru harf: harf başına 10 puan. Kelimeyi bilen: 20 + açılmamış her harf için 5. Yanlış kelime: -5.</T>
    </View>
  );
}

// ---------- Satranç ----------
const SC_G: Record<string, string> = { K: '♚', Q: '♛', R: '♜', B: '♝', N: '♞', P: '♟' };
const SC_AD: Record<string, string> = { K: 'şah', Q: 'vezir', R: 'kale', B: 'fil', N: 'at', P: 'piyon' };
const SC_VAL: Record<string, number> = { Q: 9, R: 5, B: 3, N: 3, P: 1 };
const scSq = (s: number) => 'abcdefgh'[s % 8] + ((s >> 3) + 1);
function Piece({ p, size }: { p: string; size: number }) {
  const w = p[0] === 'w';
  return <T style={{ fontSize: size * 0.8, lineHeight: size, color: w ? '#fff' : '#16161a', textShadowColor: w ? '#000' : 'rgba(255,255,255,0.3)', textShadowRadius: w ? 2 : 1, textShadowOffset: { width: 0, height: w ? 1 : 0.5 } }}>{SC_G[p[1]]}{'︎'}</T>;
}
const scMat = (g: G, c: 'w' | 'b') => (g.cap?.[c] || []).reduce((a: number, p: string) => a + (SC_VAL[p] || 0), 0);
function ScWho({ g, c, me }: { g: G; c: 'w' | 'b'; me: string }) {
  const n = c === 'w' ? g.white : g.black, d = scMat(g, c) - scMat(g, c === 'w' ? 'b' : 'w'), on = g.side === c;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 26 }}>
      {on && <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: C.accent }} />}
      <T style={{ fontFamily: F.heavy, fontSize: 14 }}>{n === me ? 'Sen' : displayName(n)}</T>
      <T style={{ color: C.muted, fontSize: 12.5 }}>{c === 'w' ? 'Beyaz' : 'Siyah'}</T>
      <T style={{ fontSize: 15, color: C.ink, letterSpacing: -1 }}>{[...(g.cap?.[c] || [])].sort((a: string, b: string) => (SC_VAL[b] || 0) - (SC_VAL[a] || 0)).map((p: string) => SC_G[p] + '\uFE0E').join('')}</T>
      {d > 0 && <T style={{ color: C.online, fontFamily: F.black, fontSize: 12 }}>+{d}</T>}
    </View>
  );
}
export function Satranc({ g, ps, me, move }: { g: G; ps: string[]; me: string; move: Move }) {
  const { width } = useWindowDimensions();
  const size = Math.min(width - 32, 520), cell = size / 8;
  const [sel, setSel] = useState<number | null>(null);
  const [promo, setPromo] = useState<{ f: number; t: number } | null>(null);
  const [sure, setSure] = useState(false);
  const my: 'w' | 'b' = g.my || 'w', flip = my === 'b', mine = g.turn === me && ps.includes(me);
  const legal: Record<string, number[]> = g.legal || {};
  const tg = sel != null ? legal[sel] || [] : [];
  const tap = (s: number) => {
    if (sel != null && tg.includes(s)) {
      const p = g.b[sel];
      if (p?.[1] === 'P' && (s >> 3 === 7 || s >> 3 === 0)) setPromo({ f: sel, t: s }); else move({ f: sel, t: s });
      setSel(null); return;
    }
    setSel(legal[s] ? s : null);
  };
  const H: string[] = g.hist || [];
  const ev = g.check >= 0 ? (mine ? 'Şahın tehdit altında!' : 'Şah!') : g.ev?.offer ? `${who(g.ev.offer, me)} beraberlik teklif etti` : g.ev?.declined ? `${who(g.ev.declined, me)} teklifi reddetti` : g.ev?.san ? `${who(g.ev.by, me)}: ${g.ev.san}` : '';
  const offerIn = g.offer && g.offer !== me && ps.includes(me);
  return (
    <View style={{ gap: 10, alignItems: 'center' }}>
      <ScWho g={g} me={me} c={flip ? 'w' : 'b'} />
      <View accessibilityLabel="Satranç tahtası" style={{ width: size, height: size, borderRadius: 6, overflow: 'hidden', flexDirection: 'row', flexWrap: 'wrap' }}>
        {Array.from({ length: 64 }, (_, k) => {
          const row = k >> 3, col = k % 8, r = flip ? row : 7 - row, f = flip ? 7 - col : col, s = r * 8 + f, p = g.b[s];
          const dark = (r + f) % 2 === 0, last = g.last && (s === g.last.f || s === g.last.t), isT = tg.includes(s);
          return (
            <Pressable key={s} onPress={() => tap(s)} disabled={!mine || (!legal[s] && !isT)}
              accessibilityRole="button" accessibilityLabel={`${scSq(s)}${p ? ` ${p[0] === 'w' ? 'beyaz' : 'siyah'} ${SC_AD[p[1]]}` : ''}${isT ? ', gidilebilir' : ''}${s === sel ? ', seçili' : ''}`}
              style={{ width: cell, height: cell, alignItems: 'center', justifyContent: 'center', backgroundColor: s === g.check ? '#e5484d' : s === sel ? '#6a8f3a' : last ? (dark ? '#aaa23a' : '#cdd26a') : dark ? '#b58863' : '#f0d9b5' }}>
              {col === 0 && <T style={{ position: 'absolute', top: 1, left: 2, fontSize: 9, fontFamily: F.black, color: dark ? '#f0d9b5' : '#b58863' }}>{r + 1}</T>}
              {row === 7 && <T style={{ position: 'absolute', bottom: 0, right: 3, fontSize: 9, fontFamily: F.black, color: dark ? '#f0d9b5' : '#b58863' }}>{'abcdefgh'[f]}</T>}
              {!!p && <Piece p={p} size={cell} />}
              {isT && <View style={p ? { position: 'absolute', inset: 2, borderRadius: cell, borderWidth: cell / 12, borderColor: 'rgba(20,85,30,0.55)' } : { position: 'absolute', width: cell * 0.3, height: cell * 0.3, borderRadius: cell, backgroundColor: 'rgba(20,85,30,0.5)' }} />}
            </Pressable>
          );
        })}
      </View>
      <ScWho g={g} me={me} c={flip ? 'b' : 'w'} />
      {!!ev && <T accessibilityLiveRegion="polite" style={{ color: g.check >= 0 ? '#f87171' : '#fde047', fontFamily: F.black, textAlign: 'center' }}>{ev}</T>}
      {promo && (
        <View style={{ gap: 8, alignItems: 'center' }}>
          <T style={{ fontFamily: F.heavy }}>Piyon ne olsun?</T>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {['Q', 'R', 'B', 'N'].map(q => (
              <Pressable key={q} accessibilityRole="button" accessibilityLabel={SC_AD[q]} onPress={() => { move({ ...promo, promo: q }); setPromo(null); }}
                style={{ width: 58, height: 58, borderRadius: 12, backgroundColor: '#f0d9b5', alignItems: 'center', justifyContent: 'center' }}><Piece p={my + q} size={58} /></Pressable>
            ))}
          </View>
          <Button kind="ghost" title="Vazgeç" style={{ height: 40, alignSelf: 'stretch' }} onPress={() => setPromo(null)} />
        </View>
      )}
      {H.length > 0 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ alignSelf: 'stretch' }} contentContainerStyle={{ gap: 10, paddingHorizontal: 4 }}>
          {Array.from({ length: Math.ceil(H.length / 2) }, (_, i) => (
            <T key={i} style={{ fontSize: 13, color: C.muted }}>{i + 1}. <T style={{ color: C.ink, fontFamily: F.bold }}>{H[i * 2]} {H[i * 2 + 1] || ''}</T></T>
          ))}
        </ScrollView>
      )}
      {ps.includes(me) && (offerIn ? (
        <View style={{ flexDirection: 'row', gap: 8, alignSelf: 'stretch' }}>
          <Button title="Beraberliği kabul et" style={{ flex: 1, height: 46 }} onPress={() => move({ draw: 'accept' })} />
          <Button kind="ghost" title="Reddet" style={{ flex: 1, height: 46 }} onPress={() => move({ draw: 'decline' })} />
        </View>
      ) : (
        <View style={{ flexDirection: 'row', gap: 8, alignSelf: 'stretch' }}>
          <Button kind="ghost" title={g.offer ? 'Teklif gönderildi' : 'Beraberlik teklif et'} disabled={!!g.offer} style={{ flex: 1, height: 46 }} onPress={() => move({ draw: 'offer' })} />
          <Button kind="danger" title={sure ? 'Emin misin?' : 'Pes et'} style={{ flex: 1, height: 46 }} onPress={() => { if (!sure) { setSure(true); setTimeout(() => setSure(false), 3000); } else move({ resign: true }); }} />
        </View>
      ))}
    </View>
  );
}

// ---------- Okey ----------
type Tile = { id: number; c?: number; n?: number; f?: 1 };
const OK_TILE_COL = ['#c48700', '#1d5fd1', '#1b1b1f', '#d42a2a'], OK_RENK = ['Sarı', 'Mavi', 'Siyah', 'Kırmızı'];
// Okey taşı (2.5D): fildişi yüz, üstte parlama, altta kalınlık ve gölge (webdeki görünüm)
function OkTile({ t, okey, w = 40, sel, onPress, tilt = 0 }: { t?: Tile | null; okey?: { c: number; n: number }; w?: number; sel?: boolean; onPress?: () => void; tilt?: number }) {
  const h = Math.round(w * 1.42), r = Math.max(5, w * 0.16), th = Math.max(3, Math.round(w * 0.12));
  if (!t) return <View style={{ width: w, height: h, borderRadius: r, borderWidth: 2, borderStyle: 'dashed', borderColor: 'rgba(255,255,255,0.22)', backgroundColor: 'rgba(0,0,0,0.14)' }} />;
  const joker = !t.f && okey && t.c === okey.c && t.n === okey.n;
  const label = t.f ? 'sahte okey' : `${OK_RENK[t.c!].toLocaleLowerCase('tr')} ${t.n}${joker ? ', okey' : ''}`;
  return (
    <Pressable onPress={onPress} disabled={!onPress} accessibilityRole={onPress ? 'button' : 'image'} accessibilityLabel={label} accessibilityState={{ selected: !!sel }}
      style={{ width: w, height: h + th, transform: [{ translateY: sel ? -12 : 0 }, { rotate: `${tilt}deg` }], shadowColor: '#000', shadowOpacity: sel ? 0.5 : 0.4, shadowRadius: sel ? 8 : 4, shadowOffset: { width: 0, height: sel ? 10 : 4 }, elevation: sel ? 8 : 4 }}>
      <View style={{ position: 'absolute', left: 0, right: 0, top: th, height: h, borderRadius: r, backgroundColor: '#b5a271' }} />
      <LinearGradient colors={joker ? ['#fff8dc', '#f6e7b0', '#ecd590'] : ['#fffdf4', '#f3ead3', '#e6dab9']} start={{ x: 0.3, y: 0 }} end={{ x: 0.7, y: 1 }}
        style={{ width: w, height: h, borderRadius: r, alignItems: 'center', paddingTop: w * 0.1, borderWidth: sel ? 2.5 : 1, borderColor: sel ? C.accent : 'rgba(150,120,70,0.28)' }}>
        {t.f ? <T style={{ color: '#1f8a4c', fontSize: w * 0.6, lineHeight: w * 0.9 }}>♣{'︎'}</T> : (
          <>
            <T style={{ color: OK_TILE_COL[t.c!], fontFamily: F.black, fontSize: w * 0.52, lineHeight: w * 0.6, textShadowColor: 'rgba(255,255,255,0.9)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 0 }}>{t.n}</T>
            <View style={{ width: w * 0.2, height: w * 0.2, borderRadius: w, backgroundColor: OK_TILE_COL[t.c!], marginTop: w * 0.08, borderBottomWidth: 1, borderBottomColor: 'rgba(0,0,0,0.3)' }} />
            {joker && <T style={{ position: 'absolute', right: 2, bottom: 0, color: '#1f8a4c', fontSize: w * 0.26 }}>★</T>}
          </>
        )}
      </LinearGradient>
    </Pressable>
  );
}
// Ters taş (deste): yeşil sırt, alt kalınlık
function OkBack({ w = 40, lift = false, children }: { w?: number; lift?: boolean; children?: React.ReactNode }) {
  const h = Math.round(w * 1.42), r = Math.max(5, w * 0.16), th = Math.max(3, Math.round(w * 0.12));
  return (
    <View style={{ width: w, height: h + th, transform: [{ translateY: lift ? -6 : 0 }] }}>
      <View style={{ position: 'absolute', left: 0, right: 0, top: th, height: h, borderRadius: r, backgroundColor: '#cfbf92' }} />
      <LinearGradient colors={['#3fae76', '#2b9161', '#1a6542']} style={{ width: w, height: h, borderRadius: r, alignItems: 'center', justifyContent: 'center', borderWidth: lift ? 2.5 : 1, borderColor: lift ? C.accent : 'rgba(0,0,0,0.25)' }}>{children}</LinearGradient>
    </View>
  );
}
export function Okey({ g, ps, me, move }: { g: G; ps: string[]; me: string; move: Move }) {
  const { width } = useWindowDimensions();
  const [order, setOrder] = useState<number[]>([]);
  const [sel, setSel] = useState<number | null>(null);
  const hand: Tile[] = g.hand || [];
  const ids = hand.map(t => t.id).join(',');
  const [synced, setSynced] = useState('');
  if (synced !== ids) { // eldeki taşlar değişti: sırayı koru, yenileri sona ekle, ilk elde seri diz
    setSynced(ids);
    const have = new Set(hand.map(t => t.id));
    const next = order.filter(id => have.has(id));
    for (const t of hand) if (!next.includes(t.id)) next.push(t.id);
    setOrder(order.length ? next : sortTiles(hand, g.okey, 'seri'));
    if (sel != null && !have.has(sel)) setSel(null);
  }
  const by = Object.fromEntries(hand.map(t => [t.id, t]));
  const mine = g.turn === me && !!g.hand, draw = mine && g.phase === 'draw', disc = mine && g.phase === 'discard';
  const cols = Math.max(7, Math.ceil(order.length / 2)), tw = Math.min(46, Math.floor((width - 56) / cols) - 4);
  const lp = g.left ? g.disc?.[g.left] : null;
  const shift = (d: number) => { if (sel == null) return; const i = order.indexOf(sel), j = i + d; if (j < 0 || j >= order.length) return; const o = [...order]; [o[i], o[j]] = [o[j], o[i]]; setOrder(o); };
  const ev = g.ev ? (g.ev.left ? `${who(g.ev.left, me)} oyundan ayrıldı` : g.ev.drew ? `${who(g.ev.by, me)} ortadan çekti` : g.ev.took ? `${who(g.ev.by, me)} soldan aldı` : g.ev.threw ? `${who(g.ev.by, me)} taş attı` : '') : '';
  return (
    <View style={{ gap: 12 }}>
      <Seats ps={ps} me={me} turn={g.turn} extra={p => `${g.counts?.[p] ?? 0} taş`} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 }}>
        {ps.filter(p => p !== me && p !== g.left).map(p => (
          <View key={p} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingLeft: 10, padding: 4, borderRadius: 10, backgroundColor: C.card }}>
            <T style={{ fontSize: 12, color: C.muted, fontFamily: F.bold }}>{displayName(p)} attı</T><OkTile t={g.disc?.[p]?.top} okey={g.okey} w={22} />
          </View>
        ))}
      </View>
      <View style={{ paddingVertical: 16, paddingHorizontal: 6 }}>
        {/* masa: eğik yeşil keçe, ahşap kenar */}
        <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, transform: [{ perspective: 700 }, { rotateX: '24deg' }] }}>
          <LinearGradient colors={['#22744a', '#185c3a', '#11452b']} style={{ flex: 1, borderRadius: 22, borderWidth: 9, borderColor: '#6b4321', shadowColor: '#000', shadowOpacity: 0.5, shadowRadius: 12, shadowOffset: { width: 0, height: 10 }, elevation: 6 }} />
        </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-evenly', alignItems: 'flex-end' }}>
        {!!g.hand && (
          <View style={{ alignItems: 'center', gap: 4 }}>
            <OkTile t={lp?.top} okey={g.okey} w={40} tilt={-5} onPress={draw && lp?.top ? () => move({ draw: 'left' }) : undefined} sel={draw && !!lp?.top} />
            <T style={{ fontSize: 11, color: '#bbf7d0' }}>{g.left ? `${displayName(g.left)}${lp?.top ? ' attı' : ''}` : 'Sol'}</T>
          </View>
        )}
        <View style={{ alignItems: 'center', gap: 4 }}>
          <Pressable accessibilityRole="button" accessibilityLabel={`Ortadan taş çek, ${g.deck} taş kaldı`} disabled={!draw || !g.deck} onPress={() => move({ draw: 'deck' })}>
            <View style={{ position: 'absolute', top: 8, left: 3, transform: [{ rotate: '4deg' }] }}><OkBack w={40} /></View>
            <View style={{ position: 'absolute', top: 4, left: -2, transform: [{ rotate: '-3deg' }] }}><OkBack w={40} /></View>
            <OkBack w={40} lift={draw} />
          </Pressable>
          <T style={{ fontSize: 11, color: '#bbf7d0', marginTop: 6 }}>{g.deck} taş</T>
        </View>
        <View style={{ alignItems: 'center', gap: 4 }}>
          <OkTile t={g.gost} w={40} tilt={-1.5} />
          <T style={{ fontSize: 11, color: '#bbf7d0' }}>Okey: {OK_RENK[g.okey.c]} {g.okey.n}</T>
        </View>
        {!!g.hand && (
          <View style={{ alignItems: 'center', gap: 4 }}>
            <OkTile t={g.disc?.[me]?.top} okey={g.okey} w={40} tilt={4} />
            <T style={{ fontSize: 11, color: '#bbf7d0' }}>Attığın</T>
          </View>
        )}
      </View>
      </View>
      {!!ev && <T accessibilityLiveRegion="polite" style={{ color: '#fde047', fontFamily: F.bold, textAlign: 'center' }}>{ev}</T>}
      {g.win && (
        <View style={{ alignItems: 'center', gap: 6 }}>
          <T style={{ fontFamily: F.heavy }}>{who(g.win.by, me)} bitirdi</T>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 3, justifyContent: 'center' }}>{g.win.hand.map((t: Tile) => <OkTile key={t.id} t={t} okey={g.okey} w={24} />)}</View>
        </View>
      )}
      <T accessibilityLiveRegion="polite" style={{ textAlign: 'center', fontFamily: F.black, fontSize: 15, color: mine ? C.accent : C.muted }}>
        {draw ? 'Ortadan çek ya da soldakini al' : disc ? (sel == null ? 'Atacağın taşı seç' : 'Taşı at ya da elini bitir') : g.turn ? `${displayName(g.turn)} oynuyor…` : ''}
      </T>
      {!!g.hand && (
        <View style={{ alignSelf: 'center', transform: [{ perspective: 900 }, { rotateX: '12deg' }], shadowColor: '#000', shadowOpacity: 0.45, shadowRadius: 14, shadowOffset: { width: 0, height: 12 }, elevation: 8 }}>
          <LinearGradient colors={['#b27a42', '#8a5a2e', '#6e4521']} style={{ width: cols * (tw + 4) + 20, flexDirection: 'row', flexWrap: 'wrap', gap: 4, rowGap: 12, padding: 10, paddingTop: 16, borderRadius: 12, borderBottomLeftRadius: 16, borderBottomRightRadius: 16, borderBottomWidth: 8, borderBottomColor: '#4f2f13' }}>
            <View pointerEvents="none" style={{ position: 'absolute', left: 6, right: 6, top: '50%', height: 6, marginTop: -1, borderRadius: 3, backgroundColor: '#5a3517', borderTopWidth: 2, borderTopColor: '#8a5a2e' }} />
            {order.map(id => by[id] && <OkTile key={id} t={by[id]} okey={g.okey} w={tw} sel={sel === id} onPress={() => setSel(sel === id ? null : id)} />)}
          </LinearGradient>
        </View>
      )}
      {!!g.hand && (
        <>
          {disc && (
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Button title="Taşı at" disabled={sel == null} style={{ flex: 1, height: 46 }} onPress={() => { move({ discard: sel }); setSel(null); }} />
              <Button kind="ghost" title="Bitir" disabled={sel == null} style={{ flex: 1, height: 46 }} onPress={() => move({ finish: sel })} />
            </View>
          )}
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Button kind="ghost" title="◀" disabled={sel == null} style={{ width: 52, height: 42 }} onPress={() => shift(-1)} />
            <Button kind="ghost" title="Seri diz" style={{ flex: 1, height: 42 }} onPress={() => setOrder(sortTiles(hand, g.okey, 'seri'))} />
            <Button kind="ghost" title="Çift diz" style={{ flex: 1, height: 42 }} onPress={() => setOrder(sortTiles(hand, g.okey, 'cift'))} />
            <Button kind="ghost" title="▶" disabled={sel == null} style={{ width: 52, height: 42 }} onPress={() => shift(1)} />
          </View>
        </>
      )}
      {!g.hand && <T style={{ textAlign: 'center', color: C.muted }}>İzliyorsun</T>}
    </View>
  );
}
function sortTiles(hand: Tile[], okey: { c: number; n: number }, how: 'seri' | 'cift') {
  const v = (t: Tile) => (t.f ? okey : { c: t.c!, n: t.n! }), J = (t: Tile) => (!t.f && t.c === okey.c && t.n === okey.n ? 1 : 0);
  return [...hand].sort((A, B) => { if (J(A) !== J(B)) return J(A) - J(B); const x = v(A), y = v(B); return how === 'seri' ? x.c - y.c || x.n - y.n : x.n - y.n || x.c - y.c; }).map(t => t.id);
}
