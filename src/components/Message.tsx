import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { router } from 'expo-router';
import { ActivityIndicator, Alert, Animated, PanResponder, Platform, Pressable, Vibration, View, Linking } from 'react-native';
import { C, F } from '@/lib/theme';
import { abs } from '@/lib/config';
import { useKanka, react, openUser, displayName, send, emojiMap } from '@/lib/kanka';
import { Image } from 'expo-image';
import { RoleIcon } from './RoleIcon';
import { clock } from '@/lib/time';
import { encFileOk, isImg, isVid, useEncFile, openEncFile, type EncFile } from '@/lib/encfile';
import { VoiceNote } from './VoiceNote';
import { VideoKart } from './VideoKart';
import { tekKart, AramaKaydi, DogumGunu, GununSorusu, MacKart, macHizli } from './OzelKart';
import type { Msg } from '@/lib/types';
import { T } from './ui';
import { Avatar } from './Avatar';
import { UserTag } from './TagChip';
import { Icon } from './Icon';
import { MsgImage, openImages, UzunBas } from './ImageViewer';
import { BotBadge, CompRows, EmbedCard, EphFooter } from './BotParts';
import { FwdTag, MsgKind, RichText, ThreadChip, TicketActions } from './MsgExtras';
import { LinkKartlar, type LinkOnizleme } from './LinkKart';
import { StilliIsim } from '@/components/Kozmetik';

// Mesaj metni: @bahsetmeler vurgulu, linkler tıklanır
// Tepki ekle düğmesi sohbet ekranındaki emoji panelini açar (ekran kendi işlevini buraya verir)
let reactAdd: ((m: Msg) => void) | null = null;
export const setReactAdd = (f: ((m: Msg) => void) | null) => { reactAdd = f; };
function Reactions({ m, me, chId }: { m: Msg; me: string | null; chId?: string }) {
  const list = Object.entries(m.reactions || {}).filter(([e, who]) => who?.length && !(m.kind === 'match' && macHizli(e)));
  if (!list.length) return null;
  const em = emojiMap(chId || m.channelId);
  const kim = (e: string, who: string[]) => Alert.alert(`${e.startsWith(':') ? e : e} · ${who.length} kişi`, who.map(n => (n === me ? 'Sen' : displayName(n))).slice(0, 40).join('\n') + (who.length > 40 ? `\n… ve ${who.length - 40} kişi daha` : ''));
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
      {list.map(([e, who]) => {
        const mine = !!me && who.includes(me), ozel = /^:([a-z0-9_]{2,24}):$/.exec(e), url = ozel ? abs(em[ozel[1]]) : null;
        return (
          <Pressable key={e} accessibilityRole="button" accessibilityState={{ selected: mine }} accessibilityLabel={`${e} tepkisi, ${who.length} kişi${mine ? ', sen de verdin' : ''}`} accessibilityHint="Basılı tutunca kimlerin verdiği görünür"
            onPress={() => react(m.id, e)} onLongPress={() => kim(e, who)} delayLongPress={350}
            style={{ height: 30, paddingHorizontal: 10, borderRadius: 15, flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: mine ? C.accentSoft : C.field, borderWidth: 1, borderColor: mine ? 'rgba(212,255,0,0.5)' : C.lineStrong }}>
            {url ? <Image source={{ uri: url }} style={{ width: 18, height: 18 }} contentFit="contain" accessibilityLabel={e} /> : <T style={{ fontSize: 14 }}>{ozel ? '❔' : e}</T>}
            <T style={{ fontSize: 13, fontFamily: F.heavy }}>{who.length}</T>
          </Pressable>
        );
      })}
      {!m.ephemeral && list.length < 20 && (
        <Pressable accessibilityRole="button" accessibilityLabel="Tepki ekle" onPress={() => reactAdd?.(m)} hitSlop={4}
          style={{ height: 30, paddingHorizontal: 10, borderRadius: 15, flexDirection: 'row', alignItems: 'center', gap: 3, borderWidth: 1, borderStyle: 'dashed', borderColor: C.lineStrong }}>
          <Icon name="smile" size={15} color={C.muted} /><T style={{ fontSize: 13, fontFamily: F.heavy, color: C.muted }}>+</T>
        </Pressable>
      )}
    </View>
  );
}

