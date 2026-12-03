// Emoji seçici: mesaj yazarken ve tepki verirken. Webdeki listeyle aynı (scripts/emoji-uret.py), Türkçe arama,
// son kullanılanlar, sunucunun özel emojileri (mesaja :ad: olarak girer).
import { useEffect, useMemo, useState } from 'react';
import { Pressable, TextInput, View, ScrollView } from 'react-native';
import { Image } from 'expo-image';
import { abs } from '@/lib/config';
import { C, F } from '@/lib/theme';
import { getItem, setItem } from '@/lib/storage';
import { EMO_CATS, EMO_SEARCH } from '@/lib/emoji.gen';
import type { Server } from '@/lib/types';
import { Sheet } from './AdminUI';
import { T } from './ui';
import { Icon } from './Icon';

const RECENT_KEY = 'kanka-emo-son';
let recentMem: string[] | null = null;
async function recentLoad() { if (recentMem) return recentMem; try { recentMem = JSON.parse((await getItem(RECENT_KEY)) || '[]'); } catch { recentMem = []; } return recentMem!; }
export function emojiUsed(e: string) {
  const l = [e, ...(recentMem || []).filter(x => x !== e)].slice(0, 24); recentMem = l;
  setItem(RECENT_KEY, JSON.stringify(l)).catch(() => {});
}
const norm = (s: string) => s.toLocaleLowerCase('tr').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ı/g, 'i');
const IDX: [string[], string[]][] = EMO_SEARCH.map(([k, v]) => [norm(k).split(/\s+/), v]);

export function EmojiSheet({ open, onClose, onPick, server, onGif, title = 'Emoji' }: {
  open: boolean; onClose: () => void; onPick: (text: string, key: string) => void; server?: Server | null; onGif?: () => void; title?: string;
}) {
  const [q, setQ] = useState('');
  const [cat, setCat] = useState(0);
  const [recent, setRecent] = useState<string[]>([]);
  const [was, setWas] = useState(false);
  if (open !== was) { setWas(open); if (open) setQ(''); } // açılınca arama temizlensin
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
  const pick = (text: string, key: string) => { emojiUsed(key); onPick(text, key); };
  const cell = (e: string) => (
    <Pressable key={e} accessibilityRole="button" accessibilityLabel={e} onPress={() => pick(e, e)}
      style={({ pressed }) => ({ width: '12.5%', aspectRatio: 1, alignItems: 'center', justifyContent: 'center', borderRadius: 10, backgroundColor: pressed ? C.hover : 'transparent' })}>
      <T style={{ fontSize: 27 }}>{e}</T>
    </Pressable>
  );
  const head = (t: string) => <T style={{ fontSize: 11.5, fontFamily: F.black, color: C.muted, letterSpacing: 0.6, marginTop: 4 }}>{t}</T>;
  return (
    <Sheet open={open} onClose={onClose} title={title}>
      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
        <View style={{ flex: 1, height: 42, borderRadius: 12, backgroundColor: C.field, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12 }}>
          <Icon name="search" size={17} color={C.muted} />
          <TextInput value={q} onChangeText={setQ} placeholder="Emoji ara (gül, kalp, ateş…)" placeholderTextColor={C.faint} accessibilityLabel="Emoji ara" autoCorrect={false}
            style={{ flex: 1, color: C.ink, fontFamily: F.regular, fontSize: 15 }} />
        </View>
        {onGif && (
          <Pressable accessibilityRole="button" accessibilityLabel="GIF gönder" onPress={onGif}
            style={({ pressed }) => ({ height: 42, paddingHorizontal: 14, borderRadius: 12, backgroundColor: pressed ? C.hover : C.card, flexDirection: 'row', alignItems: 'center', gap: 6 })}>
            <Icon name="gif" size={20} color={C.accent} /><T style={{ fontFamily: F.black }}>GIF</T>
          </Pressable>
        )}
      </View>
      {!res && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
          {EMO_CATS.map(([icon], i) => (
            <Pressable key={icon} accessibilityRole="tab" accessibilityState={{ selected: cat === i }} accessibilityLabel={`Kategori ${icon}`} onPress={() => setCat(i)}
              style={{ width: 44, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: cat === i ? C.accentSoft : C.card }}>
              <T style={{ fontSize: 21 }}>{icon}</T>
            </Pressable>
          ))}
        </ScrollView>
      )}
      {res ? (<>
        {srvRes.length > 0 && <>{head((server?.name || 'Sunucu').toLocaleUpperCase('tr') + ' EMOJİLERİ')}<SrvGrid list={srvRes} pick={pick} /></>}
        {res.length ? <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>{res.map(cell)}</View>
          : !srvRes.length && <T style={{ color: C.muted, textAlign: 'center', padding: 16 }}>Sonuç yok</T>}
      </>) : (<>
        {recent.length > 0 && <>{head('SON KULLANILANLAR')}<View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>{recent.filter(e => !e.startsWith(':')).slice(0, 16).map(cell)}</View></>}
        {srvEm.length > 0 && <>{head((server?.name || 'Sunucu').toLocaleUpperCase('tr') + ' EMOJİLERİ')}<SrvGrid list={srvEm} pick={pick} /></>}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>{EMO_CATS[cat][1].map(cell)}</View>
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
