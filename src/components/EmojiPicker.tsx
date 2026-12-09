// Emoji seçici: mesaj yazarken ve tepki verirken. Webdeki listeyle aynı (scripts/emoji-uret.py), Türkçe arama,
// favoriler (hesapta, webdekiyle aynı: basılı tut = favorile), son kullanılanlar, ten rengi, sunucunun özel emojileri (mesaja :ad: olarak girer).
import { useEffect, useMemo, useState } from 'react';
import { Pressable, TextInput, View, ScrollView, Platform } from 'react-native';
import { Image } from 'expo-image';
import * as Haptics from 'expo-haptics';
import { abs } from '@/lib/config';
import { C, F } from '@/lib/theme';
import { getItem, setItem } from '@/lib/storage';
import { EMO_CATS, EMO_SEARCH, EMO_CAT_AD, EMO_TON_TABAN } from '@/lib/emoji.gen';
import { useKanka, savePrefs } from '@/lib/kanka';
import type { Server } from '@/lib/types';
import { Sheet } from './AdminUI';
import { T } from './ui';
import { Icon } from './Icon';

const RECENT_KEY = 'kanka-emo-son', TONE_KEY = 'kanka-etone';
let recentMem: string[] | null = null;
async function recentLoad() { if (recentMem) return recentMem; try { recentMem = JSON.parse((await getItem(RECENT_KEY)) || '[]'); } catch { recentMem = []; } return recentMem!; }
export function emojiUsed(e: string) {
  const l = [e, ...(recentMem || []).filter(x => x !== e)].slice(0, 24); recentMem = l;
  setItem(RECENT_KEY, JSON.stringify(l)).catch(() => {});
}
const norm = (s: string) => s.toLocaleLowerCase('tr').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ı/g, 'i');
const IDX: [string[], string[]][] = EMO_SEARCH.map(([k, v]) => [norm(k).split(/\s+/), v]);

// Ten rengi (webdeki gibi: sadece el ve insan emojilerine uygulanır)
const TONES = ['', '🏻', '🏼', '🏽', '🏾', '🏿'];
const TON_SET = new Set(EMO_TON_TABAN);
let toneMem = 0;
getItem(TONE_KEY).then(v => { toneMem = Math.max(0, Math.min(5, +(v || 0) || 0)); }).catch(() => {});
function toneKaydet(i: number) { toneMem = i; setItem(TONE_KEY, String(i)).catch(() => {}); }
const withTone = (e: string, t: number) => (t && TON_SET.has(e) ? e.replace(/️$/, '') + TONES[t] : e);
const stripTone = (e: string) => e.replace(/[\u{1F3FB}-\u{1F3FF}]/gu, '');

// Favoriler hesapta (prefs.emoji.fav), webdekiyle aynı liste
type EmoPrefs = { fav?: string[]; use?: Record<string, unknown> };
const favOf = (p: unknown): string[] => { const f = (p as EmoPrefs | undefined)?.fav; return Array.isArray(f) ? f.filter(x => typeof x === 'string') : []; };
function toggleFav(e: string) {
  const k = stripTone(e);
  return savePrefs(p => {
    const em = (p.emoji || {}) as EmoPrefs, f = favOf(em);
    return { ...p, emoji: { ...em, fav: f.includes(k) ? f.filter(x => x !== k) : [k, ...f].slice(0, 48) } };
  });
}

