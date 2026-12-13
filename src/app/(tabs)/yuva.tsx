// Yuva: webdeki ana sayfanın telefon hali. Selam + seviye, kankalar şu an ne yapıyor, haftalık ses grafiği,
// seni bekleyenler (arkadaşlık istekleri, okunmamış bildirimler), haftanın sunucusu ve Keşfet'te yükselenler.
import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { Image } from 'expo-image';
import { router, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, F } from '@/lib/theme';
import { abs } from '@/lib/config';
import { activityText, ask, discover, displayName, friendAccept, friendRemove, joinInvite, openDM, selectServer, useKanka, useReady, type DiscoverItem, type InvitePeek } from '@/lib/kanka';
import { joinVoice } from '@/lib/voice';
import { T } from '@/components/ui';
import { Icon } from '@/components/Icon';
import { Avatar } from '@/components/Avatar';
import { Isim } from '@/components/Kozmetik';

type Yuva = { week: (number | null)[]; today: number; last: number; rank: number | null; potw: (InvitePeek & { badge?: string }) | null };
const GUNLER = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
const lvlFloor = (L: number) => 5 * (L - 1) ** 2; // sunucudaki seviye formülünün tersi
const hm = (m: number) => { const h = Math.floor(m / 60), mm = m % 60; return h ? `${h} sa${mm ? ` ${mm} dk` : ''}` : `${mm} dk`; };
const greet = () => { const h = new Date().getHours(); return h >= 5 && h < 12 ? 'Günaydın' : h >= 12 && h < 18 ? 'İyi günler' : h >= 18 && h < 23 ? 'İyi akşamlar' : 'İyi geceler'; };

function Card({ title, icon, right, children }: { title: string; icon: any; right?: string; children: React.ReactNode }) {
  return (
    <View style={{ borderRadius: 18, backgroundColor: C.card, padding: 14, gap: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Icon name={icon} size={17} color={C.accent} />
        <T accessibilityRole="header" style={{ flex: 1, fontFamily: F.black, fontSize: 15.5 }}>{title}</T>
        {!!right && <T style={{ fontSize: 12, fontFamily: F.black, color: C.accent }}>{right}</T>}
      </View>
      {children}
    </View>
  );
}
function Pill({ title, onPress, primary }: { title: string; onPress: () => void; primary?: boolean }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={title} onPress={onPress} hitSlop={6}
      style={({ pressed }) => ({ paddingHorizontal: 12, height: 32, borderRadius: 16, justifyContent: 'center', backgroundColor: primary ? C.accent : C.field, opacity: pressed ? 0.75 : 1 })}>
      <T style={{ fontSize: 12.5, fontFamily: F.black, color: primary ? C.onAccent : C.ink }}>{title}</T>
    </Pressable>
  );
}
function SrvIcon({ s, size = 40 }: { s: { name: string; icon?: string; iconImg?: string | null; bannerColor?: string | null }; size?: number }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size * 0.3, overflow: 'hidden', backgroundColor: s.bannerColor || C.hover, alignItems: 'center', justifyContent: 'center' }}>
      {s.iconImg ? <Image source={{ uri: abs(s.iconImg) || undefined }} style={{ width: '100%', height: '100%' }} contentFit="cover" />
        : <T style={{ fontFamily: F.black, fontSize: size * 0.42 }}>{s.icon || s.name.slice(0, 1)}</T>}
    </View>
  );
}

