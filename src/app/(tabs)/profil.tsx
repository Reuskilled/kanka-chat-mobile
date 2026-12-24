import { useState } from 'react';
import { Pressable, ScrollView, View, Linking } from 'react-native';
import { router } from 'expo-router';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Medal, sortBadges } from '@/components/Medal';
import { ROZET_SVG, ROZET_NADIR_LIST } from '@/lib/rozet.gen';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, F, statusColor } from '@/lib/theme';
import { Sheet, Row as AdminRow } from '@/components/AdminUI';
import { NelerYeniSheet } from '@/components/NelerYeni';
import { Etkinlik } from '@/components/UserSheet';
import { HesapSheet } from '@/components/Hesaplar';
import { abs, SERVER, APP_VERSION } from '@/lib/config';
import { fire, logout, openUser, useKanka, useSparkSatis } from '@/lib/kanka';
import { T, IconButton } from '@/components/ui';
import { Icon } from '@/components/Icon';
import { ybDegis } from '@/components/Yilbasi';
import { useYb, useYbAcik } from '@/lib/yilbasi';
import { Avatar } from '@/components/Avatar';
import { EntrySheet } from '@/components/EntrySheet';

const STATUS: Record<string, string> = { online: 'Çevrimiçi', idle: 'Boşta', dnd: 'Rahatsız etmeyin', invisible: 'Görünmez' };
const STATUS_SUB: Record<string, string> = { online: '', idle: 'Uzakta görünürsün', dnd: 'Bildirimler sessize alınır', invisible: 'Çevrimdışı görünürsün ama her şeyi kullanabilirsin' };

function Row({ icon, label, value, onPress, danger }: { icon: string; label: string; value?: string; onPress?: () => void; danger?: boolean }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => ({ height: 52, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, backgroundColor: pressed ? C.hover : 'transparent' })}>
      <Icon name={icon} size={20} color={danger ? '#f87171' : C.muted} />
      <T style={{ flex: 1, fontFamily: F.bold, fontSize: 15, color: danger ? '#f87171' : C.ink }}>{label}</T>
      {!!value && <T style={{ fontSize: 13.5, color: C.muted, fontFamily: F.bold }}>{value}</T>}
      {!danger && <Icon name="chevron" size={16} color="#52525b" stroke={2.4} />}
    </Pressable>
  );
}
const WR_AC = 19; // Kanka Yılı her yıl bu Aralık gününde açılır (sunucudaki WR_AC_GUN ile aynı)
const wrOpen = () => { const n = new Date(Date.now() + 3 * 3600e3); return n.getUTCMonth() === 11 && n.getUTCDate() >= WR_AC || n.getUTCMonth() === 0; };
const wrYear = () => { const n = new Date(Date.now() + 3 * 3600e3); return n.getUTCFullYear() - (n.getUTCMonth() === 0 ? 1 : 0); };
const Sep = () => <View style={{ height: 1, backgroundColor: C.line, marginLeft: 46 }} />;

function Stat({ v, l, c, onPress }: { v: string; l: string; c?: string; onPress?: () => void }) {
  return (
    <Pressable disabled={!onPress} accessibilityRole={onPress ? 'button' : undefined} accessibilityLabel={`${l}: ${v}`} onPress={onPress} style={({ pressed }) => ({ flex: 1, padding: 10, borderRadius: 12, backgroundColor: pressed ? C.hover : C.card, alignItems: 'center' })}>
      <T style={{ fontFamily: F.black, fontSize: 19, color: c || C.ink }}>{v}</T>
      <T style={{ fontSize: 12, color: C.muted, fontFamily: F.bold }}>{l}</T>
    </Pressable>
  );
}

