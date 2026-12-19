// Mesaj türleri: anket, plan, zar / yazı-tura / XOX, şarkı; iletildi etiketi, yanıt dizisi düğmesi; zengin metin (kalın, italik, spoiler, sunucu emojisi)
import { useState } from 'react';
import { useFonts } from 'expo-font';
import { PlayfairDisplay_700Bold } from '@expo-google-fonts/playfair-display/700Bold';
import { PlayfairDisplay_700Bold_Italic } from '@expo-google-fonts/playfair-display/700Bold_Italic';
import { Cinzel_800ExtraBold } from '@expo-google-fonts/cinzel/800ExtraBold';
import { Fredoka_700Bold } from '@expo-google-fonts/fredoka/700Bold';
import { Pacifico_400Regular } from '@expo-google-fonts/pacifico/400Regular';
import { GreatVibes_400Regular } from '@expo-google-fonts/great-vibes/400Regular';
import { Caveat_600SemiBold } from '@expo-google-fonts/caveat/600SemiBold';
import { Lobster_400Regular } from '@expo-google-fonts/lobster/400Regular';
import { BebasNeue_400Regular } from '@expo-google-fonts/bebas-neue/400Regular';
import { Bangers_400Regular } from '@expo-google-fonts/bangers/400Regular';
import { Silkscreen_700Bold } from '@expo-google-fonts/silkscreen/700Bold';
import { ChakraPetch_700Bold } from '@expo-google-fonts/chakra-petch/700Bold';
import { JetBrainsMono_700Bold } from '@expo-google-fonts/jetbrains-mono/700Bold';
import { Alert, Pressable, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { Image } from 'expo-image';
import { C, F } from '@/lib/theme';
import { abs } from '@/lib/config';
import { displayName, emojiMap, findChannel, openUser, planToggle, ticketClaim, ticketClose, ticketOpen, useKanka, vote, xoxMove } from '@/lib/kanka';
import { Sheet } from './AdminUI';
import type { Msg } from '@/lib/types';
import { msgLinkLabel, openMsgLink, openUrl } from '@/lib/msglink';
import { T } from './ui';
import { Icon } from './Icon';
import { Avatar } from './Avatar';

// ---- Zengin metin ----
type Tok = { t: 'txt' | 'b' | 'i' | 's' | 'sp' | 'code' | 'men' | 'url' | 'emo' | 'ch'; v: string; u?: string };
const RE = /(\*\*[^*\n]+\*\*|~~[^~\n]+~~|\|\|[^|\n]+\|\||`[^`\n]+`|(?<![\w*])\*[^*\n]+\*(?!\w)|(?<![\w_])_[^_\n]+_(?!\w)|@[\p{L}\p{N}_.-]{2,20}|(?<![\w&/])#[\p{L}\p{N}_-]{1,32}|https?:\/\/[^\s<>"']+|:[a-z0-9_]{2,24}:)/u;
function toks(text: string, em: Record<string, string>, chans: Record<string, string>): Tok[] {
  const out: Tok[] = [];
  for (const p of text.split(new RegExp(RE.source, 'gu'))) {
    if (!p) continue;
    if (/^\*\*.+\*\*$/.test(p)) out.push({ t: 'b', v: p.slice(2, -2) });
    else if (/^~~.+~~$/.test(p)) out.push({ t: 's', v: p.slice(2, -2) });
    else if (/^\|\|.+\|\|$/.test(p)) out.push({ t: 'sp', v: p.slice(2, -2) });
    else if (/^`.+`$/.test(p)) out.push({ t: 'code', v: p.slice(1, -1) });
    else if (/^\*.+\*$/.test(p) || /^_.+_$/.test(p)) out.push({ t: 'i', v: p.slice(1, -1) });
    else if (/^@/.test(p)) out.push({ t: 'men', v: p });
    else if (/^#/.test(p) && chans[p.slice(1).toLocaleLowerCase('tr')]) out.push({ t: 'ch', v: p, u: chans[p.slice(1).toLocaleLowerCase('tr')] });
    else if (/^https?:\/\//.test(p)) out.push({ t: 'url', v: p });
    else if (/^:[a-z0-9_]+:$/.test(p) && em[p.slice(1, -1)]) out.push({ t: 'emo', v: p, u: em[p.slice(1, -1)] });
    else out.push({ t: 'txt', v: p });
  }
  return out;
}
function Spoiler({ v, size = 15 }: { v: string; size?: number }) {
  const [open, setOpen] = useState(false);
  return <T onPress={() => setOpen(true)} accessibilityLabel={open ? v : 'Spoiler, görmek için dokun'} style={{ fontSize: size, backgroundColor: open ? C.field : '#3f3f46', color: open ? C.ink2 : 'transparent', borderRadius: 4 }}>{v}</T>;
}
// #oda-adı → o sunucudaki oda (yazı, ses, forum): dokununca açılır
function chanMap(chId?: string): Record<string, string> {
  const f = chId && !/^(dm|g):/.test(chId) ? findChannel(chId) : null;
  const o: Record<string, string> = {};
  for (const c of f?.server.channels || []) o[c.name.toLocaleLowerCase('tr')] = c.id;
  return o;
}
// Blok biçimleri (webdeki gibi): ```kod```, > alıntı, - / 1. liste, # başlık. Yoksa tek satır içi metin.
type Blok = { k: 'p' | 'kod' | 'q' | 'ul' | 'ol' | 'h'; t: string; n?: number; items?: string[] };
const FENCE = /^\s*```/, QUOTE = /^>\s?(.*)$/, UL = /^\s*[-*•]\s+(.+)$/, OL = /^\s*(\d{1,3})[.)]\s+(.+)$/, HEAD = /^(#{1,3})\s+(.+)$/;
function bloklar(text: string): Blok[] | null {
  const L = text.replace(/\r\n?/g, '\n').split('\n');
  if (!L.some(l => FENCE.test(l) || QUOTE.test(l) || UL.test(l) || OL.test(l) || HEAD.test(l))) return null;
  const out: Blok[] = [], para: string[] = [];
  const flush = () => { if (para.length) { const t = para.join('\n').replace(/^\n+|\n+$/g, ''); if (t) out.push({ k: 'p', t }); para.length = 0; } };
  for (let i = 0; i < L.length;) {
    const l = L[i];
    if (FENCE.test(l)) {
      const rest = l.replace(/^\s*```[\w+-]*/, '');
      if (rest.includes('```')) { para.push(l); i++; continue; } // aynı satırda kapanan satır içi kalır
      flush(); const body: string[] = []; let j = i + 1;
      for (; j < L.length && !FENCE.test(L[j]); j++) body.push(L[j]);
      out.push({ k: 'kod', t: body.join('\n') }); i = j + 1; continue;
    }
    if (QUOTE.test(l)) { flush(); const q: string[] = []; while (i < L.length && QUOTE.test(L[i])) q.push(QUOTE.exec(L[i++])![1]); out.push({ k: 'q', t: q.join('\n') }); continue; }
    const h = HEAD.exec(l); if (h) { flush(); out.push({ k: 'h', t: h[2], n: h[1].length }); i++; continue; }
    if (UL.test(l) || OL.test(l)) {
      flush(); const ol = OL.test(l), items: string[] = []; let n = 1;
      if (ol) n = parseInt(OL.exec(l)![1], 10);
      while (i < L.length && (ol ? OL.test(L[i]) : UL.test(L[i]))) items.push(ol ? OL.exec(L[i++])![2] : UL.exec(L[i++])![1]);
      out.push({ k: ol ? 'ol' : 'ul', t: '', n, items }); continue;
    }
    para.push(l); i++;
  }
  flush(); return out;
}
// renk: Kurucu rütbesinin isim rengi mesaj yazısında da görünür (webde geçişli, burada ilk renk)
export function RichText({ text, me, chId, size = 15, renk, rk, mf }: { text: string; me: string | null; chId?: string; size?: number; renk?: string | null; rk?: 0 | 1 | 2; mf?: string | null }) {
  const bl = bloklar(text);
  if (!bl) return <RichInline text={text} me={me} chId={chId} size={size} renk={renk} rk={rk} mf={mf} />;
  return (
    <View style={{ gap: 4 }}>
      {bl.map((b, i) => b.k === 'kod' ? (
        <View key={i} style={{ backgroundColor: C.field, borderRadius: 10, padding: 10, borderWidth: 1, borderColor: C.line }}>
          <T selectable style={{ fontFamily: 'monospace', fontSize: size - 2, lineHeight: Math.round((size - 2) * 1.45), color: C.ink }}>{b.t}</T>
        </View>
      ) : b.k === 'q' ? (
        <View key={i} style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ width: 3, borderRadius: 2, backgroundColor: C.lineStrong }} />
          <View style={{ flex: 1 }}><RichInline text={b.t} me={me} chId={chId} size={size} renk={renk} rk={rk} mf={mf} /></View>
        </View>
      ) : b.k === 'h' ? (
        <RichInline key={i} text={b.t} me={me} chId={chId} size={size + (b.n === 1 ? 6 : b.n === 2 ? 3 : 1)} kalin renk={renk} rk={rk} mf={mf} />
      ) : b.k === 'ul' || b.k === 'ol' ? (
        <View key={i} style={{ gap: 2 }}>
          {b.items!.map((it, j) => (
            <View key={j} style={{ flexDirection: 'row', gap: 8, paddingLeft: 4 }}>
              <T style={{ fontSize: size, lineHeight: Math.round(size * 1.4), color: C.muted, minWidth: b.k === 'ol' ? 18 : 10 }}>{b.k === 'ol' ? `${(b.n || 1) + j}.` : '•'}</T>
              <View style={{ flex: 1 }}><RichInline text={it} me={me} chId={chId} size={size} renk={renk} rk={rk} mf={mf} /></View>
            </View>
          ))}
        </View>
      ) : <RichInline key={i} text={b.t} me={me} chId={chId} size={size} renk={renk} rk={rk} mf={mf} />)}
    </View>
  );
}
// ---- Renkli yazı ve yazı tipleri (webdekiyle aynı): [kırmızı]metin[/], [red]metin[/red], [imza]metin[/], iç içe [mor][elyazısı]metin[/][/].
// Gönderen Spark'lıysa ve özellik açıksa (rk=2) stilli, değilse (rk=1) etiketler gizlenir.
const RK: Record<string, string> = { kirmizi: '#ff5c6c', turuncu: '#ff9f43', sari: '#ffd23f', yesil: '#3ddc84', mavi: '#4aa8ff', mor: '#b07cff', pembe: '#ff6bb5', gri: '#9aa0aa', gokkusagi: 'rb', parla: 'gl' };
const RK_EN: Record<string, string> = { red: 'kirmizi', orange: 'turuncu', yellow: 'sari', green: 'yesil', blue: 'mavi', purple: 'mor', pink: 'pembe', gray: 'gri', grey: 'gri', rainbow: 'gokkusagi', glow: 'parla', parlak: 'parla' };
// yazı tipi → yüklenen yazı tipi adı (boş: sadece biçim). Boyut çarpanı webdeki .rkf-* ile aynı
const RKF: Record<string, string> = { klasik: 'PlayfairDisplay_700Bold', italik: 'PlayfairDisplay_700Bold_Italic', kraliyet: 'Cinzel_800ExtraBold', yuvarlak: 'Fredoka_700Bold', elyazisi: 'Pacifico_400Regular', imza: 'GreatVibes_400Regular', kalem: 'Caveat_600SemiBold', retro: 'Lobster_400Regular', poster: 'BebasNeue_400Regular', cizgi: 'Bangers_400Regular', piksel: 'Silkscreen_700Bold', siber: 'ChakraPetch_700Bold', daktilo: 'JetBrainsMono_700Bold', genis: '', kucuk: '' };
const RKF_EN: Record<string, string> = { serif: 'klasik', italic: 'italik', royal: 'kraliyet', rounded: 'yuvarlak', script: 'elyazisi', signature: 'imza', hand: 'kalem', comic: 'cizgi', pixel: 'piksel', cyber: 'siber', mono: 'daktilo', typewriter: 'daktilo', wide: 'genis', smallcaps: 'kucuk' };
const RKF_BOY: Record<string, number> = { imza: 1.5, kalem: 1.32, poster: 1.3, cizgi: 1.2, retro: 1.1, piksel: 0.9, daktilo: 0.92 };
const RB = ['#ff4d6d', '#ffb703', '#d4ff00', '#00f5d4', '#4cc9f0', '#a855f7'];
// [#ff5c6c]metin[/]: kendi rengi (webdeki gibi çok koyu / çok açık renk okunsun diye düzeltilir)
function rkHex(w: string) { let h = w.slice(1); if (h.length === 3) h = [...h].map(c => c + c).join(''); const [r, g, b] = [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; let l = (mx + mn) / 2, sa = 0, hu = 0;
  if (d) { sa = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); hu = (mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60; }
  l = Math.min(0.86, Math.max(0.5, l)); return `hsl(${Math.round(hu)}, ${Math.round(sa * 100)}%, ${Math.round(l * 100)}%)`; }
const rkRenk = (k: string) => (k.startsWith('#') ? rkHex(k) : RK[k]);
// renk anahtarı, '#hex', ya da yazı tipi için 'f:anahtar'
const rkKey = (w: string) => { if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(w)) return w.toLowerCase(); const k = w.toLocaleLowerCase('tr').replace(/ı/g, 'i').replace(/ş/g, 's').replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ö/g, 'o').replace(/ç/g, 'c');
  if (RK[k]) return k; if (RK_EN[k]) return RK_EN[k]; if (k in RKF) return 'f:' + k; if (RKF_EN[k]) return 'f:' + RKF_EN[k]; return null; };
