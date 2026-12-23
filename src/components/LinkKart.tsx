// Mesajdaki bağlantılar için kartlar: sunucu daveti (katıl / aç), YouTube, sitelerin önizlemesi (başlık, açıklama, görsel)
import { useEffect, useState } from 'react';
import { Alert, Pressable, View } from 'react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { invitePeek, joinInvite, selectServer, useKanka, type InvitePeek } from '@/lib/kanka';
import { openUrl } from '@/lib/msglink';
import { abs } from '@/lib/config';
import { C, F } from '@/lib/theme';
import { T } from './ui';
import { Icon } from './Icon';
import { KankaLinkKartlari } from './OzelKart';

export type LinkOnizleme = { url: string; title: string; desc?: string; image?: string | null; site?: string };

// kankahq.com/KOD (kısa biçim; kodda en az bir rakam ya da büyük harf, site sayfaları küçük harf), eski kankahq.com/davet/KOD, ?davet=KOD
const INV_RE = /(?:https?:\/\/[^\s/]+)?\/davet\/([A-Za-z0-9]{6,16})\b|[?&]davet=([A-Za-z0-9]{6,16})\b|(?:https?:\/\/)?(?:www\.)?kankahq\.com\/((?=[a-z]*[0-9A-Z])[A-Za-z0-9]{6,16})(?![\w./?#-])/g;
export const davetKodlari = (t?: string | null) => [...new Set([...String(t || '').matchAll(INV_RE)].map(x => x[1] || x[2] || x[3]))].slice(0, 2);
const YT_RE = /(?:youtube\.com\/(?:watch\?(?:[^\s#]*&)?v=|shorts\/|live\/|embed\/)|youtu\.be\/)([\w-]{11})/;
export const ytId = (t?: string | null) => YT_RE.exec(String(t || ''))?.[1] || null;

const cache = new Map<string, InvitePeek | null>();
function DavetKart({ code }: { code: string }) {
  const [v, setV] = useState<InvitePeek | null | undefined>(() => cache.get(code));
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (v !== undefined) return; let on = true; invitePeek(code).then(x => { cache.set(code, x); if (on) setV(x); }); return () => { on = false; }; }, [code, v]);
  if (v === undefined) return <View style={{ marginTop: 6, height: 76, borderRadius: 14, backgroundColor: C.card, maxWidth: 340 }} />;
  if (!v) return (
    <View style={{ marginTop: 6, flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 14, backgroundColor: C.card, maxWidth: 340 }}>
      <Icon name="close" size={18} color={C.muted} /><T style={{ flex: 1, color: C.muted, fontSize: 13.5 }}>Geçersiz ya da süresi dolmuş davet</T>
    </View>
  );
  const ac = async () => {
    if (v.joined) { selectServer(v.id); router.dismissTo('/'); return; }
    setBusy(true); const r = await joinInvite(code); setBusy(false);
    if (r.error) return Alert.alert('Katılamadın', r.error);
    cache.set(code, { ...v, joined: true }); selectServer(r.server!.id); router.dismissTo('/');
  };
  const ikon = abs(v.iconImg);
  return (
    <View style={{ marginTop: 6, borderRadius: 16, backgroundColor: C.card, overflow: 'hidden', maxWidth: 340, borderWidth: 1, borderColor: C.line }}>
      <T style={{ fontSize: 11.5, fontFamily: F.black, color: C.muted, letterSpacing: 0.5, paddingHorizontal: 12, paddingTop: 10 }}>{v.joined ? 'BU SUNUCUDASIN' : 'SUNUCU DAVETİ'}</T>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12 }}>
        <View style={{ width: 48, height: 48, borderRadius: 14, backgroundColor: C.field, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
          {ikon ? <Image source={{ uri: ikon }} style={{ width: 48, height: 48 }} contentFit="cover" /> : <T style={{ fontFamily: F.black, fontSize: 20 }}>{v.icon || v.name.slice(0, 1)}</T>}
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <T numberOfLines={1} style={{ fontFamily: F.black, fontSize: 15.5 }}>{v.name}</T>
          <T style={{ fontSize: 12.5, color: C.muted }}><T style={{ fontSize: 12.5, color: C.online }}>● </T>{v.online.toLocaleString('tr-TR')} çevrimiçi · {v.members.toLocaleString('tr-TR')} üye</T>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={v.joined ? `${v.name} sunucusunu aç` : `${v.name} sunucusuna katıl`} disabled={busy} onPress={ac}
          style={{ height: 38, paddingHorizontal: 16, borderRadius: 12, backgroundColor: v.joined ? C.field : C.accent, alignItems: 'center', justifyContent: 'center', opacity: busy ? 0.6 : 1 }}>
          <T style={{ fontFamily: F.black, fontSize: 14, color: v.joined ? C.ink : C.onAccent }}>{v.joined ? 'Aç' : busy ? '…' : 'Katıl'}</T>
        </Pressable>
      </View>
    </View>
  );
}

function YtKart({ id, url }: { id: string; url: string }) {
  const kapali = useKanka(s => s.privCfg?.youtube === false);
  return (
    <Pressable accessibilityRole="link" accessibilityLabel="YouTube videosunu aç" onPress={() => openUrl(url)}
      style={{ marginTop: 6, width: 300, maxWidth: '100%', borderRadius: 14, overflow: 'hidden', backgroundColor: C.card, borderWidth: 1, borderColor: C.line }}>
      {!kapali && <Image source={{ uri: `https://img.youtube.com/vi/${id}/hqdefault.jpg` }} style={{ width: '100%', aspectRatio: 16 / 9, backgroundColor: '#000' }} contentFit="cover" />}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, padding: 10 }}>
        <View style={{ width: 28, height: 20, borderRadius: 6, backgroundColor: '#ff0033', alignItems: 'center', justifyContent: 'center' }}><T style={{ color: '#fff', fontSize: 10 }}>▶</T></View>
        <T style={{ flex: 1, fontFamily: F.heavy, fontSize: 13.5 }}>YouTube’da izle</T>
        <Icon name="chevron" size={15} color={C.muted} />
      </View>
    </Pressable>
  );
}

function OnizlemeKart({ p }: { p: LinkOnizleme }) {
  return (
    <Pressable accessibilityRole="link" accessibilityLabel={`${p.title}, ${p.site || ''} bağlantısını aç`} onPress={() => openUrl(p.url)}
      style={{ marginTop: 6, maxWidth: 340, borderRadius: 14, overflow: 'hidden', backgroundColor: C.card, borderLeftWidth: 3, borderLeftColor: C.accent }}>
      {!!p.image && <Image source={{ uri: p.image }} style={{ width: '100%', aspectRatio: 1.91, backgroundColor: C.field }} contentFit="cover" />}
      <View style={{ padding: 10, gap: 2 }}>
        {!!p.site && <T numberOfLines={1} style={{ fontSize: 11.5, color: C.muted, fontFamily: F.heavy }}>{p.site}</T>}
        <T numberOfLines={2} style={{ fontSize: 14.5, fontFamily: F.black, color: '#7dd3fc' }}>{p.title}</T>
        {!!p.desc && <T numberOfLines={3} style={{ fontSize: 13, color: C.ink2, lineHeight: 18 }}>{p.desc}</T>}
      </View>
    </Pressable>
  );
}

export function LinkKartlar({ text, preview }: { text?: string | null; preview?: LinkOnizleme | null }) {
  if (!text) return null;
  const inv = davetKodlari(text), yt = ytId(text), ytUrl = yt ? (/(https?:\/\/\S*(?:youtube\.com|youtu\.be)\S*)/.exec(text)?.[1] || `https://www.youtube.com/watch?v=${yt}`) : '';
  return (
    <>
      <KankaLinkKartlari text={text} />
      {inv.map(c => <DavetKart key={c} code={c} />)}
      {!!yt && <YtKart id={yt} url={ytUrl} />}
      {!inv.length && !yt && !!preview?.title && !!preview.url && <OnizlemeKart p={preview} />}
    </>
  );
}