function Body({ m: m0, me, chId }: { m: Msg; me: string | null; chId?: string }) {
  const dec = useKanka(s => (m0.enc ? s.dec[m0.id] : undefined));
  const locked = useKanka(s => s.e2eLocked);
  const korunan = useKanka(s => !!m0.app || m0.kind === 'bot' || !!s.users[m0.author]?.bot); // bot kartı görselleri kaydedilmez
  const renk = null; // Kurucu mesaj rengi kapalı (10 Aralık 2026, kullanışsız bulundu)
  const rk = useKanka(s => (s.rkOn && s.users[m0.author]?.sp ? 2 : 1)) as 1 | 2; // renkli yazı Spark'a özel; değilse etiketler gizlenir
  const mf = useKanka(s => s.users[m0.author]?.mf || null); // yazarın kalıcı yazı tipi (Spark; sunucu Spark bitince göndermez)
  if (m0.deleted) return <T style={{ fontSize: 14, color: C.faint, fontStyle: 'italic' }}>Bu mesaj silindi</T>;
  let m = m0;
  if (m0.enc) {
    if (!dec || !('inner' in dec)) return (
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Icon name="lock" size={14} color={dec && 'bad' in dec ? C.danger : C.muted} />
        <T style={{ fontSize: 14, color: C.muted, fontStyle: 'italic', flexShrink: 1 }}>{dec && 'bad' in dec ? 'Bu şifreli mesaj doğrulanamadı' : locked ? 'Şifreli mesaj · görmek için kilidi aç' : 'Şifreli mesaj · anahtar bekleniyor'}</T>
      </View>
    );
    const x = dec.inner;
    const ef = (Array.isArray(x.f) ? x.f : []).slice(0, 10).filter(encFileOk);
    m = { ...m0, text: typeof x.t === 'string' ? x.t.slice(0, 4000) : '', gif: (x.g as any)?.url || null, image: null, files: [] };
    if (ef.length || x.au) return (
      <View>
        {!!m.text && <RichText text={m.text} me={me} chId={chId} renk={renk} rk={rk} mf={mf} />}
        {!!m.text && <LinkKartlar text={m.text} />}
        {ef.map(f => isImg(f.m) ? <EncImage key={f.i} f={f} /> : isVid(f.m, f.n) ? <VideoKart key={f.i} enc={f} ad={f.n || 'video'} boyut={f.s ? fmtSize(f.s) : undefined} yedek={<EncFileCard f={f} />} /> : <EncFileCard key={f.i} f={f} />)}
        {!!x.au && (encFileOk(x.au) ? <VoiceNote id={m0.id} enc={x.au} dur={Math.min(Math.max(+(x.du || 0), 0), 600)} /> : <FileCard name="Ses mesajı" note="açılamadı" icon="speaker" />)}
      </View>
    );
  }
  if (m.kind === 'match' && m.match) return <MacKart m={m} me={me} />;
  if (m.kind === 'arena' && (m as any).arena) return <ArenaCard a={(m as any).arena} ch={(m as any).channelId} />;
  const img = abs(m.image || (typeof m.gif === 'string' ? m.gif : (m.gif as any)?.url));
  const gallery = [img, ...(m.files || []).filter(f => f.kind === 'image').map(f => abs(f.url))].filter((u): u is string => !!u);
  return (
    <View>
      {m.kind === 'bot' && m.bot ? (m.bot.plain ? (!!m.bot.text && <RichText text={m.bot.text} me={me} chId={chId} />) : (
        <View style={{ marginTop: 2, padding: 12, borderRadius: 12, backgroundColor: C.card, borderLeftWidth: 3, borderLeftColor: /^#[0-9a-f]{6}$/i.test(m.bot.color || '') ? m.bot.color! : m.bot.tone === 'good' || m.bot.tone === 'ok' ? C.online : m.bot.tone === 'info' ? '#5aa9ff' : m.bot.tone === 'warn' ? C.idle : m.bot.tone === 'bad' || m.bot.tone === 'danger' ? C.danger : C.accent, gap: 4 }}>
          {!!m.bot.title && <T style={{ fontFamily: F.black, fontSize: 15 }}>{m.bot.title}</T>}
          {!!m.bot.text && <RichText text={m.bot.text} me={me} chId={chId || m.channelId} size={14} />}
          {!!m.bot.fields?.length && (
            <View style={{ gap: 6, marginTop: 4 }}>
              {m.bot.fields.map(([k, v], i) => <View key={i}><T style={{ fontSize: 12, fontFamily: F.black, color: C.muted }}>{k}</T><RichText text={String(v ?? '')} me={me} chId={chId || m.channelId} size={14} /></View>)}
            </View>
          )}
        </View>
      )) : m.loading ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 4 }}>
          <ActivityIndicator size="small" color={C.muted} /><T style={{ fontSize: 14, color: C.muted, fontStyle: 'italic' }}>düşünüyor…</T>
        </View>
      ) : !!m.text && !tekKart(m.text) && <RichText text={m.text} me={me} chId={chId} renk={renk} rk={rk} mf={mf} />}
      {m.kind !== 'bot' && !m.loading && <LinkKartlar text={m.text} preview={(m as { preview?: LinkOnizleme }).preview} />}
      <MsgKind m={m} me={me} />
      {!!m.audio && <VoiceNote id={m.id} src={m.audio} dur={m.duration || 0} />}
      {img && <MsgImage uri={img} ratio={!m.image && m.gif && typeof m.gif === 'object' && (m.gif as any).w && (m.gif as any).h ? (m.gif as any).w / (m.gif as any).h : undefined} onPress={() => openImages(gallery, 0, korunan)} />}
      {(m.files || []).map((f, i) => f.kind === 'image' ? (
        abs(f.url) ? <MsgImage key={i} uri={abs(f.url)!} label={f.name} onPress={() => openImages(gallery, gallery.indexOf(abs(f.url)!), korunan)} /> : null
      ) : (
        <DosyaEki key={i} f={f} />
      ))}
      {(m.embeds || []).map((e, i) => <EmbedCard key={'e' + i} e={e} chId={chId || m.channelId} />)}
      {!!m.comps?.length && <CompRows m={m} chId={chId || m.channelId || ''} />}
      <TicketActions m={m} chId={chId || m.channelId} />
      {m.ephemeral && <EphFooter m={m} chId={chId || m.channelId || ''} />}
    </View>
  );
}