type Seg = { v: string; c: string | null; f: string | null };
// Metni parçalara böl: her parçada o an açık olan son renk ve son yazı tipi (iç içe etiketler çalışır, eşleşmeyen "[red] takım" yazı olarak kalır, kod içine dokunulmaz)
function rkParca(text: string): Seg[] | null {
  if (text.indexOf('[/') < 0) return null;
  text = text.replace(/(\*\*|~~|\|\||\*|_)((?:\[[^\]\s/][^\]\s]*\])+)([^\n]*?)((?:\[\/[^\]\s]*\])+)\1/g, '$2$1$3$1$4');
  const kod: [number, number][] = []; for (const m of text.matchAll(/```[\s\S]*?```|`[^`\n]*`/g)) kod.push([m.index!, m.index! + m[0].length]);
  const ts = [...text.matchAll(/\[(\/?)(#[0-9A-Fa-f]{6}|#[0-9A-Fa-f]{3}|[A-Za-zÇĞİÖŞÜçğıöşü]*)\]/g)].filter(t => !kod.some(([a, b]) => t.index! >= a && t.index! < b));
  const st: [RegExpMatchArray, string, number][] = [], ev: { i: number; n: number; k: string | null; id: number }[] = []; let id = 0;
  for (const t of ts) { if (!t[1]) { const k = rkKey(t[2]); if (k) st.push([t, k, id++]); } else if ((!t[2] || rkKey(t[2])) && st.length) { const [o, k, oid] = st.pop()!; ev.push({ i: o.index!, n: o[0].length, k, id: oid }, { i: t.index!, n: t[0].length, k: null, id: oid }); } }
  if (!ev.length) return null;
  ev.sort((a, b) => a.i - b.i);
  const out: Seg[] = [], acik: { k: string; id: number }[] = []; let i = 0;
  const durum = () => { let c: string | null = null, f: string | null = null; for (const a of acik) { if (a.k.startsWith('f:')) f = a.k.slice(2); else c = a.k; } return { c, f }; };
  for (const e of ev) { if (e.i > i) out.push({ v: text.slice(i, e.i), ...durum() }); i = e.i + e.n; if (e.k) acik.push({ k: e.k, id: e.id }); else { const x = acik.findIndex(a => a.id === e.id); if (x >= 0) acik.splice(x, 1); } }
  if (i < text.length) out.push({ v: text.slice(i), c: null, f: null });
  return out.filter(g => g.v);
}
function useRkFonts() {
  const [ok] = useFonts({ PlayfairDisplay_700Bold, PlayfairDisplay_700Bold_Italic, Cinzel_800ExtraBold, Fredoka_700Bold, Pacifico_400Regular, GreatVibes_400Regular, Caveat_600SemiBold, Lobster_400Regular, BebasNeue_400Regular, Bangers_400Regular, Silkscreen_700Bold, ChakraPetch_700Bold, JetBrainsMono_700Bold });
  return ok;
}
type RIProps = { text: string; me: string | null; chId?: string; size?: number; kalin?: boolean; renk?: string | null; rk?: 0 | 1 | 2; mf?: string | null };
function RichInline(props: RIProps) {
  const seg0 = props.rk ? rkParca(props.text) : null;
  const mf = props.mf && MF_BOY[props.mf] !== undefined ? props.mf : null;
  if (!seg0 && !mf) return <RichInline0 {...props} />;
  const seg = seg0 || [{ v: props.text, c: null, f: null }];
  return (props.rk === 2 && seg.some(g => g.f && RKF[g.f])) || (mf && RKF[mf]) ? <RkSatirFont seg={seg} p={props} mf={mf} /> : <RkSatir seg={seg} p={props} fontOk={false} mf={mf} />;
}
// kalıcı mesaj yazı tipi: boyutlar etiketle seçilenden ölçülü (her mesaj böyle olacak; webdeki .mft ile aynı)
const MF_BOY: Record<string, number> = { klasik: 1, italik: 1, kraliyet: 1, yuvarlak: 1, elyazisi: 1, imza: 1.34, kalem: 1.24, retro: 1.04, poster: 1.2, cizgi: 1.1, piksel: 0.9, siber: 1, daktilo: 0.92, kucuk: 1 };
export const MF_LIST: [string, string][] = [['klasik', 'Klasik'], ['italik', 'İtalik'], ['kraliyet', 'Kraliyet'], ['yuvarlak', 'Yuvarlak'], ['elyazisi', 'El yazısı'], ['imza', 'İmza'], ['kalem', 'Kalem'], ['retro', 'Retro'], ['poster', 'Poster'], ['cizgi', 'Çizgi roman'], ['piksel', 'Piksel'], ['siber', 'Siber'], ['daktilo', 'Daktilo'], ['kucuk', 'Küçük harf']];
// Görünüm ekranındaki örnek: o yazı tipiyle kısa bir yazı
export function MfOrnek({ f, text, size = 14 }: { f: string | null; text: string; size?: number }) {
  const ok = useRkFonts();
  const fam = f && ok ? RKF[f] || undefined : undefined;
  return <T numberOfLines={2} style={{ fontSize: Math.round(size * (f ? MF_BOY[f] || 1 : 1) * (f === 'kucuk' ? 0.84 : 1)), lineHeight: Math.round(size * 1.45), color: C.ink2, textAlign: 'center', ...(fam ? { fontFamily: fam } : null), ...(f === 'kucuk' ? { textTransform: 'uppercase' as const } : null) }}>{text}</T>;
}
function RkSatirFont({ seg, p, mf }: { seg: Seg[]; p: RIProps; mf: string | null }) { const ok = useRkFonts(); return <RkSatir seg={seg} p={p} fontOk={ok} mf={mf} />; }
function RkSatir({ seg, p, fontOk, mf }: { seg: Seg[]; p: RIProps; fontOk: boolean; mf: string | null }) {
  const size = p.size || 15;
  return (
    <T selectable style={{ fontSize: size, lineHeight: Math.round(size * 1.4), color: p.renk || (p.kalin ? C.ink : C.ink2) }}>
      {seg.map((g, i) => {
        // etiketle seçilen yazı tipi yoksa yazarın kalıcı yazı tipi
        const f = (p.rk === 2 ? g.f : null) || mf, fb = g.f && p.rk === 2 ? RKF_BOY[g.f] || 1 : f ? MF_BOY[f] || 1 : 1;
        if ((p.rk !== 2 || !g.c) && !f) return <RichInline0 key={i} {...p} text={g.v} />;
        const rv = p.rk === 2 && g.c ? rkRenk(g.c) : null;
        return <RichInline0 key={i} {...p} text={g.v} renk={rv && rv !== 'rb' && rv !== 'gl' ? rv : p.renk} rb={rv === 'rb'} gl={rv === 'gl'}
          font={f && fontOk ? RKF[f] || null : null} olcek={fb} genis={f === 'genis'} kucuk={f === 'kucuk'} />;
      })}
    </T>
  );
}
function RichInline0({ text, me, chId, size = 15, kalin, renk, rb, gl, font, olcek = 1, genis, kucuk }: RIProps & { rb?: boolean; gl?: boolean; font?: string | null; olcek?: number; genis?: boolean; kucuk?: boolean }) {
  const em = emojiMap(chId);
  const users = useKanka(s => s.users);
  const roller = useKanka(s => (chId && !/^(dm|g):/.test(chId) ? s.servers.find(x => x.channels.some(c => c.id === chId))?.customRoles : undefined));
  const parts = toks(text, em, chanMap(chId));
  const onlyEmo = parts.every(p => p.t === 'emo' || (p.t === 'txt' && !p.v.trim())) && parts.some(p => p.t === 'emo');
  const fs = Math.round(size * olcek * (kucuk ? 0.84 : 1));
  const sz = onlyEmo ? 40 : Math.round(size * 1.4), lh = Math.round(fs * 1.4);
  const stil = !!(rb || gl || font || genis || kucuk || olcek !== 1);
  // gökkuşağı: harf harf renk (yazılar arası devam eder)
  // (T her parçaya kendi varsayılan yazı tipini ve boyunu koyar: iç parçalara da açıkça verilir, yoksa yazı tipi kayboluyordu)
  const ff = font || (kalin ? F.black : renk || rb || gl ? F.bold : F.regular);
  let rbi = 0; const gokkusagi = (v: string, fam = ff) => [...v].map((ch, j) => <T key={j} style={{ color: RB[rbi++ % RB.length], fontFamily: fam, fontSize: fs }}>{ch}</T>);
  return (
    <T selectable style={{ fontSize: fs, lineHeight: onlyEmo ? 46 : lh, color: gl ? '#fff' : renk || (kalin ? C.ink : C.ink2), fontFamily: font || (kalin ? F.black : renk || rb || gl ? F.bold : undefined),
      ...(gl ? { textShadowColor: C.accent, textShadowRadius: 8, textShadowOffset: { width: 0, height: 0 } } : null), ...(genis ? { letterSpacing: Math.round(size * 0.3) } : null), ...(kucuk ? { textTransform: 'uppercase' as const, letterSpacing: 0.6 } : null) }}>
      {parts.map((p, i) => {
        switch (p.t) {
          // kalın / italik / çizik renkli ya da yazı tipli yazının içinde kendi rengini ve yazı tipini korur (eskiden beyaza dönüyordu)
          case 'b': return <T key={i} style={{ fontSize: fs, fontFamily: font || F.black, color: renk || (gl ? '#fff' : C.ink) }}>{rb ? gokkusagi(p.v, font || F.black) : p.v}</T>;
          case 'i': return <T key={i} style={{ fontSize: fs, fontStyle: 'italic', fontFamily: font || F.regular, color: renk || (gl ? '#fff' : C.ink2) }}>{rb ? gokkusagi(p.v, font || F.regular) : p.v}</T>;
          case 's': return <T key={i} style={{ fontSize: fs, textDecorationLine: 'line-through', fontFamily: font || F.regular, color: renk || C.muted }}>{rb ? gokkusagi(p.v, font || F.regular) : p.v}</T>;
          case 'code': return <T key={i} style={{ fontSize: size - 1, fontFamily: 'monospace', backgroundColor: C.field, color: C.ink, letterSpacing: 0, textTransform: 'none' }}>{p.v}</T>;
          case 'sp': return <Spoiler key={i} v={p.v} size={size} />;
          case 'men': {
            const n = p.v.slice(1), mine = n.toLocaleLowerCase('tr') === (me || '').toLocaleLowerCase('tr') || /^(everyone|herkes|here|burada)$/i.test(n);
            const kisi = (users as Record<string, unknown>)[n] !== undefined, rol = kisi ? undefined : roller?.find(r => r.name.toLocaleLowerCase('tr') === n.toLocaleLowerCase('tr'));
            if (!kisi && !rol && !/^(everyone|herkes|here|burada)$/i.test(n)) return rb ? gokkusagi(p.v) : p.v; // gerçek kişi değil (ör. e-posta adresi): düz yazı
            if (rol) return <T key={i} style={{ fontSize: fs, fontFamily: font || F.heavy, color: rol.color || '#e5ff66', backgroundColor: C.accentSoft, borderRadius: 5 }}>{p.v}</T>;
            return <T key={i} onPress={() => openUser(n)} style={{ fontSize: fs, fontFamily: font || F.heavy, color: '#e5ff66', backgroundColor: mine ? 'rgba(212,255,0,0.28)' : C.accentSoft, borderRadius: 5 }}>{p.v}</T>;
          }
          case 'ch': return <T key={i} onPress={() => router.push({ pathname: '/kanal/[id]', params: { id: p.u! } })} style={{ fontSize: fs, fontFamily: font || F.heavy, color: '#e5ff66', backgroundColor: C.accentSoft, borderRadius: 5 }}>{p.v}</T>;
          case 'url': { const ml = msgLinkLabel(p.v);
            return ml ? <T key={i} onPress={() => openMsgLink(p.v)} style={{ fontSize: size - 1, color: C.accent, fontFamily: F.heavy, backgroundColor: C.accentSoft }}> {ml} </T>
              : <T key={i} onPress={() => openUrl(p.v)} style={{ fontSize: size, color: '#7dd3fc', textDecorationLine: 'underline' }}>{p.v}</T>; }
          case 'emo': return <Image key={i} source={{ uri: abs(p.u) || undefined }} accessibilityLabel={p.v} style={{ width: sz, height: sz, marginBottom: onlyEmo ? 0 : -4 }} contentFit="contain" />;
          default: return rb && stil ? gokkusagi(p.v) : p.v;
        }
      })}
    </T>
  );
}

// ---- Anket ----
function Poll({ m, me }: { m: Msg; me: string | null }) {
  const p = m.poll!; const total = p.options.reduce((a, o) => a + o.votes.length, 0);
  return (
    <View style={{ marginTop: 6, padding: 12, borderRadius: 14, backgroundColor: C.card, gap: 8, maxWidth: 340 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Icon name="chat" size={15} color={C.accent} /><T style={{ fontSize: 12, fontFamily: F.black, color: C.muted, letterSpacing: 0.5 }}>ANKET</T></View>
      <T style={{ fontFamily: F.black, fontSize: 15.5 }}>{p.question}</T>
      {p.options.map((o, i) => {
        const mine = !!me && o.votes.includes(me), pct = total ? Math.round((o.votes.length / total) * 100) : 0;
        return (
          <Pressable key={i} accessibilityRole="radio" accessibilityState={{ selected: mine }} accessibilityLabel={`${o.text}, ${o.votes.length} oy`} onPress={() => vote(m.id, i)}
            style={{ height: 42, borderRadius: 10, backgroundColor: C.field, overflow: 'hidden', justifyContent: 'center', borderWidth: 1.5, borderColor: mine ? C.accent : 'transparent' }}>
            <View style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: `${pct}%`, backgroundColor: mine ? 'rgba(212,255,0,0.22)' : 'rgba(255,255,255,0.07)' }} />
            <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, gap: 8 }}>
              <T numberOfLines={1} style={{ flex: 1, fontFamily: F.heavy, fontSize: 14 }}>{o.text}</T>
              <T style={{ fontSize: 13, color: C.muted, fontFamily: F.heavy }}>{pct}%</T>
            </View>
          </Pressable>
        );
      })}
      <T style={{ fontSize: 12, color: C.faint }}>{total} oy · oy vermek ya da geri almak için dokun</T>
    </View>
  );
}
function Plan({ m, me }: { m: Msg; me: string | null }) {
  const p = m.plan!, going = !!me && p.going.includes(me);
  return (
    <View style={{ marginTop: 6, padding: 12, borderRadius: 14, backgroundColor: C.card, gap: 8, maxWidth: 340 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Icon name="clock" size={15} color={C.accent} /><T style={{ fontSize: 12, fontFamily: F.black, color: C.muted, letterSpacing: 0.5 }}>PLAN</T></View>
      <T style={{ fontFamily: F.black, fontSize: 15.5 }}>{p.title}</T>
      {!!p.when && <T style={{ color: C.ink2 }}>🗓️ {p.when}</T>}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
        {p.going.slice(0, 8).map(n => <Avatar key={n} name={n} size={24} />)}
        <T style={{ fontSize: 12.5, color: C.muted, marginLeft: 4 }}>{p.going.length} kişi geliyor</T>
      </View>
      <Pressable accessibilityRole="button" onPress={() => planToggle(m.id)} style={{ height: 38, borderRadius: 10, backgroundColor: going ? C.field : C.accent, alignItems: 'center', justifyContent: 'center' }}>
        <T style={{ fontFamily: F.black, color: going ? C.ink : C.onAccent }}>{going ? 'Gelmiyorum' : 'Ben de varım'}</T>
      </Pressable>
    </View>
  );
}
function Game({ m, me }: { m: Msg; me: string | null }) {
  const g = m.game!;
  if (m.kind === 'dice') return <View style={{ marginTop: 6, flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 14, backgroundColor: C.card, alignSelf: 'flex-start' }}><T style={{ fontSize: 28 }}>🎲</T><T style={{ fontFamily: F.black, fontSize: 18 }}>{g.result}</T><T style={{ color: C.muted, fontSize: 12.5 }}>/ {g.sides}</T></View>;
  if (m.kind === 'coin') return <View style={{ marginTop: 6, flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 14, backgroundColor: C.card, alignSelf: 'flex-start' }}><T style={{ fontSize: 28 }}>🪙</T><T style={{ fontFamily: F.black, fontSize: 18 }}>{g.result}</T></View>;
  const b = (g.board || '.........').split('');
  const myTurn = !g.winner && ((g.turn === 'x' && g.x === me) || (g.turn === 'o' && (g.o === me || (!g.o && g.x !== me))));
  const st = g.winner ? (g.winner === 'draw' ? 'Berabere' : `${displayName(g.winner === 'x' ? g.x : g.o)} kazandı 🎉`) : myTurn ? 'Sıra sende' : `Sıra: ${g.turn === 'x' ? displayName(g.x) : g.o ? displayName(g.o) : 'rakip bekleniyor'}`;
  return (
    <View style={{ marginTop: 6, padding: 12, borderRadius: 14, backgroundColor: C.card, gap: 8, alignSelf: 'flex-start' }}>
      <T style={{ fontSize: 12.5, color: C.muted, fontFamily: F.heavy }}>XOX · {displayName(g.x)} vs {g.o ? displayName(g.o) : '?'}</T>
      <View style={{ width: 162, flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        {b.map((c, i) => (
          <Pressable key={i} accessibilityRole="button" accessibilityLabel={`Kare ${i + 1}${c !== '.' ? ', ' + c.toUpperCase() : ''}`} disabled={!myTurn || c !== '.'} onPress={() => xoxMove(m.id, i)}
            style={{ width: 50, height: 50, borderRadius: 10, backgroundColor: C.bg, borderWidth: 1.5, borderColor: myTurn && c === '.' ? 'rgba(212,255,0,0.35)' : C.lineStrong, alignItems: 'center', justifyContent: 'center' }}>
            <T style={{ fontFamily: F.black, fontSize: 24, color: c === 'x' ? C.accent : '#7dd3fc' }}>{c === '.' ? '' : c.toUpperCase()}</T>
          </Pressable>
        ))}
      </View>
      <T style={{ fontSize: 13, fontFamily: F.heavy, color: myTurn ? C.accent : C.ink2 }}>{st}</T>
    </View>
  );
}
function Song({ m }: { m: Msg }) {
  const s = m.song!;
  return (
    <Pressable accessibilityRole="link" onPress={() => openUrl(s.url)} style={{ marginTop: 6, flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 14, backgroundColor: C.card, maxWidth: 320 }}>
      <T style={{ fontSize: 24 }}>🎵</T>
      <View style={{ flex: 1, minWidth: 0 }}><T numberOfLines={2} style={{ fontFamily: F.heavy }}>{s.title}</T><T style={{ fontSize: 12, color: C.muted }}>Şarkı önerisi · aç</T></View>
    </Pressable>
  );
}

export function MsgKind({ m, me }: { m: Msg; me: string | null }) {
  if (m.kind === 'poll' && m.poll) return <Poll m={m} me={me} />;
  if (m.kind === 'plan' && m.plan) return <Plan m={m} me={me} />;
  if ((m.kind === 'dice' || m.kind === 'coin' || m.kind === 'xox') && m.game) return <Game m={m} me={me} />;
  if (m.kind === 'song' && m.song) return <Song m={m} />;
  return null;
}
export function FwdTag({ m }: { m: Msg }) {
  if (!m.fwd && !m.xfrom) return null;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginBottom: 2 }}>
      <Icon name="reply" size={12} color={C.faint} />
      <T style={{ fontSize: 12, color: C.faint, fontStyle: 'italic' }}>{m.fwd ? `İletildi${m.fwd.author ? ' · ' + displayName(m.fwd.author) : ''}` : `${m.xfrom!.server} › #${m.xfrom!.channel}`}</T>
    </View>
  );
}
export function ThreadChip({ m, onOpen }: { m: Msg; onOpen?: (m: Msg) => void }) {
  const n = m.thread?.length || 0; if (!n || !onOpen) return null;
  const last = m.thread![n - 1];
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${n} yanıt, yanıt dizisini aç`} onPress={() => onOpen(m)} style={{ marginTop: 6, flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 6, paddingHorizontal: 10, borderRadius: 10, backgroundColor: C.card, alignSelf: 'flex-start' }}>
      <Avatar name={last.author} size={18} />
      <T style={{ fontSize: 13, fontFamily: F.heavy, color: '#7dd3fc' }}>{n} yanıt</T>
      <T numberOfLines={1} style={{ fontSize: 12.5, color: C.muted, maxWidth: 160 }}>{last.text}</T>
    </Pressable>
  );
}

function TkBtn({ t: label, on, danger, busy }: { t: string; on: () => void; danger?: boolean; busy?: boolean }) {
  return (
    <Pressable accessibilityRole="button" onPress={on} disabled={busy} style={({ pressed }) => ({ height: 38, paddingHorizontal: 14, borderRadius: 10, justifyContent: 'center', backgroundColor: danger ? 'rgba(239,90,90,0.14)' : C.accent, opacity: pressed || busy ? 0.75 : 1 })}>
      <T style={{ fontFamily: F.black, fontSize: 14, color: danger ? '#ef5a5a' : C.onAccent }}>{label}</T>
    </Pressable>
  );
}
// ---- Destek talebi (Kanka Bot'un destek paneli ve talep odası mesajları) ----
export function TicketActions({ m, chId }: { m: Msg; chId?: string }) {
  const me = useKanka(s => s.me);
  const [ask, setAsk] = useState(false), [reason, setReason] = useState(''), [busy, setBusy] = useState(false);
  if (!chId || (!m.ticketPanel && !m.ticket)) return null;
  const f = findChannel(chId); if (!f) return null;
  const sv = f.server as any, t = m.ticket || {}, staff = !!sv.myTicketStaff;
  if (!m.ticketPanel && t.closed) return null;
  const open = async (r: string) => {
    setBusy(true); const x = await ticketOpen(sv.id, r); setBusy(false); setAsk(false); setReason('');
    if (x.error) return Alert.alert('Talep açılamadı', x.error);
    if (x.channelId) router.push({ pathname: '/kanal/[id]', params: { id: x.channelId } });
  };
  const run = async (p: Promise<string | null>) => { const e = await p; if (e) Alert.alert('Olmadı', e); };
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
      {m.ticketPanel ? <TkBtn busy={busy} t="🎟️ Talep aç" on={() => (sv.bot?.ticket?.askReason ? setAsk(true) : open(''))} /> : <>
        {!t.claimedBy && staff && <TkBtn busy={busy} t="Üstlen" on={() => run(ticketClaim(chId))} />}
        {(staff || t.by === me) && <TkBtn busy={busy} t="Talebi kapat" danger on={() => Alert.alert('Talebi kapat', 'Bu destek talebi kapatılsın mı?', [{ text: 'Vazgeç', style: 'cancel' }, { text: 'Kapat', style: 'destructive', onPress: () => run(ticketClose(chId)) }])} />}
      </>}
      <Sheet open={ask} onClose={() => setAsk(false)} title="Destek talebi">
        <T style={{ color: C.muted, fontSize: 13.5, marginTop: -6 }}>Konunu kısaca yaz. Yetkililer seninle bu odada ilgilenecek.</T>
        <TextInput value={reason} onChangeText={setReason} maxLength={120} placeholder="Örn: Rolüm görünmüyor" placeholderTextColor={C.faint} accessibilityLabel="Konu" autoFocus
          style={{ height: 48, borderRadius: 12, backgroundColor: C.card, borderWidth: 1, borderColor: C.lineStrong, color: C.ink, paddingHorizontal: 14, fontSize: 15 }} />
        <TkBtn busy={busy} t="Talep aç" on={() => (reason.trim().length < 2 ? Alert.alert('Konu', 'Konunu yaz.') : open(reason.trim()))} />
      </Sheet>
    </View>
  );
}
