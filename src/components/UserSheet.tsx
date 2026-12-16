// Kullanıcı kartı: mesajdaki avatara/isme ya da üye listesine dokununca. Mesaj gönder, engelle, şikayet et.
import { UserTag } from './TagChip';
import { useEffect, useState } from 'react';
import { Alert, Linking, Pressable, View } from 'react-native';
import { Image } from 'expo-image';
import { kademe } from '@/lib/seviye';
import { LinearGradient } from 'expo-linear-gradient';
import { abs } from '@/lib/config';
import { router } from 'expo-router';
import { ask, blockUser, dmIdWith, friendAccept, friendRemove, friendRequest, mutuals, openUser, selectServer, useKanka, type Mutuals } from '@/lib/kanka';
import { REASONS } from '@/lib/report';
import { C, F } from '@/lib/theme';
import { Sheet, Row } from './AdminUI';
import { T, Button } from './ui';
import { Avatar } from './Avatar';
import { Icon } from './Icon';
import { BotBadge } from './BotParts';
import { Isim, ProfilEfekti } from '@/components/Kozmetik';
import { act, can } from '@/lib/admin';
import { RoleIcon } from './RoleIcon';
import { Medal, sortBadges } from './Medal';
import { ROZET_SVG, ROZET_NADIR_LIST, ROZET_NASIL, BASARIM_SIRA, BASARIM_AD, BASARIM_NASIL, BASARIM_BIRIM, KADEME } from '@/lib/rozet.gen';
import { RozetSayfasi } from './RozetSayfasi';
import { findChannel } from '@/lib/kanka';

// Bulunduğun sunucudaki rolleri; rol yönetme yetkin varsa buradan ver / al (Discord'daki gibi profil kartından)
function Roller({ name }: { name: string }) {
  const s = useKanka(st => { const f = st.cur ? findChannel(st.cur) : null; const sid = f?.server.id || st.selServer?.id; return sid ? st.servers.find(x => x.id === sid) || null : null; });
  const me = useKanka(st => st.me);
  const [edit, setEdit] = useState(false), [busy, setBusy] = useState<string | null>(null);
  if (!s || !s.members.includes(name)) return null;
  const all = (s.customRoles || []).filter(r => !r.bot && !r.managed);
  const mine = s.memberRoles?.[name] || [];
  const has = all.filter(r => mine.includes(r.id));
  const manage = can(s, 'manageRoles') && (name !== s.owner || s.owner === me);
  if (!has.length && !manage) return null;
  const toggle = async (rid: string, on: boolean) => {
    setBusy(rid);
    const e = await act('memberRoles', { serverId: s.id, name, roles: on ? [...new Set([...mine, rid])] : mine.filter(x => x !== rid) });
    setBusy(null); if (e) Alert.alert('Olmadı', e);
  };
  return (
    <View style={{ padding: 12, borderRadius: 12, backgroundColor: C.card, gap: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <T style={{ flex: 1, fontSize: 12, fontFamily: F.black, color: C.muted, letterSpacing: 0.5 }}>{`ROLLER · ${s.name.toLocaleUpperCase('tr')}`}</T>
        {manage && all.length > 0 && <Pressable accessibilityRole="button" onPress={() => setEdit(!edit)} hitSlop={8}><T style={{ fontSize: 13, fontFamily: F.heavy, color: C.accent }}>{edit ? 'Bitti' : 'Düzenle'}</T></Pressable>}
      </View>
      {edit ? (
        <View style={{ gap: 6 }}>
          {all.map(r => { const on = mine.includes(r.id); return (
            <Pressable key={r.id} accessibilityRole="checkbox" accessibilityState={{ checked: on, busy: busy === r.id }} accessibilityLabel={r.name} disabled={!!busy} onPress={() => toggle(r.id, !on)}
              style={({ pressed }) => ({ height: 44, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 10, borderRadius: 10, backgroundColor: pressed ? C.hover : C.field, opacity: busy && busy !== r.id ? 0.6 : 1 })}>
              <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: r.color || '#99aab5' }} />
              <RoleIcon icon={r.icon} /><T numberOfLines={1} style={{ flex: 1, fontFamily: F.heavy }}>{r.name}</T>
              <View style={{ width: 22, height: 22, borderRadius: 6, borderWidth: 2, borderColor: on ? C.accent : C.lineStrong, backgroundColor: on ? C.accent : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
                {on && <Icon name="check" size={14} color={C.onAccent} stroke={3} />}
              </View>
            </Pressable>
          ); })}
        </View>
      ) : has.length ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {has.map(r => (
            <View key={r.id} style={{ height: 28, paddingHorizontal: 10, borderRadius: 14, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: C.field }}>
              <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: r.color || '#99aab5' }} />
              <RoleIcon icon={r.icon} size={13} /><T style={{ fontSize: 13, fontFamily: F.heavy }}>{r.name}</T>
            </View>
          ))}
        </View>
      ) : <T style={{ fontSize: 13, color: C.faint }}>{"Rolü yok. Vermek için Düzenle'ye dokun."}</T>}
    </View>
  );
}