const fmtSize = (n: number) => (n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB');
function FileCard({ name, note, onPress, icon = 'file', busy }: { name: string; note?: string; onPress?: () => void; icon?: string; busy?: boolean }) {
  return (
    <Pressable accessibilityRole={onPress ? 'link' : undefined} onPress={onPress} disabled={!onPress}
      style={{ marginTop: 6, flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, borderRadius: 12, backgroundColor: C.card, borderWidth: 1, borderColor: C.lineStrong, maxWidth: 290 }}>
      {busy ? <ActivityIndicator size="small" color={C.accent} /> : <Icon name={icon} size={20} color={C.accent} />}
      <View style={{ flex: 1, minWidth: 0 }}>
        <T numberOfLines={1} style={{ fontFamily: F.bold, fontSize: 14 }}>{name}</T>
        {!!note && <T numberOfLines={1} style={{ fontSize: 12, color: C.muted }}>{note}</T>}
      </View>
    </Pressable>
  );
}
function DosyaEki({ f }: { f: NonNullable<Msg['files']>[number] }) {
  const u = abs(f.url), kart = <FileCard name={f.name || 'dosya'} note={f.size ? fmtSize(f.size) : undefined} onPress={() => { if (u) Linking.openURL(u); }} />;
  return u && (f.kind === 'video' || (!f.kind && isVid('', f.name))) ? <VideoKart url={u} poster={abs(f.poster)} ad={f.name || 'video'} boyut={f.size ? fmtSize(f.size) : undefined} yedek={kart} /> : kart;
}
// Şifreli dosya: dokununca cihazda çözülür ve telefonun uygun uygulamasıyla açılır
function EncFileCard({ f }: { f: EncFile }) {
  const [busy, setBusy] = useState(false);
  const open = async () => {
    if (busy) return; setBusy(true);
    try { await openEncFile(f); } catch (e: any) { Alert.alert('Dosya açılamadı', e?.message || 'Bir şeyler ters gitti, tekrar dene.'); }
    setBusy(false);
  };
  return <FileCard name={f.n || 'dosya'} note={`${f.s ? fmtSize(f.s) + ' · ' : ''}şifreli · açmak için dokun`} onPress={open} busy={busy} icon="lock" />;
}
function EncImage({ f }: { f: EncFile }) {
  const { url, failed } = useEncFile(f, true);
  if (failed) return <FileCard name={f.n || 'Resim'} note="açılamadı" />;
  if (url) return <MsgImage uri={url} label={f.n || 'Şifreli resim'} onPress={() => openImages([url])} />;
  return (
    <View style={{ marginTop: 6, width: 240, height: 180, borderRadius: 14, backgroundColor: C.card, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
      <Icon name="lock" size={20} color={C.faint} />
    </View>
  );
}

// Arena lobisi davet kartı (odada oyun açılınca sohbete düşer)
function ArenaCard({ a }: { a: { id: string; ad: string; emoji: string; max: number; state: string; players: string[]; winner?: string | null; draw?: boolean; gone?: boolean }; ch?: string }) {
  const st = a.gone && a.state !== 'end' ? 'Lobi kapandı' : a.state === 'lobby' ? `Oyuncu bekliyor · ${a.players.length}/${a.max}` : a.state === 'play' ? 'Oyun sürüyor' : a.state === 'end' ? (a.draw ? 'Berabere bitti' : `${a.winner} kazandı 🏆`) : 'Kapandı';
  const live = !a.gone && a.state !== 'closed';
  return (
    <Pressable accessibilityRole={live ? 'button' : undefined} accessibilityLabel={`${a.ad} lobisi, ${st}${live ? ', açmak için dokun' : ''}`} disabled={!live} onPress={() => router.push({ pathname: '/arena' as any, params: { lobi: a.id } })}
      style={{ marginTop: 4, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 16, backgroundColor: C.card, borderWidth: 1, borderColor: live ? 'rgba(212,255,0,0.35)' : C.lineStrong, maxWidth: 320 }}>
      <T style={{ fontSize: 30 }}>{a.emoji}</T>
      <View style={{ flex: 1, minWidth: 0 }}>
        <T style={{ fontFamily: F.black, fontSize: 15 }}>{a.ad}</T>
        <T numberOfLines={1} style={{ fontSize: 12.5, color: C.muted }}>{st}</T>
      </View>
      {live && a.state === 'lobby' && <View style={{ paddingHorizontal: 12, height: 32, borderRadius: 16, backgroundColor: C.accent, justifyContent: 'center' }}><T style={{ color: C.onAccent, fontFamily: F.black, fontSize: 13 }}>Katıl</T></View>}
    </Pressable>
  );
}

// Sistem / günlük soru gibi kişiye ait olmayan satırlar
// Sunucu sistem satırı: "→ Mert geldi, herkes bir selam çaksın!" + 👋 Selam ver
const selamVerildi = new Set<string>();
function SysJoin({ m, chId }: { m: Msg; chId?: string }) {
  const j = m.sj!; const me = useKanka(s => s.me);
  const wave = useKanka(s => { const f = chId ? s.servers.find(sv => sv.channels.some(c => c.id === chId)) : null; return !!f && (f as any).sys?.wave !== false; });
  const [, tick] = useState(0);
  const Ad = ({ n }: { n: string }) => <T onPress={() => openUser(n)} style={{ fontFamily: F.black, color: C.ink, fontSize: 14 }}>{displayName(n)}</T>;
  const saat = new Date(m.time).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
  let body: React.ReactNode;
  if (j.list) body = <>{j.list.map((n, i) => <React.Fragment key={n}>{i ? ', ' : ''}<Ad n={n} /></React.Fragment>)}{j.more ? ` ve ${j.more} kişi daha` : ''} geldi.</>;
  else if (j.app) body = <><Ad n={j.n || ''} /> uygulaması sunucuya eklendi.</>;
  else { const [a, b] = String(j.t || '{ad} geldi.').split('{ad}'); body = <>{a}<Ad n={j.n || ''} />{b ?? ''}</>; }
  const can = wave && !!j.n && !j.app && j.n !== me && Date.now() - m.time < 3 * 864e5 && !selamVerildi.has(m.id);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 5, paddingHorizontal: 16 }}>
      <Icon name="arrowRight" size={17} color="#3fcf8e" />
      <T style={{ flex: 1, fontSize: 14, color: C.muted, lineHeight: 20 }}>{body} <T style={{ fontSize: 11.5, color: C.muted }}>{saat}</T></T>
      {can && <Pressable accessibilityRole="button" accessibilityLabel={`${displayName(j.n!)} kişisine selam ver`} onPress={() => { selamVerildi.add(m.id); tick(x => x + 1); send(`@${j.n} 👋 hoş geldin!`); }}
        style={{ paddingVertical: 6, paddingHorizontal: 10, borderRadius: 9, backgroundColor: C.card, borderWidth: 1, borderColor: C.line }}><T style={{ fontSize: 12.5, fontFamily: F.black }}>👋 Selam ver</T></Pressable>}
    </View>
  );
}
function SysRow({ m, chId }: { m: Msg; chId?: string }) {
  if (m.kind === 'system' && m.sj) return <SysJoin m={m} chId={chId} />;
  if (m.kind === 'call') return <AramaKaydi m={m} chId={chId} />;
  const text = m.text || '';
  if (!text) return null;
  if (m.kind === 'daily') return <GununSorusu text={text} />;
  if (m.kind === 'birthday') return <DogumGunu ad={text} />;
  return (
    <View style={{ paddingVertical: 6, paddingHorizontal: 14, alignItems: 'center' }}>
      <T style={{ fontSize: 13, color: C.muted, textAlign: 'center', fontFamily: F.bold }}>{text}</T>
    </View>
  );
}