export default function YuvaScreen() {
  const insets = useSafeAreaInsets();
  const ready = useReady();
  const me = useKanka(s => s.me)!;
  const u = useKanka(s => s.meUser);
  const friends = useKanka(s => s.friends), reqIn = useKanka(s => s.reqIn);
  const presence = useKanka(s => s.presence), users = useKanka(s => s.users);
  const servers = useKanka(s => s.servers), voice = useKanka(s => s.voice), vLive = useKanka(s => s.vLive), myVoice = useKanka(s => s.myVoice);
  const [y, setY] = useState<Yuva | null>(null);
  const [disc, setDisc] = useState<DiscoverItem[]>([]);
  const [unseen, setUnseen] = useState(0);
  const [busy, setBusy] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const [yv, d, inb] = await Promise.all([ask<Yuva | null>('yuva'), discover(), ask<{ list?: { seen?: boolean }[] }>('inbox', null)]);
    if (yv) setY(yv);
    setDisc(d.list.filter(x => x.id !== 's1' && !x.joined).slice(0, 3));
    setUnseen((inb?.list || []).filter(x => !x.seen).length);
  }, []);
  useFocusEffect(useCallback(() => { if (ready) load(); }, [ready, load]));

  if (!u) return <View style={{ flex: 1, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator color={C.accent} /></View>;
  const lvl = u.level || 1, xp = u.xp || 0, lo = lvlFloor(lvl), hi = lvlFloor(lvl + 1), pct = Math.max(0, Math.min(100, Math.round(((xp - lo) / Math.max(1, hi - lo)) * 100)));
  const streak = typeof u.streak === 'number' ? u.streak : u.streak?.n || 0;
  const online = (n: string) => !!presence[n] && presence[n] !== 'offline';
  const voiceOf = (n: string) => { for (const sv of servers) for (const c of sv.channels) if ((voice[c.id] || []).includes(n)) return { sv, c }; return null; };

  // kankalar şu an: yayında > seste > oyunda > çevrimiçi
  const acts = friends.filter(online).map(n => {
    const v = voiceOf(n), live = !!v && (vLive[v.c.id] || []).includes(n), g = users[n]?.activities?.game?.name || '';
    const w = live ? 4 : v ? 3 : g ? 2 : 1;
    const line = live ? `Yayında · ${v!.sv.name} › ${v!.c.name}` : v ? `Seste · ${v.c.name}${(voice[v.c.id] || []).length > 1 ? ` · ${(voice[v.c.id] || []).length} kişi` : ''}`
      : g ? `${g} oynuyor` : users[n]?.status || activityText(users[n]) || 'Çevrimiçi';
    return { n, w, line, v, live };
  }).sort((a, b) => b.w - a.w);
  const inVoice = acts.filter(a => a.v).length, playing = acts.filter(a => a.w === 2).length;
  const sub = inVoice || playing ? [inVoice && `${inVoice} arkadaşın seste`, playing && `${playing} kişi oyunda`].filter(Boolean).join(', ') + '.'
    : friends.length ? 'Kankaların şu an sakin.' : 'Arkadaş ekleyince burada ne yaptıklarını görürsün.';
  // arkadaşı olmayan dolu odalar da görünsün
  const rooms = servers.flatMap(sv => sv.channels.filter(c => (voice[c.id] || []).length && !(voice[c.id] || []).some(n => friends.includes(n))).map(c => ({ sv, c, who: voice[c.id] })))
    .sort((a, b) => b.who.length - a.who.length).slice(0, Math.max(0, 4 - acts.length));

  const goVoice = async (sid: string, ch: string) => {
    if (myVoice === ch) return router.push('/ses');
    setBusy(ch); const r = await joinVoice(ch); setBusy(null);
    if (r.error) return Alert.alert('Katılamadın', r.error);
    selectServer(sid); router.push('/ses');
  };
  const hi2 = async (n: string) => { const r = await openDM(n); if (r.id) router.push({ pathname: '/kanal/[id]', params: { id: r.id } }); else Alert.alert('Açılamadı', r.error || ''); };
  const goSrv = async (s: InvitePeek) => {
    if (!s.joined) { setBusy(s.id); const r = await joinInvite(s.invite); setBusy(null); if (r.error) return Alert.alert('Katılamadın', r.error); }
    selectServer(s.id); router.navigate('/');
  };
  const tot = y ? y.week.reduce<number>((a, x) => a + (x || 0), 0) : 0, mx = y ? Math.max(30, ...y.week.map(x => x || 0)) : 30;
  const diff = y?.last ? Math.round(((tot - y.last) / y.last) * 100) : null;
  const pw = y?.potw;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: 14, paddingBottom: 110, gap: 12 }}
      refreshControl={<RefreshControl refreshing={refreshing} tintColor={C.accent} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} />}>
      {/* selam + seviye */}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Avatar name={me} size={54} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <T style={{ fontFamily: F.black, fontSize: 19 }}>{greet()}</T><Isim name={me} style={{ flexShrink: 1, fontFamily: F.black, fontSize: 19, color: C.ink }} />
          </View>
          <T style={{ color: C.muted, fontSize: 13.5 }}>{sub}</T>
        </View>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel={`Seviye ${lvl}, ${lvl + 1}. seviyeye yüzde ${pct}. Seviye panelini aç`} onPress={() => router.push('/seviye' as any)} style={({ pressed }) => ({ borderRadius: 14, backgroundColor: pressed ? C.hover : C.card, padding: 12, gap: 8 })}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <T style={{ fontFamily: F.black }}>Sv {lvl}</T><T style={{ color: C.muted, fontSize: 12.5 }}>{`Sv ${lvl + 1}'e %${pct}`}</T>
        </View>
        <View style={{ height: 8, borderRadius: 4, backgroundColor: C.field, overflow: 'hidden' }}><View style={{ width: `${pct}%`, height: '100%', backgroundColor: C.accent }} /></View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {[streak ? `🔥 ${streak} gün seri` : null, tot ? `⏱ Bu hafta seste ${hm(tot)}` : null, y?.rank ? `🏆 Kanka HQ'da ${y.rank}. sıradasın` : null].filter(Boolean).map(c => (
            <View key={c!} style={{ paddingHorizontal: 9, height: 26, borderRadius: 13, backgroundColor: C.field, justifyContent: 'center' }}><T style={{ fontSize: 12, fontFamily: F.heavy }}>{c}</T></View>
          ))}
        </View>
      </Pressable>

      {/* seni bekleyenler */}
      <Card title="Seni bekleyenler" icon="bell" right={reqIn.length + unseen ? String(reqIn.length + unseen) : undefined}>
        {reqIn.map(n => (
          <View key={n} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Avatar name={n} size={36} />
            <T numberOfLines={2} style={{ flex: 1, fontSize: 13.5 }}><T style={{ fontFamily: F.black, fontSize: 13.5 }}>{displayName(n)}</T> sana arkadaşlık isteği gönderdi</T>
            <Pill title="Kabul" primary onPress={async () => { const e = await friendAccept(n); if (e) Alert.alert('Olmadı', e); }} />
            <Pill title="Reddet" onPress={() => friendRemove(n)} />
          </View>
        ))}
        {unseen > 0 && (
          <Pressable accessibilityRole="button" onPress={() => router.navigate('/bildirimler')} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: C.accentSoft, alignItems: 'center', justifyContent: 'center' }}><Icon name="bell" size={17} color={C.accent} /></View>
            <T style={{ flex: 1, fontSize: 13.5 }}><T style={{ fontFamily: F.black, fontSize: 13.5 }}>{unseen} yeni bildirim</T> · etiketlenmeler ve yanıtlar</T>
            <Icon name="chevron" size={16} color={C.muted} />
          </Pressable>
        )}
        {!reqIn.length && !unseen && <T style={{ color: C.muted, fontSize: 13.5 }}>Her şey yolunda, bekleyen bir şey yok ✓</T>}
      </Card>

      {/* kankalar şu an */}
      <Card title="Şu an kankalar" icon="users" right={acts.length ? `${acts.length} aktif` : undefined}>
        {acts.slice(0, 6).map(a => (
          <View key={a.n} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Avatar name={a.n} size={38} status />
            <View style={{ flex: 1, minWidth: 0 }}>
              <Isim name={a.n} style={{ fontFamily: F.black, fontSize: 14, color: C.ink }} />
              <T numberOfLines={1} style={{ fontSize: 12.5, color: a.live ? C.danger : a.v ? C.online : C.muted }}>{a.line}</T>
            </View>
            {a.v ? (myVoice === a.v.c.id ? <T style={{ fontSize: 12, fontFamily: F.black, color: C.online }}>Buradasın</T>
              : <Pill title={busy === a.v.c.id ? '…' : a.live ? 'İzle' : 'Katıl'} primary onPress={() => goVoice(a.v!.sv.id, a.v!.c.id)} />)
              : <Pill title="Selam ver 👋" onPress={() => hi2(a.n)} />}
          </View>
        ))}
        {rooms.map(r => (
          <View key={r.c.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <View style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: C.field, alignItems: 'center', justifyContent: 'center' }}><Icon name="speaker" size={18} color={C.online} /></View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <T numberOfLines={1} style={{ fontFamily: F.black, fontSize: 14 }}>{r.c.name}</T>
              <T numberOfLines={1} style={{ fontSize: 12.5, color: C.muted }}>{r.sv.name} · {r.who.length} kişi</T>
            </View>
            {myVoice === r.c.id ? <T style={{ fontSize: 12, fontFamily: F.black, color: C.online }}>Buradasın</T> : <Pill title="Katıl" onPress={() => goVoice(r.sv.id, r.c.id)} />}
          </View>
        ))}
        {!acts.length && !rooms.length && <T style={{ color: C.muted, fontSize: 13.5 }}>Şu an kimse aktif değil. Bir sesli odaya girince arkadaşların burada seni görür.</T>}
        {/* haftalık ses grafiği */}
        {!!y && (
          <View style={{ gap: 6, paddingTop: 4, borderTopWidth: 1, borderTopColor: C.line }}>
            <T style={{ fontSize: 12.5, color: C.muted }}><T style={{ fontSize: 12.5, fontFamily: F.black, color: C.ink }}>Bu hafta seste </T>{tot ? hm(tot) : 'henüz yok'}{diff != null ? ` · geçen haftadan %${Math.abs(diff)} ${diff >= 0 ? 'fazla' : 'az'}` : ''}</T>
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6, height: 78 }}>
              {GUNLER.map((d, i) => {
                const m = y.week[i];
                return (
                  <View key={d} accessible accessibilityLabel={`${d}: ${m == null ? 'henüz gelmedi' : hm(m)}`} style={{ flex: 1, alignItems: 'center', gap: 4 }}>
                    <View style={{ width: '100%', height: m == null ? 4 : Math.max(4, Math.round((m / mx) * 56)), borderRadius: 4, backgroundColor: m == null ? C.field : i === y.today ? C.accent : C.accent + '66' }} />
                    <T style={{ fontSize: 10.5, color: i === y.today ? C.accent : C.faint, fontFamily: F.heavy }}>{d}</T>
                  </View>
                );
              })}
            </View>
          </View>
        )}
      </Card>

      {/* haftanın sunucusu */}
      {!!pw && (
        <Card title="Haftanın sunucusu" icon="star">
          {!!pw.banner && <Image source={{ uri: abs(pw.banner) || undefined }} style={{ height: 80, borderRadius: 12 }} contentFit="cover" />}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <SrvIcon s={pw} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <T numberOfLines={1} style={{ fontFamily: F.black, fontSize: 15 }}>{pw.name}</T>
              <T style={{ fontSize: 12.5, color: C.muted }}>{pw.members} üye · {pw.online} çevrimiçi</T>
            </View>
            <Pill title={busy === pw.id ? '…' : pw.joined ? 'Git' : 'Katıl'} primary onPress={() => goSrv(pw)} />
          </View>
          {!!pw.description && <T numberOfLines={3} style={{ fontSize: 13, color: C.ink2 }}>{pw.description}</T>}
        </Card>
      )}

      {/* keşfet'te yükselenler */}
      {disc.length > 0 && (
        <Card title="Keşfet'te yükselenler" icon="search">
          {disc.map(d => (
            <Pressable key={d.id} accessibilityRole="button" accessibilityLabel={`${d.name}, ${d.members} üye`} onPress={() => goSrv(d)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <SrvIcon s={d} size={36} />
              <View style={{ flex: 1, minWidth: 0 }}>
                <T numberOfLines={1} style={{ fontFamily: F.black, fontSize: 14 }}>{d.name}</T>
                <T numberOfLines={1} style={{ fontSize: 12.5, color: C.muted }}>{d.members} üye{d.description ? ' · ' + d.description : ''}</T>
              </View>
              <Icon name="chevron" size={16} color={C.muted} />
            </Pressable>
          ))}
          <Pill title="Tümünü keşfet" onPress={() => router.push('/kesfet')} />
        </Card>
      )}

      {/* hızlı başlangıç: arkadaşı az olanlar */}
      {friends.length < 3 && (
        <Card title="Kanka'yı birlikte kullan" icon="sparkle">
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            <Pill title="Arkadaş ekle" primary onPress={() => router.push('/arkadaslar')} />
            <Pill title="Sunucu kur" onPress={() => router.push('/sunucu-ekle')} />
            <Pill title="Keşfet" onPress={() => router.push('/kesfet')} />
          </View>
        </Card>
      )}
    </ScrollView>
  );
}