// Engelle / şikayet et düğmeleri (üye listesindeki kartta da kullanılır)
export function SafetyActions({ name, onDone }: { name: string; onDone?: () => void }) {
  const blocked = useKanka(s => s.blocked.includes(name));
  const u = useKanka(s => s.users[name]);
  const [rep, setRep] = useState(false);
  const shown = u?.displayName || name;
  const block = () => {
    if (blocked) { blockUser(name, false).then(e => e && Alert.alert('Olmadı', e)); return; }
    Alert.alert(`${shown} engellensin mi?`, 'Sana mesaj atamaz, seni arayamaz; arkadaşlığınız da kalkar. Kanallardaki mesajları senin için gizlenir. Engellediğini ona söylemeyiz.', [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Engelle', style: 'destructive', onPress: async () => { const e = await blockUser(name, true); if (e) Alert.alert('Olmadı', e); else onDone?.(); } },
    ]);
  };
  const send = async (reason: string) => {
    setRep(false);
    const r = await ask<{ error?: string; dup?: boolean }>('report', { kind: 'user', name, reason });
    Alert.alert(r?.error ? 'Gönderilemedi' : 'Teşekkürler', r?.error || (r?.dup ? 'Bu kişiyi zaten bildirmiştin.' : 'Şikayetin Kanka ekibine iletildi. Gerekirse engellemeyi de unutma.'));
  };
  if (rep) return (
    <View style={{ gap: 8 }}>
      <T style={{ fontFamily: F.black, fontSize: 16 }}>Neden şikayet ediyorsun?</T>
      <View style={{ borderRadius: 14, backgroundColor: C.card, overflow: 'hidden' }}>
        {REASONS.map(([k, l], i) => <Row key={k} title={l} onPress={() => send(k)} last={i === REASONS.length - 1} />)}
      </View>
      <Button kind="ghost" title="Vazgeç" onPress={() => setRep(false)} />
    </View>
  );
  return (
    <View style={{ flexDirection: 'row', gap: 8 }}>
      <Button kind={blocked ? 'ghost' : 'danger'} title={blocked ? 'Engeli kaldır' : 'Engelle'} style={{ flex: 1, height: 46 }} onPress={block} />
      <Button kind="danger" title="Şikayet et" style={{ flex: 1, height: 46 }} onPress={() => setRep(true)} />
    </View>
  );
}