export default function Profil() {
  const insets = useSafeAreaInsets();
  const me = useKanka(s => s.me)!;
  const u = useKanka(s => s.meUser);
  const benAkt = useKanka(s => (s.me ? s.users[s.me]?.activities : null)); // masaüstünde oynadığın oyun, Spotify'da dinlediğin şarkı
  const pres = useKanka(s => s.presence[s.me || ''] || 'online');
  const friends = useKanka(s => s.friends.length);
  const staff = useKanka(s => s.staff), rcSite = useKanka(s => s.rcSite);
  const blockedN = useKanka(s => s.blocked.length);
  const satis = useSparkSatis();
  const reqIn = useKanka(s => s.reqIn.length);
  const ybM = useYb(s => s.mevsim && s.hazir), yb = useYbAcik();
  const [stOpen, setStOpen] = useState(false);
  const [enOpen, setEnOpen] = useState(false);
  const [nyOpen, setNyOpen] = useState(false);
  const [hsOpen, setHsOpen] = useState(false);
  const hesapN = useKanka(s => s.hesaplar.length);
  const entry = useKanka(s => s.acct.entry);
  const tagNow = useKanka(s => { const id = s.users[s.me || '']?.tg; return id ? s.acct.tagDefs[id] : undefined; });
  if (!u) return null;
  const banner = abs(u.bannerImg);
  const [c1, c2] = u.theme?.length ? u.theme : ['#4c1d95', '#9d174d'];
  const streak = typeof u.streak === 'number' ? u.streak : u.streak?.n || 0;
  const web = (p: string) => Linking.openURL(SERVER + p);

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ paddingBottom: 24 }}>
      <View style={{ height: 116 + insets.top }}>
        <LinearGradient colors={[c1, c2]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ position: 'absolute', inset: 0 }} />
        {banner && <Image source={{ uri: banner }} style={{ position: 'absolute', inset: 0 }} contentFit="cover" />}
        <View style={{ position: 'absolute', right: 12, top: insets.top + 12 }}>
          <IconButton label="Ayarlar" size={40} bg="rgba(0,0,0,0.45)" onPress={() => router.push('/guvenlik' as any)}><Icon name="settings" size={20} color="#fff" /></IconButton>
        </View>
      </View>
      <View style={{ paddingHorizontal: 16, marginTop: -44, flexDirection: 'row', alignItems: 'flex-end', gap: 10 }}>
        <View style={{ borderWidth: 5, borderColor: C.bg, borderRadius: 50 }}><Avatar name={me} size={88} status /></View>
        {(() => { const b = sortBadges(u.badges || []).filter(k => ROZET_SVG[k] && ROZET_NADIR_LIST.includes(k)); return b.length ? (
          // Masaüstündeki gibi: rozetler avatarın yanında, sadece resimleri (dokununca profil kartında ayrıntısı)
          <Pressable accessibilityRole="button" accessibilityLabel={`${b.length} rozet, ayrıntı için dokun`} onPress={() => openUser(me)}
            style={{ marginBottom: 8, flexDirection: 'row', flexWrap: 'wrap', gap: 4, padding: 6, borderRadius: 14, backgroundColor: 'rgba(9,9,11,0.88)', borderWidth: 1, borderColor: C.line, maxWidth: 200 }}>
            {b.map(k => <Medal key={k} k={k} size={26} />)}
          </Pressable>
        ) : null; })()}
      </View>
      <View style={{ paddingHorizontal: 16, paddingTop: 8, gap: 10 }}>
        <View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <T accessibilityRole="header" style={{ fontFamily: F.black, fontSize: 23 }}>{u.displayName || me}</T>
            {!!u.sp && <View style={{ height: 22, paddingHorizontal: 8, borderRadius: 7, backgroundColor: C.accentSoft, justifyContent: 'center' }}><T style={{ color: C.accent, fontFamily: F.black, fontSize: 11 }}>⚡ SPARK</T></View>}
          </View>
          <T style={{ color: C.muted, fontFamily: F.bold }}>@{me}{u.pronouns ? ' · ' + u.pronouns : ''}</T>
        </View>
        {!!u.status && <View style={{ padding: 12, borderRadius: 12, backgroundColor: C.card }}><T style={{ color: C.ink2 }}>{u.status}</T></View>}
        {!!benAkt && <Etkinlik a={benAkt} />}
        {!!u.bio && <View style={{ gap: 4 }}><T style={{ fontSize: 12, fontFamily: F.black, color: C.muted, letterSpacing: 0.5 }}>HAKKIMDA</T><T style={{ color: C.ink2, lineHeight: 21 }}>{u.bio.replace(/\*\*(.+?)\*\*/g, '$1')}</T></View>}
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Stat v={`Sv ${u.level ?? 1}`} l="Seviye" onPress={() => router.push('/seviye' as any)} />
          <Stat v={String(friends)} l="Arkadaş" />
          <Stat v={`${streak} gün`} l="Seri" c="#fb923c" />
        </View>
        <Pressable accessibilityRole="button" onPress={() => router.push('/profil-duzenle' as any)} style={{ height: 46, borderRadius: 14, backgroundColor: C.accent, alignItems: 'center', justifyContent: 'center' }}>
          <T style={{ color: C.onAccent, fontFamily: F.black }}>Profili düzenle</T>
        </Pressable>
      </View>
      <View style={{ marginHorizontal: 16, marginTop: 14, borderRadius: 16, backgroundColor: C.panel, overflow: 'hidden' }}>
        <Row icon="clock" label="Durum" value={STATUS[pres] || 'Çevrimiçi'} onPress={() => setStOpen(true)} />
        <Sep />
        <Row icon="users" label="Arkadaşlar" value={reqIn ? `${reqIn} yeni istek` : String(friends)} onPress={() => router.push('/arkadaslar' as any)} />
        <Sep />
        <Row icon="userAdd" label="Davet kodlarım" onPress={() => router.push('/davet-kodlari' as any)} />
        <Sep />
        <Row icon="palette" label="Market" value="Çerçeve, efekt, afiş" onPress={() => router.push('/gorunum' as any)} />
        <Sep />
        <Row icon="tag" label="Sunucu etiketi" value={tagNow ? tagNow.t : undefined} onPress={() => router.push('/etiket' as any)} />
        <Sep />
        <Row icon="bookmark" label="Kaydedilenler" value="Kaydettiğin mesajlar, hatırlatmalar" onPress={() => router.push('/kaydedilenler' as any)} />
        <Sep />
        <Row icon="lock" label="Gizlilik ve güvenlik" value="Mesaj, arkadaşlık, arama" onPress={() => router.push('/gizlilik' as any)} />
        <Sep />
        <Row icon="game" label="Etkinlik" value="Oyun ve müzik gizliliği" onPress={() => router.push('/etkinlik' as any)} />
        <Sep />
        <Row icon="speaker" label="Giriş sesi" value={entry ? `${entry.emoji || ''} ${entry.name}`.trim() : 'Yok'} onPress={() => setEnOpen(true)} />
        <Sep />
        <Row icon="sparkle" label={`Kanka Yılı ${wrYear()}`} value={wrOpen() ? 'Hazır 🎁' : `${WR_AC} Aralık’ta`} onPress={() => router.push({ pathname: '/wrapped', params: { year: String(wrYear()) } })} />
        <Sep />
        <Row icon="star" label="Sıralama ve rozetler" onPress={() => router.push('/siralama' as any)} />
        <Sep />
        <Row icon="lock" label="Hesap ve güvenlik" onPress={() => router.push('/guvenlik' as any)} />
        <Sep />
        <Row icon="bell" label="Bildirimler" onPress={() => router.push('/bildirim-ayarlari' as any)} />
        <Sep />
        {ybM && <><Row icon="sparkle" label="Yılbaşı teması" value={yb ? 'Açık' : 'Kapalı'} onPress={() => ybDegis(!yb)} /><Sep /></>}
        {(satis || !!u.sp) && <Row icon="zap" label="Kanka Spark" value={u.sp ? 'Açık' : undefined} onPress={() => router.push('/spark' as any)} />}
      </View>
      {!!staff && <View style={{ marginHorizontal: 16, marginTop: 12, borderRadius: 16, backgroundColor: C.panel, overflow: 'hidden' }}>
        <Row icon="shield" label="Yönetim paneli" value={rcSite ? `${rcSite} şikayet` : 'Kanka ekibi'} onPress={() => router.push('/yonetim' as any)} />
      </View>}
      <View style={{ marginHorizontal: 16, marginTop: 12, borderRadius: 16, backgroundColor: C.panel, overflow: 'hidden' }}>
        <Row icon="users" label="Engellediklerin" value={blockedN ? String(blockedN) : undefined} onPress={() => router.push('/engellenenler' as any)} />
        <Sep />
        <Row icon="sparkle" label="Neler yeni" onPress={() => setNyOpen(true)} />
        <Sep />
        <Row icon="lock" label="Gizlilik politikası" onPress={() => web('/gizlilik')} />
        <Sep />
        <Row icon="file" label="Kullanım şartları" onPress={() => web('/kosullar')} />
        <Sep />
        <Row icon="chat" label="Destek ve iletişim" onPress={() => web('/destek')} />
        <Sep />
        <Row icon="file" label="Açık kaynak lisansları" onPress={() => router.push('/lisanslar' as any)} />
      </View>
      <View style={{ marginHorizontal: 16, marginTop: 12, borderRadius: 16, backgroundColor: C.panel, overflow: 'hidden' }}>
        <Row icon="users" label="Hesap değiştir" value={hesapN > 1 ? `${hesapN} hesap` : undefined} onPress={() => setHsOpen(true)} />
        <Sep />
        <Row icon="logout" label="Çıkış yap" danger onPress={logout} />
        <Sep />
        <Row icon="trash" label="Hesabı sil" danger onPress={() => router.push('/hesap-sil' as any)} />
      </View>
      <T style={{ textAlign: 'center', color: C.faint, fontSize: 12, marginTop: 14 }}>Kanka Chat {APP_VERSION}</T>
      <EntrySheet open={enOpen} onClose={() => setEnOpen(false)} />
      <Sheet open={stOpen} onClose={() => setStOpen(false)} title="Durumun">
        <View style={{ borderRadius: 14, backgroundColor: C.card, overflow: 'hidden' }}>
          {(['online', 'idle', 'dnd', 'invisible'] as const).map((k, i) => (
            <AdminRow key={k} title={STATUS[k]} sub={STATUS_SUB[k]} last={i === 3} left={<View style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: statusColor(k) }} />}
              right={pres === k ? <Icon name="check" size={18} color={C.accent} stroke={3} /> : undefined} onPress={() => { fire('setStatus', k); setStOpen(false); }} />
          ))}
        </View>
        <View style={{ borderRadius: 14, backgroundColor: C.card, overflow: 'hidden' }}>
          <AdminRow title={u.status ? 'Özel durumu düzenle' : 'Özel durum ekle'} sub={u.status || 'Ne yaptığını arkadaşlarına söyle'} icon="pen" onPress={() => { setStOpen(false); router.push('/profil-duzenle' as any); }} last />
        </View>
      </Sheet>
      <NelerYeniSheet open={nyOpen} onClose={() => setNyOpen(false)} />
      <HesapSheet open={hsOpen} onClose={() => setHsOpen(false)} />
    </ScrollView>
  );
}