// Mesajı sola kaydır: yanıtla (Discord gibi). Sağa kaydırma ekranın kendi hareketi: oda listesine dön.
function SwipeReply({ onReply, children }: { onReply?: () => void; children: React.ReactNode }) {
  const [x] = useState(() => new Animated.Value(0));
  const cb = useRef(onReply);
  useEffect(() => { cb.current = onReply; });
  const armed = useRef(false);
  // PanResponder'ın işleyicileri ref'leri sadece hareket anında okur (render sırasında değil)
  // eslint-disable-next-line react-hooks/refs
  const pr = useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) => !!cb.current && g.dx < -14 && Math.abs(g.dx) > Math.abs(g.dy) * 2.2,
    onPanResponderTerminationRequest: () => false,
    onPanResponderMove: (_, g) => {
      const v = Math.min(0, Math.max(-90, g.dx)); x.setValue(v);
      if (v < -64 && !armed.current) { armed.current = true; if (Platform.OS !== 'web') Vibration.vibrate(10); } else if (v >= -64) armed.current = false;
    },
    onPanResponderRelease: (_, g) => { if (g.dx < -64) cb.current?.(); armed.current = false; Animated.spring(x, { toValue: 0, useNativeDriver: true, bounciness: 6 }).start(); },
    onPanResponderTerminate: () => { armed.current = false; Animated.spring(x, { toValue: 0, useNativeDriver: true }).start(); },
  }), [x]);
  if (!onReply) return <>{children}</>;
  return (
    <View>
      <Animated.View pointerEvents="none" style={{ position: 'absolute', right: 18, top: 0, bottom: 0, justifyContent: 'center', opacity: x.interpolate({ inputRange: [-64, -10], outputRange: [1, 0], extrapolate: 'clamp' }), transform: [{ scale: x.interpolate({ inputRange: [-90, -64, -10], outputRange: [1.1, 1, 0.6], extrapolate: 'clamp' }) }] }}>
        <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: C.field, alignItems: 'center', justifyContent: 'center' }}><Icon name="reply" size={17} color={C.accent} /></View>
      </Animated.View>
      <Animated.View style={{ transform: [{ translateX: x }] }} {...pr.panHandlers}>{children}</Animated.View>
    </View>
  );
}