type Compat = { uyum: number; muzik: number | null; oyun: number | null; arenaUyum: number | null; sanatci: string[]; oyunlar: string[]; arena: string[]; neden: string | string[] };
const SOCIAL: Record<string, [string, string, (h: string) => string]> = {
  instagram: ['Instagram', '#e1306c', h => `https://instagram.com/${h}`], tiktok: ['TikTok', '#25f4ee', h => `https://www.tiktok.com/@${h}`],
  youtube: ['YouTube', '#ff3b3b', h => `https://www.youtube.com/@${h}`], x: ['X', '#e7e9ea', h => `https://x.com/${h}`],
  twitch: ['Twitch', '#a970ff', h => `https://twitch.tv/${h}`], steam: ['Steam', '#66c0f4', h => `https://steamcommunity.com/id/${h}`],
  spotify: ['Spotify', '#1ed760', h => `https://open.spotify.com/user/${h}`],
};
const tarih = (t: number) => new Date(t).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });


// Zevk uyumu: müzik, oyun ve Arena geçmişine göre (iki taraftan biri kapattıysa gösterilmez)
function Uyum({ name }: { name: string }) {
  const [c, setC] = useState<{ n: string; c: Compat | null } | null>(null);
  useEffect(() => { ask<Compat | null>('compat', name).then(r => setC({ n: name, c: r || null })); }, [name]);
  const x = c?.n === name ? c.c : null;
  if (!x) return null;
  const bar = (l: string, v: number | null) => v == null ? null : (
    <View key={l} style={{ gap: 3 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><T style={{ fontSize: 12.5, color: C.muted }}>{l}</T><T style={{ fontSize: 12.5, fontFamily: F.heavy }}>%{v}</T></View>
      <View style={{ height: 6, borderRadius: 3, backgroundColor: C.field, overflow: 'hidden' }}><View style={{ width: `${v}%`, height: '100%', backgroundColor: C.accent }} /></View>
    </View>
  );
  return (
    <View accessible accessibilityLabel={`Uyumunuz yüzde ${x.uyum}`} style={{ padding: 12, borderRadius: 14, backgroundColor: C.card, gap: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <T style={{ fontFamily: F.black, fontSize: 26, color: C.accent }}>%{x.uyum}</T>
        <View style={{ flex: 1 }}><T style={{ fontFamily: F.black }}>Uyumunuz</T>{!!x.neden?.length && <T style={{ fontSize: 12.5, color: C.muted }}>{Array.isArray(x.neden) ? x.neden.slice(0, 3).join(' · ') : x.neden}</T>}</View>
      </View>
      {bar('Müzik', x.muzik)}{bar('Oyun', x.oyun)}{bar('Arena', x.arenaUyum)}
      {!!x.sanatci.length && <T style={{ fontSize: 12.5, color: C.ink2 }}>🎧 Ortak sanatçılar: {x.sanatci.join(', ')}</T>}
      {!!x.oyunlar.length && <T style={{ fontSize: 12.5, color: C.ink2 }}>🎮 Ortak oyunlar: {x.oyunlar.join(', ')}</T>}
      {!!x.arena.length && <T style={{ fontSize: 12.5, color: C.ink2 }}>{`🃏 Arena'da: ${x.arena.join(', ')}`}</T>}
    </View>
  );
}

// Şu an: oynadığı oyun ve dinlediği şarkı (masaüstü uygulaması ya da Last.fm bağlantısından)
const sure = (ms: number) => { const s = Math.max(0, Math.floor(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
export function Etkinlik({ a, baslik = true }: { a: NonNullable<import('@/lib/types').User['activities']>; baslik?: boolean }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const m = a.music, g = a.game;
  if (!m?.title && !g?.name) return null;
  const el = m?.start ? now - m.start : 0, dur = m?.dur && m.dur > 0 ? m.dur : 0;
  return (
    <View style={{ gap: 8 }}>
      {baslik && <T style={{ fontSize: 12, fontFamily: F.black, color: C.muted, letterSpacing: 0.5 }}>ŞU AN</T>}
      {!!g?.name && (
        <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center', padding: 12, borderRadius: 14, backgroundColor: C.card }}>
          <View style={{ width: 52, height: 52, borderRadius: 12, backgroundColor: C.field, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
            <Icon name="game" size={24} color={C.accent} />
            {!!(g.rich?.img || g.cover) && <Image source={{ uri: g.rich?.img || g.cover }} style={{ position: 'absolute', width: 52, height: 52 }} contentFit="cover" accessibilityIgnoresInvertColors />}
          </View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <T style={{ fontSize: 12, color: C.muted, fontFamily: F.heavy }}>Oynuyor</T>
            <T numberOfLines={1} style={{ fontFamily: F.black, fontSize: 15.5 }}>{g.name}</T>
            {(() => { // oyunun kendi servisinden ayrıntılar (LoL: şampiyon, mod, derece, KDA), webdeki gibi
              const r = g.rich; const st = r?.start || g.start;
              const l1 = [r?.champ, r?.mode || r?.map, r?.rank].filter(Boolean).join(' · ') || g.detail || '';
              const l2 = [r?.phase || r?.state, r?.kda ? `${r.kda[0]}/${r.kda[1]}/${r.kda[2]}` : '', r?.extra, st ? `${Math.max(1, Math.round((now - st) / 60e3))} dk` : ''].filter(Boolean).join(' · ');
              return <>{!!l1 && <T numberOfLines={1} style={{ fontSize: 12.5, color: C.ink2 }}>{l1}</T>}{!!l2 && <T numberOfLines={1} style={{ fontSize: 12.5, color: C.muted }}>{l2}</T>}</>;
            })()}
          </View>
        </View>
      )}
      {!!m?.title && (
        <Pressable accessibilityRole={m.url ? 'link' : undefined} accessibilityLabel={`Dinliyor: ${m.title}${m.artist ? ', ' + m.artist : ''}`} disabled={!m.url} onPress={() => m.url && Linking.openURL(m.url)}
          style={{ padding: 12, borderRadius: 14, backgroundColor: m.src === 'kanka' ? 'rgba(255,78,69,0.08)' : 'rgba(30,215,96,0.08)', borderWidth: 1, borderColor: m.src === 'kanka' ? 'rgba(255,78,69,0.22)' : 'rgba(30,215,96,0.22)', gap: 10 }}>
          <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
            {m.art ? <Image source={{ uri: m.art }} style={{ width: 56, height: 56, borderRadius: 10 }} contentFit="cover" />
              : <View style={{ width: 56, height: 56, borderRadius: 10, backgroundColor: C.field, alignItems: 'center', justifyContent: 'center' }}><Icon name="headphones" size={24} color="#1ed760" /></View>}
            <View style={{ flex: 1, minWidth: 0 }}>
              <T style={{ fontSize: 12, color: m.src === 'kanka' ? '#ff4e45' : '#1ed760', fontFamily: F.heavy }}>{m.src === 'kanka' ? 'Birlikte dinliyor' : 'Dinliyor'}</T>
              <T numberOfLines={1} style={{ fontFamily: F.black, fontSize: 15.5 }}>{m.title}</T>
              {!!m.artist && <T numberOfLines={1} style={{ fontSize: 13, color: C.ink2 }}>{m.artist}</T>}
              {!!m.album && <T numberOfLines={1} style={{ fontSize: 12, color: C.muted }}>{m.album}</T>}
            </View>
          </View>
          {dur ? (
            <View style={{ gap: 4 }}>
              <View style={{ height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.12)', overflow: 'hidden' }}><View style={{ width: `${Math.min(100, (el / dur) * 100)}%`, height: 4, backgroundColor: '#1ed760' }} /></View>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><T style={{ fontSize: 11, color: C.muted }}>{sure(Math.min(el, dur))}</T><T style={{ fontSize: 11, color: C.muted }}>{sure(dur)}</T></View>
            </View>
          ) : null}
        </Pressable>
      )}
    </View>
  );
}

// Başarımlar: kademeli (Bronz/Gümüş/Altın) kolay kazanılanlar; webdeki profil bölümünün aynısı
function Basarimlar({ u, ben, onOpen }: { u?: import('@/lib/types').User; ben: boolean; onOpen: (k: string) => void }) {
  const a = u?.ach; if (!a) return null;
  const list = BASARIM_SIRA.filter(k => a[k] && (ben || a[k][0] > 0)).sort((x, y) => a[y][0] - a[x][0]);
  if (!list.length) return null;
  const got = BASARIM_SIRA.filter(k => (a[k]?.[0] || 0) > 0).length;
  return (
    <View style={{ gap: 8 }}>
      <T style={{ fontSize: 12, fontFamily: F.black, color: C.muted, letterSpacing: 0.5 }}>BAŞARIMLAR <T style={{ fontSize: 12, color: C.faint }}>{got}/{BASARIM_SIRA.length}</T></T>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {list.map(k => {
          const [tier, v, next] = a[k], kd = KADEME[tier], unit = BASARIM_BIRIM[k], multi = !!unit;
          const sub = !tier ? BASARIM_NASIL[k] || ROZET_NASIL[k] || '' : !multi ? 'Kazanıldı' : k === 'kurucu' ? `${v} üye${next ? ' · sonraki: ' + next : ' · en üst kademe'}` : next ? `${v.toLocaleString('tr-TR')} ${unit} · sonraki: ${next.toLocaleString('tr-TR')}` : `${v.toLocaleString('tr-TR')} ${unit} · en üst kademe`;
          return (
            <Pressable key={k} accessibilityRole="button" accessibilityLabel={`${BASARIM_AD[k]} başarımı${kd ? ', ' + kd[0] : ', kilitli'}`} onPress={() => onOpen(k)}
              style={({ pressed }) => ({ width: '48.5%', flexDirection: 'row', gap: 8, alignItems: 'center', padding: 10, borderRadius: 14, backgroundColor: C.card, borderWidth: 1, borderColor: kd ? kd[1] + '55' : 'transparent', opacity: pressed ? 0.8 : 1 })}>
              <View style={{ opacity: tier ? 1 : 0.35 }}><Medal k={k} size={34} still /></View>
              <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, flexWrap: 'wrap' }}>
                  <T numberOfLines={1} style={{ fontFamily: F.black, fontSize: 13.5, flexShrink: 1 }}>{BASARIM_AD[k]}</T>
                  {multi && !!kd && <T style={{ fontFamily: F.black, fontSize: 10.5, color: kd[1] }}>{kd[0].toUpperCase()}</T>}
                </View>
                <T numberOfLines={2} style={{ fontSize: 11.5, color: C.muted, lineHeight: 15 }}>{sub}</T>
                {ben && multi && !!next && <View style={{ height: 4, borderRadius: 2, backgroundColor: C.field, overflow: 'hidden', marginTop: 2 }}><View style={{ height: 4, width: `${Math.min(100, Math.round((v / next) * 100))}%`, backgroundColor: kd ? kd[1] : C.accent }} /></View>}
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export function UserSheet() {
  const name = useKanka(s => s.userSheet);
  const me = useKanka(s => s.me);
  const u = useKanka(s => (name ? s.users[name] : undefined));
  const blocked = useKanka(s => !!name && s.blocked.includes(name));
  const fs = useKanka(s => (!name ? 'none' : name === s.me ? 'me' : s.friends.includes(name) ? 'friend' : s.reqIn.includes(name) ? 'in' : s.reqOut.includes(name) ? 'out' : 'none'));
  const [mu, setMu] = useState<{ n: string; m: Mutuals } | null>(null);
  const [bOpen, setBOpen] = useState<string | null>(null), [more, setMore] = useState(false);
  const badgeInfo = useKanka(s => s.badgeInfo);
  const curSrv = useKanka(s => { const f = s.cur ? findChannel(s.cur) : null; return f?.server || null; });
  useEffect(() => { if (name && name !== me && !u?.bot) mutuals(name).then(m => setMu({ n: name, m })); }, [name, me, u?.bot]);
  const close = () => openUser(null);
  if (!name) return null;
  const m = mu?.n === name ? mu.m : null;
  const friendBtn = async () => {
    if (fs === 'friend') return Alert.alert('Arkadaşlıktan çıkar', `${u?.displayName || name} arkadaş listenden çıkarılsın mı?`, [{ text: 'Vazgeç', style: 'cancel' }, { text: 'Çıkar', style: 'destructive', onPress: () => friendRemove(name) }]);
    if (fs === 'out') return friendRemove(name);
    if (fs === 'in') { const e = await friendAccept(name); if (e) Alert.alert('Olmadı', e); return; }
    const r = await friendRequest(name); if (r.error) Alert.alert('Gönderilemedi', r.error);
  };
  const [c1, c2] = u?.theme?.length ? u.theme : [u?.color || '#ff8a4c', '#5b2a86'];
  const banner = abs(u?.bannerImg);
  const shown = sortBadges(u?.badges || []).filter(k => ROZET_SVG[k] && ROZET_NADIR_LIST.includes(k)); // ismin yanında sadece nadir rozetler; kolay kazanılanlar Başarımlar'da
  const owner = !!curSrv && curSrv.owner === name;
  const socials = Object.entries(u?.socials || {}).filter(([k, h]) => SOCIAL[k] && typeof h === 'string' && h.trim()) as [string, string][];
  const bot = u?.bot ? (typeof u.bot === 'object' ? u.bot : {}) as { dogrulandi?: boolean; sahip?: string | null } : name === 'Kanka Bot' ? { dogrulandi: true, sahip: null } : null;
  return (
    <Sheet open onClose={close} buyur>
      <View style={{ marginHorizontal: -16, marginTop: -16 }}>
        <View style={{ height: 96, overflow: 'hidden', borderTopLeftRadius: 4, borderTopRightRadius: 4 }}>
          {banner ? <Image source={{ uri: banner }} style={{ position: 'absolute', inset: 0 }} contentFit="cover" />
            : <LinearGradient colors={[c1, c2]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ position: 'absolute', inset: 0 }} />}
          <ProfilEfekti id={u?.effect} h={96} />
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 10, paddingHorizontal: 16, marginTop: -46 }}>
          <View style={{ padding: 5, borderRadius: 60, backgroundColor: C.panel }}><Avatar name={name} size={84} status /></View>
          {shown.length > 0 && (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4, padding: 6, marginBottom: 6, borderRadius: 14, backgroundColor: 'rgba(9,9,11,0.88)', borderWidth: 1, borderColor: C.line, maxWidth: 200 }}>
              {shown.map(k => (
                <Pressable key={k} accessibilityRole="button" accessibilityLabel={`${badgeInfo[k]?.[1] || k} rozeti`} onPress={() => setBOpen(k)} hitSlop={3}>
                  <Medal k={k} size={26} />
                </Pressable>
              ))}
            </View>
          )}
        </View>
      </View>
      <View style={{ gap: 2 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <Isim name={name} style={{ flexShrink: 1, fontFamily: F.black, fontSize: 22, color: C.ink }} />
          {owner && <Icon name="crown" size={17} color="#facc15" />}
          {!!u?.sp && <View style={{ height: 22, paddingHorizontal: 8, borderRadius: 7, backgroundColor: 'rgba(212,255,0,0.15)', flexDirection: 'row', alignItems: 'center', gap: 3 }}><T style={{ fontSize: 11, fontFamily: F.black, color: C.accent }}>⚡ SPARK</T></View>}
          {bot && <BotBadge verified={!!bot.dogrulandi} />}
          {!bot && !!u?.level && <Pressable accessibilityRole="button" accessibilityLabel={`Seviye ${u.level}, seviye panelini aç`} hitSlop={6} onPress={() => { close(); router.push({ pathname: '/seviye' as any, params: { ad: name } }); }}
            style={{ height: 22, paddingHorizontal: 8, borderRadius: 7, backgroundColor: kademe(u.level)[2] + '26', justifyContent: 'center' }}><T style={{ fontSize: 11.5, fontFamily: F.black, color: kademe(u.level)[2] }}>Sv {u.level}</T></Pressable>}
          <UserTag name={name} big onPress={sid => { close(); router.push({ pathname: '/etiket', params: { sid } }); }} />
        </View>
        <T style={{ color: C.muted }}>@{name}{u?.pronouns ? ' · ' + u.pronouns : ''}{blocked ? ' · engelledin' : ''}</T>
      </View>
      {!!u?.status && <View style={{ padding: 12, borderRadius: 12, backgroundColor: C.card }}><T style={{ color: C.ink2 }}>{u.status}</T></View>}
      {!!u?.activities && <Etkinlik a={u.activities} />}
      {name !== me && !blocked && !bot && (
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Button title="Mesaj" style={{ flex: 1 }} icon={<Icon name="chat" size={18} color={C.onAccent} />} onPress={() => { close(); router.push({ pathname: '/kanal/[id]', params: { id: dmIdWith(me || '', name) } }); }} />
          <Button kind={fs === 'none' || fs === 'in' ? 'primary' : 'ghost'} style={{ flex: 1 }} onPress={friendBtn}
            title={fs === 'friend' ? 'Arkadaşsınız ✓' : fs === 'out' ? 'İstek gönderildi' : fs === 'in' ? 'İsteği kabul et' : 'Arkadaş ekle'}
            icon={fs === 'none' ? <Icon name="userAdd" size={18} color={C.onAccent} /> : undefined} />
          <Pressable accessibilityRole="button" accessibilityLabel="Diğer: engelle, şikayet et" onPress={() => setMore(!more)}
            style={{ width: 50, borderRadius: 14, backgroundColor: more ? C.accentSoft : C.card, alignItems: 'center', justifyContent: 'center' }}><Icon name="more" size={22} stroke={3} /></Pressable>
        </View>
      )}
      {name !== me && (more || blocked || !!bot) && <SafetyActions name={name} onDone={close} />}
      <RozetSayfasi k={bOpen} owner={name} onClose={() => setBOpen(null)} />
      {!bot && (!!u?.createdAt || !!u?.sp) && (
        <View style={{ padding: 12, borderRadius: 12, backgroundColor: C.card, gap: 6 }}>
          {!!u?.createdAt && <View style={{ flexDirection: 'row' }}><T style={{ flex: 1, color: C.muted, fontSize: 13.5 }}>Kanka üyesi</T><T style={{ fontFamily: F.heavy, fontSize: 13.5 }}>{tarih(u.createdAt)}</T></View>}
          {!!u?.sp && <View style={{ flexDirection: 'row' }}><T style={{ flex: 1, color: C.accent, fontSize: 13.5 }}>⚡ Spark üyesi</T><T style={{ fontFamily: F.heavy, fontSize: 13.5 }}>{tarih(u.sp)}</T></View>}
        </View>
      )}
      {!bot && <Basarimlar u={u} ben={name === me} onOpen={setBOpen} />}
      <Roller name={name} />
      {name !== me && !bot && <Uyum name={name} />}
      {!!u?.bio && (
        <View style={{ gap: 6 }}>
          <T style={{ fontSize: 12, fontFamily: F.black, color: C.muted, letterSpacing: 0.5 }}>HAKKIMDA</T>
          <T selectable style={{ color: C.ink2, lineHeight: 21 }}>{u.bio.replace(/\*\*(.+?)\*\*/g, '$1')}</T>
        </View>
      )}
      {socials.length > 0 && (
        <View style={{ gap: 6 }}>
          <T style={{ fontSize: 12, fontFamily: F.black, color: C.muted, letterSpacing: 0.5 }}>BAĞLANTILAR</T>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {socials.map(([k, h]) => { const d = SOCIAL[k]; return (
              <Pressable key={k} accessibilityRole="link" accessibilityLabel={`${d[0]}: ${h}`} onPress={() => Linking.openURL(d[2](h))}
                style={({ pressed }) => ({ height: 38, paddingHorizontal: 12, borderRadius: 12, backgroundColor: pressed ? C.hover : C.card, flexDirection: 'row', alignItems: 'center', gap: 8, maxWidth: '100%' })}>
                <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: d[1] }} />
                <T style={{ fontFamily: F.heavy, fontSize: 13.5 }}>{d[0]}</T>
                <T numberOfLines={1} style={{ fontSize: 13, color: C.muted, flexShrink: 1 }}>{h}</T>
              </Pressable>
            ); })}
          </View>
        </View>
      )}
      {bot && (
        <View style={{ padding: 12, borderRadius: 12, backgroundColor: C.card, gap: 6 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Icon name={bot.dogrulandi ? 'check' : 'zap'} size={16} color={bot.dogrulandi ? C.online : C.muted} />
            <T style={{ flex: 1, fontFamily: F.heavy }}>{name === 'Kanka Bot' ? 'Kanka\'nın resmi botu' : bot.dogrulandi ? 'Doğrulanmış bot' : 'Henüz doğrulanmamış bot'}</T>
          </View>
          {!!bot.sahip && <T style={{ fontSize: 13.5, color: C.muted }}>Geliştirici: <T style={{ fontSize: 13.5, fontFamily: F.heavy, color: C.ink2 }} onPress={() => openUser(bot.sahip!)}>@{bot.sahip}</T></T>}
          <T style={{ fontSize: 12.5, color: C.faint }}>Botların komutlarını mesaj kutusuna / yazarak görebilirsin.</T>
        </View>
      )}
      {!!m?.tkOy && (
        <View accessibilityLabel={`${m.tkOy} kişi iyi takım arkadaşı dedi`} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, padding: 10, borderRadius: 12, backgroundColor: 'rgba(61,220,132,0.1)' }}>
          <T style={{ fontSize: 16 }}>👍</T><T style={{ fontSize: 13, color: C.ink2 }}><T style={{ fontFamily: F.black }}>{m.tkOy}</T>{" kişi Takım Bul'da iyi takım arkadaşı dedi"}</T>
        </View>
      )}
      {!!m && (m.servers.length > 0 || m.friends.length > 0) && (
        <View style={{ padding: 12, borderRadius: 12, backgroundColor: C.card, gap: 8 }}>
          {m.servers.length > 0 && <>
            <T style={{ fontSize: 12, fontFamily: F.black, color: C.muted, letterSpacing: 0.5 }}>ORTAK SUNUCULAR — {m.servers.length}</T>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {m.servers.slice(0, 8).map(sv => (
                <Pressable key={sv.id} accessibilityRole="button" accessibilityLabel={sv.name} onPress={() => { close(); selectServer(sv.id); router.navigate('/'); }}
                  style={{ height: 30, paddingHorizontal: 10, borderRadius: 15, backgroundColor: C.field, justifyContent: 'center' }}>
                  <T numberOfLines={1} style={{ fontSize: 13, fontFamily: F.heavy, maxWidth: 150 }}>{sv.name}</T>
                </Pressable>
              ))}
            </View>
          </>}
          {m.friends.length > 0 && <>
            <T style={{ fontSize: 12, fontFamily: F.black, color: C.muted, letterSpacing: 0.5 }}>ORTAK ARKADAŞLAR — {m.friends.length}</T>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {m.friends.slice(0, 10).map(n => <Pressable key={n} accessibilityRole="button" accessibilityLabel={n} onPress={() => openUser(n)}><Avatar name={n} size={30} /></Pressable>)}
            </View>
          </>}
        </View>
      )}
      {name !== me && !blocked && !!bot && <Button title="Mesaj gönder" icon={<Icon name="chat" size={18} color={C.onAccent} />} onPress={() => { close(); router.push({ pathname: '/kanal/[id]', params: { id: dmIdWith(me || '', name) } }); }} />}
    </Sheet>
  );
}