export function EmojiSheet({ open, onClose, onPick, server, onGif, title = 'Emoji' }: {
  open: boolean; onClose: () => void; onPick: (text: string, key: string) => void; server?: Server | null; onGif?: () => void; title?: string;
}) {
  const [q, setQ] = useState('');
  const [cat, setCat] = useState(0);
  const [recent, setRecent] = useState<string[]>([]);
  const [tone, setTone] = useState(toneMem);
  const [toneOpen, setToneOpen] = useState(false);
  const [favNote, setFavNote] = useState('');
  const [was, setWas] = useState(false);
  const emoPrefs = useKanka(s => s.prefs?.emoji);
  const fav = useMemo(() => favOf(emoPrefs).filter(k => !k.includes('/')), [emoPrefs]); // '/' içeren: webde özel emoji
  const favSet = useMemo(() => new Set(fav), [fav]);
  if (open !== was) { setWas(open); if (open) { setQ(''); setToneOpen(false); setTone(toneMem); } } // açılınca arama temizlensin
  useEffect(() => { if (open) recentLoad().then(r => setRecent([...r])); }, [open]);
  const srvEm = Object.entries(server?.emojis || {});
  const res = useMemo(() => {
    const k = norm(q.trim()); if (!k) return null;
    const out: string[] = [], seen = new Set<string>();
    const add = (e: string) => { if (!seen.has(e)) { seen.add(e); out.push(e); } };
    for (const [keys, val] of IDX) if (keys.some(w => w.startsWith(k) || (w.length >= 3 && k.startsWith(w)))) val.forEach(add);
    return out.slice(0, 96);
  }, [q]);
  const srvRes = q.trim() ? srvEm.filter(([n]) => norm(n).includes(norm(q.trim().replace(/^:/, '')))) : srvEm;
  const pick = (text: string, key: string) => { emojiUsed(key); onPick(text, key); if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {}); };
  const hold = (e: string) => { // basılı tut: favorile / çıkar
    const on = !favSet.has(stripTone(e));
    toggleFav(e); if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    setFavNote(on ? 'Favorilere eklendi' : 'Favorilerden çıkarıldı');
  };
  useEffect(() => { if (!favNote) return; const t = setTimeout(() => setFavNote(''), 1400); return () => clearTimeout(t); }, [favNote]);
  const setT = (i: number) => { setTone(i); toneKaydet(i); setToneOpen(false); };
  const cell = (e: string, k = e) => {
    const shown = TON_SET.has(stripTone(e)) && !/[\u{1F3FB}-\u{1F3FF}]/u.test(e) ? withTone(e, tone) : e;
    return (
      <Pressable key={k} accessibilityRole="button" accessibilityLabel={shown} accessibilityHint="Basılı tut: favorile" onPress={() => pick(shown, shown)} onLongPress={() => hold(e)} delayLongPress={380}
        style={({ pressed }) => ({ width: '12.5%', aspectRatio: 1, alignItems: 'center', justifyContent: 'center', borderRadius: 10, backgroundColor: pressed ? C.hover : 'transparent' })}>
        <T style={{ fontSize: 27 }}>{shown}</T>
      </Pressable>
    );
  };
  const head = (t: string, n?: number) => <T style={{ fontSize: 11.5, fontFamily: F.black, color: C.muted, letterSpacing: 0.6, marginTop: 4 }}>{t}{n ? <T style={{ color: C.faint, fontFamily: F.black, fontSize: 11.5 }}>{'  ' + n}</T> : null}</T>;
  const recentList = recent.filter(e => !e.startsWith(':') && !favSet.has(stripTone(e))).slice(0, 16);
  return (
    <Sheet open={open} onClose={onClose} title={title} buyur>
      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
        <View style={{ flex: 1, height: 42, borderRadius: 12, backgroundColor: C.field, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12 }}>
          <Icon name="search" size={17} color={C.muted} />
          <TextInput value={q} onChangeText={setQ} placeholder="Emoji ara (gül, kalp, ateş…)" placeholderTextColor={C.faint} accessibilityLabel="Emoji ara" autoCorrect={false}
            style={{ flex: 1, color: C.ink, fontFamily: F.regular, fontSize: 15 }} />
          {!!q && <Pressable accessibilityRole="button" accessibilityLabel="Aramayı temizle" onPress={() => setQ('')} hitSlop={10}><Icon name="x" size={16} color={C.muted} /></Pressable>}
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Ten rengi" onPress={() => setToneOpen(o => !o)}
          style={({ pressed }) => ({ width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed || toneOpen ? C.hover : C.card })}>
          <T style={{ fontSize: 21 }}>{withTone('👏', tone)}</T>
        </Pressable>
        {onGif && (
          <Pressable accessibilityRole="button" accessibilityLabel="GIF gönder" onPress={onGif}
            style={({ pressed }) => ({ height: 42, paddingHorizontal: 14, borderRadius: 12, backgroundColor: pressed ? C.hover : C.card, flexDirection: 'row', alignItems: 'center', gap: 6 })}>
            <Icon name="gif" size={20} color={C.accent} /><T style={{ fontFamily: F.black }}>GIF</T>
          </Pressable>
        )}
      </View>
      {toneOpen && (
        <View style={{ flexDirection: 'row', gap: 6, justifyContent: 'flex-end' }}>
          {TONES.map((_, i) => (
            <Pressable key={i} accessibilityRole="button" accessibilityLabel={i ? `Ten rengi ${i}` : 'Varsayılan ten rengi'} accessibilityState={{ selected: tone === i }} onPress={() => setT(i)}
              style={{ width: 42, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: tone === i ? C.accentSoft : C.card }}>
              <T style={{ fontSize: 21 }}>{withTone('👏', i)}</T>
            </Pressable>
          ))}
        </View>
      )}
      {!res && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
          {EMO_CATS.map(([icon], i) => (
            <Pressable key={icon} accessibilityRole="tab" accessibilityState={{ selected: cat === i }} accessibilityLabel={EMO_CAT_AD[icon] || `Kategori ${icon}`} onPress={() => setCat(i)}
              style={{ width: 44, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: cat === i ? C.accentSoft : C.card }}>
              <T style={{ fontSize: 21 }}>{icon}</T>
            </Pressable>
          ))}
        </ScrollView>
      )}
      {!!favNote && <T style={{ textAlign: 'center', color: C.accent, fontFamily: F.heavy, fontSize: 13 }}>{favNote}</T>}
      {res ? (<>
        {srvRes.length > 0 && <>{head((server?.name || 'Sunucu').toLocaleUpperCase('tr') + ' EMOJİLERİ')}<SrvGrid list={srvRes} pick={pick} /></>}
        {res.length ? <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>{res.map(e => cell(e))}</View>
          : !srvRes.length && <T style={{ color: C.muted, textAlign: 'center', padding: 16 }}>Sonuç yok</T>}
      </>) : (<>
        {fav.length > 0 ? <>{head('FAVORİLER', fav.length)}<View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>{fav.map(e => cell(e, 'f' + e))}</View></>
          : <T style={{ fontSize: 12, color: C.faint }}>İpucu: bir emojiye basılı tutarsan favorilerine eklenir.</T>}
        {recentList.length > 0 && <>{head('SON KULLANILANLAR')}<View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>{recentList.map(e => cell(e, 'r' + e))}</View></>}
        {srvEm.length > 0 && <>{head((server?.name || 'Sunucu').toLocaleUpperCase('tr') + ' EMOJİLERİ', srvEm.length)}<SrvGrid list={srvEm} pick={pick} /></>}
        {head((EMO_CAT_AD[EMO_CATS[cat][0]] || '').toLocaleUpperCase('tr'), EMO_CATS[cat][1].length)}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>{EMO_CATS[cat][1].map(e => cell(e))}</View>
      </>)}
    </Sheet>
  );
}

function SrvGrid({ list, pick }: { list: [string, string][]; pick: (text: string, key: string) => void }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
      {list.slice(0, 200).map(([n, url]) => (
        <Pressable key={n} accessibilityRole="button" accessibilityLabel={`:${n}:`} onPress={() => pick(`:${n}: `, `:${n}:`)}
          style={({ pressed }) => ({ width: '12.5%', aspectRatio: 1, alignItems: 'center', justifyContent: 'center', borderRadius: 10, backgroundColor: pressed ? C.hover : 'transparent' })}>
          <Image source={{ uri: abs(url) || undefined }} style={{ width: 30, height: 30 }} contentFit="contain" />
        </Pressable>
      ))}
    </View>
  );
}