function WhResim({ ad, url }: { ad: string; url: string | null }) {
  return (
    <View style={{ width: 40, height: 40, borderRadius: 20, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: C.field }}>
      {url ? <Image source={{ uri: url }} style={{ width: 40, height: 40 }} contentFit="cover" /> : <T style={{ fontFamily: F.black, fontSize: 17 }}>{(ad || '?').slice(0, 1).toLocaleUpperCase('tr')}</T>}
    </View>
  );
}

// Yanıt önizlemesine dokununca asıl mesaja gidilir (sohbet ekranı kendi atlama işlevini buraya verir)
let replyJump: ((mid: string) => void) | null = null;
export const setReplyJump = (f: ((mid: string) => void) | null) => { replyJump = f; };

export const Message = memo(function Message(p: { m: Msg; head: boolean; onLong: (m: Msg) => void; chId?: string; onThread?: (m: Msg) => void; onReply?: (m: Msg) => void }) {
  const { onReply, m } = p;
  const canReply = !!onReply && !m.ephemeral && (!!m.author || m.kind === 'bot') && m.kind !== 'system' && m.kind !== 'daily' && m.kind !== 'call';
  return <SwipeReply onReply={canReply ? () => onReply!(m) : undefined}><MessageBody {...p} /></SwipeReply>;
});

const MessageBody = memo(function MessageBody({ m, head, onLong, chId, onThread }: { m: Msg; head: boolean; onLong: (m: Msg) => void; chId?: string; onThread?: (m: Msg) => void; onReply?: (m: Msg) => void }) {
  const me = useKanka(s => s.me);
  const u = useKanka(s => (m.author ? s.users[m.author] : undefined));
  // Sunucu odasında yazanın rol simgesi (en üstteki simgeli rolü), webdeki gibi isminin yanında
  const rIcon = useKanka(s => {
    const cid = chId || m.channelId; if (!m.author || !cid || /^(dm|g):/.test(cid)) return null;
    const sv = s.servers.find(x => x.channels.some(c => c.id === cid)); if (!sv) return null;
    const mine = sv.memberRoles?.[m.author] || [];
    return (sv.customRoles || []).find(r => r.icon && mine.includes(r.id))?.icon || null;
  });
  const repDec = useKanka(s => (m.replyTo?.enc ? s.dec[m.replyTo.id] : undefined));
  const blocked = useKanka(s => !!m.author && s.blocked.includes(m.author));
  const [showB, setShowB] = useState(false);
  const uzun = useCallback(() => onLong(m), [onLong, m]);
  // Beni ilgilendiren mesaj (webdeki gibi sarı vurgu): @adım, @herkes/@everyone, @burada/@here, rollerimden biri ya da bana yanıt
  const bana = useKanka(s => {
    const ben = s.me; if (!ben || !m.author || m.author === ben || m.kind === 'bot') return false;
    if (m.replyTo?.author === ben) return true;
    const d = m.enc ? s.dec[m.id] : undefined, t = m.enc ? (d && 'inner' in d ? String(d.inner.t || '') : '') : m.text || '';
    if (!t.includes('@')) return false;
    const n = t.toLocaleLowerCase('tr').replace(/https?:\/\/\S+/g, ' ');
    if (/@(everyone|herkes|here|burada)(?![\p{L}\p{N}_.-])/u.test(n)) return true;
    const kac = (x: string) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (new RegExp('@' + kac(ben.toLocaleLowerCase('tr')) + '(?![\\p{L}\\p{N}_.-])', 'u').test(n)) return true;
    const cid = chId || m.channelId; if (!cid || /^(dm|g):/.test(cid)) return false;
    const sv = s.servers.find(x => x.channels.some(c => c.id === cid)), mine = sv?.memberRoles?.[ben] || [];
    return !!sv?.customRoles?.some(r => mine.includes(r.id) && n.includes('@' + r.name.toLocaleLowerCase('tr')));
  });
  const repText = m.replyTo?.enc ? (repDec && 'inner' in repDec ? String(repDec.inner.t || 'Dosya') : 'Şifreli mesaj') : m.replyTo?.text;
  if (!m.author && m.kind !== 'bot') return <SysRow m={m} chId={chId} />;
  if (m.kind === 'system' || m.kind === 'daily' || m.kind === 'call') return <SysRow m={m} chId={chId} />;
  const author = m.author || 'Kanka Bot';
  const wh = m.kind === 'bot' ? m.wh : undefined; // webhook: kendi adı ve resmi (Kanka Bot değil)
  const name = wh?.name || u?.displayName || author;
  const person = !!m.author && m.kind !== 'bot'; // kendi profilin de açılır; geliştirici botlarının da (bot bilgisi)
  if (blocked && !showB) return (
    <Pressable accessibilityRole="button" accessibilityLabel="Engellediğin kişinin mesajı, göstermek için dokun" onPress={() => setShowB(true)} style={{ paddingHorizontal: 64, paddingVertical: 4 }}>
      <T style={{ fontSize: 12.5, color: C.faint, fontStyle: 'italic' }}>Engellediğin kişinin mesajı · göster</T>
    </Pressable>
  );
  return (
    <UzunBas.Provider value={uzun}>
    <Pressable onLongPress={uzun} delayLongPress={300} accessibilityHint="Seçenekler için basılı tut"
      style={({ pressed }) => ({ flexDirection: 'row', gap: 10, paddingHorizontal: 14, paddingTop: head ? 12 : 2, paddingBottom: 2, backgroundColor: pressed ? 'rgba(255,255,255,0.03)' : bana ? 'rgba(255,179,71,0.08)' : 'transparent', borderLeftWidth: bana ? 3 : 0, borderLeftColor: '#e5ff66' })}>
      <View style={{ width: 40 }}>{head && (person ? <Pressable accessibilityRole="button" accessibilityLabel={`${name} profilini aç`} onPress={() => openUser(author)}><Avatar name={author} size={40} /></Pressable> : wh ? <WhResim ad={wh.name} url={abs(wh.avatar)} /> : <Avatar name={author} size={40} />)}</View>
      <View style={{ flex: 1, minWidth: 0 }}>
        {m.inter && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 2 }}>
            <Avatar name={m.inter.user} size={16} />
            <T numberOfLines={1} style={{ flex: 1, fontSize: 12.5, color: C.muted }}><T style={{ fontSize: 12.5, fontFamily: F.heavy, color: C.ink2 }}>{displayName(m.inter.user)}</T> /{m.inter.cmd || ''} kullandı</T>
          </View>
        )}
        {m.replyTo && (
          <Pressable accessibilityRole="button" accessibilityLabel={`${displayName(m.replyTo.author)} kişisinin mesajına yanıt, asıl mesaja gitmek için dokun`} onPress={() => m.replyTo?.id && replyJump?.(m.replyTo.id)} hitSlop={4}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 2 }}>
            <Icon name="reply" size={13} color={C.muted} />
            <T numberOfLines={1} style={{ flex: 1, fontSize: 12.5, color: C.muted }}>
              <T style={{ fontSize: 12.5, fontFamily: F.heavy, color: C.ink2 }}>{displayName(m.replyTo.author)}</T> {repText}
            </T>
          </Pressable>
        )}
        {head && (
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
            {u?.nameStyle ? <Pressable disabled={!person} onPress={() => openUser(author)} style={{ flexShrink: 1 }}><StilliIsim text={name} ns={u.nameStyle} style={{ fontFamily: F.black, fontSize: 15, color: m.color || u?.color || C.ink }} /></Pressable>
              : <T numberOfLines={1} onPress={person ? () => openUser(author) : undefined} style={{ flexShrink: 1, fontFamily: F.black, fontSize: 15, color: m.color || u?.color || C.ink }}>{name}</T>}
            {!!rIcon && <RoleIcon icon={rIcon} chId={chId || m.channelId} size={14} />}
            {!!m.author && <UserTag name={m.author} onPress={sid => router.push({ pathname: '/etiket', params: { sid } })} />}
            {(m.app || u?.bot || m.kind === 'bot') && <BotBadge verified={(m.kind === 'bot' && !wh) || !!m.appInfo?.dogrulandi || (typeof u?.bot === 'object' && !!u.bot.dogrulandi)} />}
            <T style={{ fontSize: 11.5, color: C.faint }}>{clock(m.time)}</T>
            {!!m.edited && <T style={{ fontSize: 11, color: C.faint }}>(düzenlendi)</T>}
          </View>
        )}
        <FwdTag m={m} />
        <Body m={m} me={me} chId={chId} />
        <ThreadChip m={m} onOpen={onThread} />
        <Reactions m={m} me={me} chId={chId} />
      </View>
    </Pressable>
    </UzunBas.Provider>
  );
});
