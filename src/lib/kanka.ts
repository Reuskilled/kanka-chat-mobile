// Kanka sunucusuyla tüm konuşma burada: bağlantı, oturum, gelen olaylar ve uygulamanın ortak durumu.
// Ekranlar durumu useKanka() ile okur; değişiklikler set() ile yayılır.
import { powCoz } from './pow';
import { useSyncExternalStore } from 'react';
import { AppState, Platform } from 'react-native';
import { io, Socket } from 'socket.io-client';
import { SERVER, PROTOCOL, APP_VERSION } from './config';
import { getItem, setItem, deviceId, donanimId } from './storage';
import { playNotif } from './sounds';
import type { SiteWarn, AppCmd, AppForm, Dm, Folder, LoginResult, Msg, Prefs, Server, User } from './types';
import { createE2E, rnd, b64, type Inner, type KilitSonuc } from './e2e';
import { gcm } from '@noble/ciphers/aes.js';
import { readBytes } from './files';

export type Dec = { inner: Inner } | { bad: true } | { wait: true };
export type State = {
  phase: 'boot' | 'out' | 'in';
  hesaplar: { name: string; dn?: string | null }[]; // bu telefonda kayıtlı hesaplar (hesap değiştirme)
  switching: string | null;
  connected: boolean;
  me: string | null;
  meUser: User | null;
  users: Record<string, User>;
  presence: Record<string, string>;
  onMobile: Record<string, boolean>; // telefondan bağlı olanlar (durum noktası telefon şeklinde)
  servers: Server[];
  dms: Dm[];
  privCfg: PrivCfg | null; // Gizlilik ve güvenlik ayarları (bulanık istek resimleri için de)
  voice: Record<string, string[]>;
  lastMsg: Record<string, number>;
  read: Record<string, number>; // okunduğu an (her cihazda aynı)
  dmCnt: Record<string, number>; // açılmamış özel mesaj sayısı
  msgs: Record<string, Msg[]>;
  more: Record<string, boolean>; // daha eski mesaj var mı
  typing: Record<string, Record<string, number>>; // kanal -> kişi -> zaman
  cur: string | null;
  ageGate: LoginResult['ageGate'];
  u15: LoginResult['u15'];
  needVeli: boolean;
  warns: SiteWarn[];
  gifFav: Gif[];
  sesCikis: string; // seste ses nereden çıkıyor: hoparlor | ahize | bt | kablolu | araba // favori GIF'ler (hesaba bağlı, bütün cihazlarda aynı)
  staff: string | null; // Kanka ekibindeki rütbe (owner/admin/isbirligi/mod/destek=Rehber): Yönetim paneli
  rcSite: number; // Kanka genelinde açık şikayet (sadece ekip görür)
  welcomeFor: string | null;
  picksFor: string | null;
  friends: string[];
  reqIn: string[]; // bana gelen arkadaşlık istekleri
  reqOut: string[]; // benim gönderdiklerim
  blocked: string[];
  userSheet: string | null; // dokunulan kullanıcının kartı
  dec: Record<string, Dec>; // şifreli mesajların bu cihazda açılmış hâli
  ice: any[];
  vflags: Record<string, Record<string, { m?: boolean; d?: boolean; sm?: boolean; sd?: boolean }>>;
  myVoice: string | null;
  vPeers: string[]; // odadaki diğer kişiler (aramalar dahil)
  vConnecting: boolean;
  muted: boolean;
  srvMuted?: { by: string | null } | null; // yetkili seni seste herkes için susturdu
  srvDeaf?: { by: string | null } | null; // yetkili seni seste sağırlaştırdı: duymazsın, konuşamazsın
  deaf: boolean;
  speaker: boolean;
  ptt: boolean; // bas-konuş: sadece düğmeye basılıyken mikrofon açık
  speaking: Record<string, boolean>;
  ringing: { from: string; chatId: string; callId: string; video?: boolean; title: string } | null;
  outgoing: string | null; // aradığımız sohbet
  myCam: boolean; myScreen: boolean; camFront: boolean;
  vMedia: Record<string, { name: string; cam: boolean; screen: boolean }>; // odadakilerin kamera/yayın durumu (bağlantı kimliğine göre)
  vWatch: string | null; // izlediğim ekran yayını
  vVer: number; // görüntü akışları değişince ekranı tazelemek için
  vToast: string | null;
  vCount: { n: number; label: string; by: string; at: number } | null; // ekip geri sayımı (sesli odadaki herkeste aynı anda)
  vStage: { speakers: string[]; hands: string[] } | null; // sahne odasında konuşmacılar ve söz isteyenler
  minor: boolean;
  magaza: { play: boolean; apple: boolean }; // Spark hangi mağazada satışta (vergi/ürün hazır olunca sunucu açar)
  rkOn: boolean; // Spark'a özel renkli yazı ([kırmızı]…[/]) açık mı (sunucu açana kadar kapalı)
  e2eLocked: boolean;
  e2eBusy: boolean;
  notice: string | null;
  prefs: Prefs | null; // hesap tercihleri (sunucu sırası, oda bildirimleri…)
  appForm: AppForm | null; // botun açtığı form
  selServer: { id: string; n: number } | null;
  myEmail: string | null; // ana ekranda açılacak sunucu (katılınca / kurunca)
  banner: { from: string; text: string; ch: string | null; friend?: boolean; where?: string; n: number; mid?: string | null; baslik?: string } | null; // uygulama açıkken gelen bildirim (üstte kayan kart)
  toast: { t: string; n: number } | null; // sunucudan gelen kısa bilgi (ör. başvurun onaylandı)
  watch: Record<string, WatchSt | null>; // birlikte izle (DM/grup)
  vLive: Record<string, string[]>; // ses odalarında ekran yayını yapanlar
  acct: Acct; // giriş sesi, gizlilik tercihleri, sunucu etiketleri
  badgeInfo: Record<string, [string, string, string]>; // rozet: [simge, ad, açıklama] (sunucudaki BADGES)
};
export type PrivCfg = { dm: 'herkes' | 'ortak' | 'arkadas'; istek: boolean; bulanik: boolean; frHerkes: boolean; frArk: boolean; frOrtak: boolean; grup: 'herkes' | 'arkadas'; arama: 'herkes' | 'arkadas'; youtube?: boolean };
export type TagDef = { t: string; i?: string; c?: string; st?: string; fx?: string; ad: string; simge?: string | null; simgeImg?: string | null };
export type Onb = { msg?: boolean; voice?: boolean; invite?: boolean; profile?: boolean; done?: boolean; dismissed?: boolean; rewarded?: boolean };
export type Acct = { onb: Onb | null; entry: { s: string | null; id: string; name: string; emoji?: string } | null; wrapOff: boolean; matchOff: boolean; botDmOff?: boolean; tagDefs: Record<string, TagDef>; tagCan: string[] };

let state: State = {
  hesaplar: [], switching: null, badgeInfo: {}, phase: 'boot', connected: false, me: null, meUser: null, users: {}, presence: {}, onMobile: {}, servers: [], dms: [], privCfg: null, voice: {},
  lastMsg: {}, read: {}, dmCnt: {}, banner: null, msgs: {}, more: {}, typing: {}, cur: null, ageGate: null, u15: null, needVeli: false, warns: [], gifFav: [], sesCikis: 'hoparlor', staff: null, rcSite: 0, welcomeFor: null, picksFor: null, friends: [], reqIn: [], reqOut: [], blocked: [], userSheet: null, dec: {}, ice: [], vflags: {}, myVoice: null, vPeers: [], vConnecting: false, muted: false, deaf: false, speaker: true, ptt: false, speaking: {}, ringing: null, outgoing: null, myCam: false, myScreen: false, camFront: true, vMedia: {}, vWatch: null, vVer: 0, vToast: null, vCount: null, vStage: null, minor: false, magaza: { play: false, apple: false }, rkOn: false, e2eLocked: false, e2eBusy: false, notice: null, prefs: null, appForm: null, selServer: null, myEmail: null, toast: null, watch: {}, vLive: {}, acct: { onb: null, entry: null, wrapOff: false, matchOff: false, tagDefs: {}, tagCan: [] },
};
const INIT: State = { ...state };
const subs = new Set<() => void>();
export const getState = () => state;
// Bağlı ve girişli miyiz: sunucudan veri isteyen ekranlar bunu bekler (soğuk açılışta erken istek boş dönmesin)
// Spark bu telefonda satılabiliyor mu (satış kapalıyken Spark/Energy girişleri hiç görünmez: mağazalar "yakında" ekranını kabul etmiyor)
export const useSparkSatis = () => useKanka(s => (Platform.OS === 'ios' ? s.magaza.apple : s.magaza.play));
export const useReady = () => useKanka(s => s.connected && s.phase === 'in');
function set(patch: Partial<State> | ((s: State) => Partial<State>)) {
  state = { ...state, ...(typeof patch === 'function' ? patch(state) : patch) };
  subs.forEach(f => f());
}
// Ekran dışı dinleyiciler (ana ekran widget'ı gibi)
export function subscribe(fn: () => void) { subs.add(fn); return () => { subs.delete(fn); }; }
export function useKanka<T>(pick: (s: State) => T): T {
  return useSyncExternalStore(cb => { subs.add(cb); return () => subs.delete(cb); }, () => pick(state), () => pick(state));
}

let socket: Socket | null = null;
// Başka modüllerin (ses) sunucu olaylarını dinlemesi için
const pendingHandlers: [string, (...a: any[]) => void][] = [];
export function onSocket(ev: string, fn: (...a: any[]) => void) {
  const h: [string, (...a: any[]) => void] = [ev, fn]; pendingHandlers.push(h); socket?.on(ev, fn);
  return () => { const i = pendingHandlers.indexOf(h); if (i >= 0) pendingHandlers.splice(i, 1); socket?.off(ev, fn); };
}
export const socketId = () => socket?.id || null;
// Oturum açıldıktan (ya da bağlantı geri gelip yeniden doğrulandıktan) sonra çalışacaklar
export const afterAuth: (() => void)[] = [];
export function setVoice(patch: Partial<State>) { set(patch); }
const TOKEN = 'kanka-token';
const TOKEN_ESKI = 'kanka-token-eski'; // bir önceki oturum anahtarı (yenisi ulaşmazsa yedek)

// Bekleyen cevaplı istek: sunucu cevap vermezse 15 sn sonra hata döner
export function ask<T = any>(ev: string, ...args: unknown[]): Promise<T> {
  return new Promise(resolve => {
    if (!socket?.connected) return resolve({ error: 'Bağlantı yok, tekrar deneniyor…' } as T);
    const t = setTimeout(() => resolve({ error: 'Sunucu cevap vermedi' } as T), 15000);
    socket.emit(ev, ...args, (r: T) => { clearTimeout(t); resolve(r); });
  });
}
export const fire = (ev: string, ...args: unknown[]) => { socket?.emit(ev, ...args); };

export const e2e = createE2E(ask);
e2e.subscribe(() => { set({ e2eLocked: e2e.locked() }); retryDec(); });

// Şifreli mesajları aç (sonuç state.dec'e yazılır). Anahtarı henüz gelmemiş olanlar "bekliyor" kalır, anahtar gelince tekrar denenir.
const decBusy = new Set<string>();
async function decrypt(chId: string, list: Msg[]) {
  const todo = list.filter(m => m.enc && !decBusy.has(m.id) && !('inner' in (state.dec[m.id] || {})) && !('bad' in (state.dec[m.id] || {})));
  if (!todo.length) return;
  todo.forEach(m => decBusy.add(m.id));
  await e2e.whenBooted();
  const out: Record<string, Dec> = {};
  for (const m of todo) {
    try { const r = await e2e.open(chId, m as any); out[m.id] = r ? r : { wait: true }; } catch { out[m.id] = { bad: true }; }
    decBusy.delete(m.id);
  }
  set(st => ({ dec: { ...st.dec, ...out } }));
}
// Sohbet listesindeki son mesajın önizlemesi: şifreli hali bu cihazda açılır (sonuç state.dec'e)
export const decPrev = (chId: string, m: NonNullable<NonNullable<Dm['prev']>['em']>) => decrypt(chId, [{ ...(m as any), channelId: chId, enc: m.enc } as Msg]);
function retryDec() { const ch = state.cur; if (ch && state.msgs[ch]) decrypt(ch, state.msgs[ch]); }
const isPriv = (ch: string) => /^(dm|g):/.test(ch);

// Etkinliğini sadece arkadaşlarına gösterenler (aktArk): herkese açık listede boş gelir; kendin ve arkadaşların için ayrıca istenir
const aktCache: Record<string, User['activities']> = {};
const aktFill = (users: Record<string, User>) => { for (const u of Object.values(users)) if ((u as any).aktArk) users[u.name] = { ...u, activities: aktCache[u.name] ?? null }; return users; };
function aktFetch(list: User[]) {
  const names = list.filter(u => (u as any).aktArk && (u.name === state.me || state.friends.includes(u.name))).map(u => u.name);
  if (!names.length) return;
  ask<Record<string, { activities?: User['activities'] }>>('privProfiles', names).then(r => {
    if (!r || typeof r !== 'object') return;
    for (const n of names) aktCache[n] = r[n]?.activities ?? null;
    set(st => ({ users: aktFill({ ...st.users }) }));
  }).catch(() => {});
}
// Herkese açık sunucu bütün hesapları kapsar: sunucu üye listesini göndermez (uyeTum), kullanıcı listesinden kurulur.
// Aynı kullanıcı listesi için aynı dizi döner (useMemo bağımlılıkları boşuna değişmesin).
let uyeTumC: { u: Record<string, User>; l: string[] } | null = null;
const uyeTumListe = (users: Record<string, User>) => (uyeTumC && uyeTumC.u === users ? uyeTumC.l : (uyeTumC = { u: users, l: Object.keys(users) }).l);
function uyeTum(list: Server[], users: Record<string, User>): Server[] { return list.some(s => (s as any).uyeTum) ? list.map(s => ((s as any).uyeTum ? { ...s, members: uyeTumListe(users) } : s)) : list; }
// Kişi eklendi/silindiyse açık sunucuların üye listesi de yenilenir (sadece o zaman: her profil değişikliğinde sunucu listesi değişmesin)
const uyeTumGuncel = (servers: Server[], users: Record<string, User>) => (servers.some(s => (s as any).uyeTum) ? uyeTum(servers, users) : servers);
function applyLogin(r: LoginResult, eski: string | null = null) { // eski: bu girişte kullanılan anahtar (yenisi ulaşmazsa yedek)
  const users: Record<string, User> = {};
  for (const u of r.users || []) users[u.name] = u;
  aktFill(users);
  const presence: Record<string, string> = {}, onMobile: Record<string, boolean> = {};
  for (const [n, s, m] of (r.online || []) as [string, string, string?][]) { presence[n] = s; if (m === 'm') onMobile[n] = true; }
  set({
    phase: 'in', me: r.user?.name ?? null, meUser: r.user ?? null, users, presence, onMobile, servers: uyeTum(r.servers || [], users), dms: r.dms || [],
    voice: r.voice || {}, ice: (r as any).ice || [], lastMsg: r.lastMsg || {}, read: (r as any).prefs?.read || {}, dmCnt: {}, ageGate: r.ageGate ?? null, u15: r.u15 ?? null, needVeli: !!r.needVeli, warns: r.warns || [], staff: (r as any).staff || null, gifFav: Array.isArray((r as any).gifFav) ? (r as any).gifFav : [], rcSite: (r as any).reportCounts?.site || 0, minor: !!r.minor, magaza: (r as any).magaza || { play: false, apple: false }, rkOn: !!(r as any).rkOn, friends: r.social?.friends || [], reqIn: r.social?.reqIn || [], reqOut: r.social?.reqOut || [], blocked: r.social?.blocked || [], prefs: r.prefs || state.prefs, myEmail: (r as any).myEmail ?? state.myEmail,
    badgeInfo: (r as any).badgeInfo || {}, vLive: (r as any).live || {}, acct: { onb: (r as any).onb || null, entry: (r as any).entrySound || null, wrapOff: !!(r as any).wrapOff, matchOff: !!(r as any).matchOff, botDmOff: !!(r as any).botDmOff, tagDefs: (r as any).tagDefs || {}, tagCan: (r as any).tagCan || [] },
  });
  aktFetch(r.users || []);
  setTimeout(emitSaved, 0); // kaydedilenler: (yeni) hesabınkini yükle
  ask<{ cfg?: PrivCfg }>('privCfgGet', {}).then(x => x?.cfg && set({ privCfg: x.cfg })).catch(() => {});
  if (r.token) { setItem(TOKEN, r.token); setItem(TOKEN_ESKI, eski); }
  if (r.user?.name) (r.token ? Promise.resolve(r.token) : getItem(TOKEN)).then(tk => { if (tk) rememberAcct(r.user!.name, tk, r.user!.displayName); });
  if (state.switching) set({ switching: null });
  // Sunucu bildirim göndermeden önce "kişi şu an uygulamaya bakıyor mu" diye bakar: ön planda mıyız söyle
  fire('vis', AppState.currentState === 'active');
  // Açık bir sohbet varsa (bağlantı koptu ve geri geldi) odaya yeniden gir ve kaçırılanları al
  const cur = state.cur; if (cur) join(cur);
  for (const f of afterAuth) { try { f(); } catch (e) { console.warn(e); } }
}

// Kayıtlı anahtarla oturumu aç. Anahtar her girişte yenilenir; yenisi bir önceki giriş cevabıyla gelir.
// Yeni anahtar bir şekilde işe yaramazsa (sunucu yazamadan kapandı vb.) bir önceki anahtarla bir kez daha denenir.
// iPhone'da telefon kilitliyken arka planda açılan uygulama anahtarı okuyamayabilir: o zaman çıkış gösterme, öne gelince tekrar dene.
let girisNo = 0;
async function girisDene(s: Socket) {
  const no = ++girisNo; // art arda bağlanınca eski denemenin cevabı yok sayılır (sunucu eski anahtarı yenisi kullanılana kadar tutar)
  const t = await getItem(TOKEN);
  if (no !== girisNo) return;
  if (!t) { if (AppState.currentState === 'active' || Platform.OS !== 'ios') set({ phase: 'out' }); return; }
  const dene = (tk: string) => new Promise<LoginResult>(res => { const z = setTimeout(() => res({ error: '' } as LoginResult), 20000); s.emit('auth', tk, (r: LoginResult) => { clearTimeout(z); res(r); }); });
  let r = await dene(t), kul = t;
  if (no !== girisNo) return;
  if (r?.error && !r.banned && s.connected) { const eski = await getItem(TOKEN_ESKI); if (eski && eski !== t) { const r2 = await dene(eski); if (no !== girisNo) return; if (r2 && !r2.error) { r = r2; kul = eski; } } }
  if (r?.error === '') return; // cevap gelmedi (bağlantı koptu): bir sonraki bağlantıda tekrar denenir, anahtar silinmez
  if (r?.error) { setItem(TOKEN, null); setItem(TOKEN_ESKI, null); forgetToken(t); set({ phase: 'out', switching: null, notice: r.banned ? r.error : null }); return; }
  applyLogin(r, kul); bootE2E(null);
}

function onEvents(s: Socket) {
  s.on('connect', async () => {
    set({ connected: true });
    s.emit('yeniIstemci'); // güncel istemciyiz: "sayfayı yenile" uyarıları gelmesin, durumlar fark olarak gelsin
    girisDene(s);
  });
  // Sunucu bağlantıyı kendisi kestiyse kütüphane yeniden denemez; biraz bekleyip biz bağlanalım
  s.on('disconnect', (reason: string) => { set({ connected: false }); if (reason === 'io server disconnect') setTimeout(() => { if (!s.connected) s.connect(); }, 3000); });
  s.on('connect_error', () => { set({ connected: false }); if (state.phase === 'boot') getItem(TOKEN).then(t => { if (!t) set({ phase: 'out' }); }); });

  s.on('e2eNeed', () => setTimeout(() => e2e.reshare(), 500 + Math.random() * 1500));
  s.on('e2eConvUpd', (chId: string) => { e2e.convChanged(chId); if (state.cur === chId) e2e.enter(chId).then(retryDec); });
  s.on('e2eMigrated', ({ channelId }: { channelId: string }) => { if (state.cur === channelId) join(channelId); });
  s.on('message', ({ channelId, msg }: { channelId: string; msg: Msg }) => {
    if (msg.enc) decrypt(channelId, [msg]);
    set(st => {
      const list = st.msgs[channelId];
      const mine = msg.author === st.me;
      const lastMsg = mine ? st.lastMsg : { ...st.lastMsg, [channelId]: msg.time };
      if (!mine && st.cur === channelId) markReadSoon(channelId);
      const typing = st.typing[channelId] ? { ...st.typing, [channelId]: { ...st.typing[channelId], [msg.author]: 0 } } : st.typing;
      if (!list) return { lastMsg, typing };
      if (list.some(m => m.id === msg.id)) return { lastMsg };
      return { msgs: { ...st.msgs, [channelId]: [...list, msg] }, lastMsg, typing };
    });
  });
  s.on('update', ({ channelId, msg }: { channelId: string; msg: Msg }) => {
    if (msg.enc) { set(st => { const dec = { ...st.dec }; delete dec[msg.id]; return { dec }; }); decrypt(channelId, [msg]); }
    set(st => {
      const list = st.msgs[channelId]; if (!list) return {};
      return { msgs: { ...st.msgs, [channelId]: list.map(m => (m.id === msg.id ? msg : m)) } };
    });
  });
  // Toplu silmede (/temizle) yüzlerce "remove" art arda gelir: topla, listeyi bir kez güncelle (her birinde çizmek titretiyordu)
  let rmBekle: Map<string, Set<string>> | null = null;
  s.on('remove', ({ channelId, msgId }: { channelId: string; msgId: string }) => {
    if (!rmBekle) { rmBekle = new Map(); setTimeout(() => { const b = rmBekle!; rmBekle = null;
      set(st => { const msgs = { ...st.msgs }; let ch = false; for (const [c, ids] of b) { const list = msgs[c]; if (list) { msgs[c] = list.filter(m => !ids.has(m.id)); ch = true; } } return ch ? { msgs } : {}; }); }, 60); }
    if (!rmBekle.has(channelId)) rmBekle.set(channelId, new Set()); rmBekle.get(channelId)!.add(msgId);
  });
  s.on('typing', ({ channelId, name }: { channelId: string; name: string }) => {
    set(st => ({ typing: { ...st.typing, [channelId]: { ...(st.typing[channelId] || {}), [name]: Date.now() } } }));
  });
  s.on('servers', (servers: Server[]) => set(st => ({ servers: uyeTum(servers, st.users) })));
  s.on('dms', (dms: Dm[]) => set({ dms }));
  s.on('activity', ({ name, activities }: { name: string; activities: User['activities'] }) => name && (aktCache[name] = activities, true) && set(st => (st.users[name] ? { users: { ...st.users, [name]: { ...st.users[name], activities } } } : {})));
  s.on('readSync', ({ id, t }: { id: string; t: number }) => id && set(st => ({ read: { ...st.read, [id]: t }, dmCnt: { ...st.dmCnt, [id]: 0 } })));
  // Bildirim (özel mesaj, etiket, yanıt): sohbet listesindeki okunmamış işareti için
  s.on('notify', (n: { channelId?: string; dm?: boolean; from?: string; text?: string; friend?: boolean; where?: string; kind?: string; mid?: string }) => {
    if (n?.kind === 'hatirlat') { // kaydedilenlerden hatırlatma
      if (AppState.currentState === 'active') playNotif('mention'); set({ banner: { from: n.from || state.me || '', baslik: '⏰ Hatırlatma', text: String(n.text || '').replace(/^hatırlatma: /, ''), ch: n.channelId || null, mid: n.mid || null, where: n.where || '', n: Date.now() } });
      emitSaved(); return;
    }
    // Uygulama açıkken: o sohbette değilsen üstte kısa bir kart (arkadaşlık isteği, DM, etiket)
    if (n?.from && n.from !== state.me && AppState.currentState === 'active' && (n.friend || (n.channelId && state.cur !== n.channelId))) {
      if (state.prefs?.notif !== false && state.presence[state.me || ''] !== 'dnd') playNotif('mention'); // kart çıkınca bildirim sesi (rahatsız etmeyin: sessiz)
      set({ banner: { from: n.from, text: n.friend ? 'sana arkadaşlık isteği gönderdi' : String(n.text || 'Yeni mesaj'), ch: n.channelId || null, friend: !!n.friend, where: n.dm ? '' : n.where || '', n: Date.now() } }); }
    const ch = n?.channelId; if (!ch || n.from === state.me) return;
    set(st => ({ lastMsg: { ...st.lastMsg, [ch]: Date.now() }, ...(n.dm && st.cur !== ch ? { dmCnt: { ...st.dmCnt, [ch]: (st.dmCnt[ch] || 0) + 1 } } : {}) }));
    if (state.cur === ch) markReadSoon(ch);
  });
  s.on('savedChanged', () => emitSaved());
  s.on('chanActivity', ({ channelId }: { channelId: string }) => { if (channelId) { set(st => ({ lastMsg: { ...st.lastMsg, [channelId]: Date.now() } })); if (state.cur === channelId) markReadSoon(channelId); } });
  s.on('users', (list: User[]) => { const users: Record<string, User> = {}; for (const u of list) users[u.name] = u; aktFill(users); set(st => ({ users, meUser: st.me ? users[st.me] ?? st.meUser : st.meUser, servers: uyeTumGuncel(st.servers, users) })); aktFetch(list); });
  s.on('usersPatch', ({ upd = [], del = [] }: { upd?: User[]; del?: string[] }) => { set(st => {
    const users = { ...st.users }; let kisi = del.length > 0; for (const u of upd) { if (!(u.name in users)) kisi = true; users[u.name] = (u as any).aktArk ? { ...u, activities: aktCache[u.name] ?? null } : u; } for (const n of del) delete users[n];
    return { users, meUser: st.me ? users[st.me] ?? st.meUser : st.meUser, ...(kisi ? { servers: uyeTumGuncel(st.servers, users) } : {}) };
  }); aktFetch(upd.filter(u => (u as any).aktArk && !(u.name in aktCache))); });
  s.on('presence', (list: [string, string, string?][]) => { const p: Record<string, string> = {}, mob: Record<string, boolean> = {}; for (const [n, v, m] of list) { p[n] = v; if (m === 'm') mob[n] = true; } set({ presence: p, onMobile: mob }); });
  s.on('presenceDiff', ({ set: add = [], del = [] }: { set?: [string, string, string?][]; del?: string[] }) => set(st => {
    const p = { ...st.presence }, mob = { ...st.onMobile };
    for (const [n, v, m] of add) { p[n] = v; if (m === 'm') mob[n] = true; else delete mob[n]; }
    for (const n of del) { delete p[n]; delete mob[n]; }
    return { presence: p, onMobile: mob };
  }));
  s.on('social', (x: { friends?: string[]; reqIn?: string[]; reqOut?: string[]; blocked?: string[] }) => set({ friends: x?.friends || [], reqIn: x?.reqIn || [], reqOut: x?.reqOut || [], ...(x?.blocked ? { blocked: x.blocked } : {}) }));
  s.on('voiceState', (voice: Record<string, string[]>) => set({ voice }));
  // seviye: görev bitince ve seviye atlayınca kısa bildirim (ayrıntısı Seviye ekranında)
  s.on('gorevBitti', (g: { ad?: string; xp?: number }) => { if (g?.ad) set(st => ({ toast: { t: `🎯 Görev tamamlandı: ${g.ad} · +${g.xp} XP`, n: (st.toast?.n || 0) + 1 } })); });
  s.on('levelUp', (o: { level?: number }) => { if (o?.level) set(st => ({ toast: { t: `🎉 Seviye ${o.level} oldun! Ödüllerine Seviye ekranından bak.`, n: (st.toast?.n || 0) + 1 } })); });
  s.on('toast', (m: string) => { if (typeof m === 'string' && m && !(state.myVoice && /kamera|yayın|ekran|mikrofon|sesli|odada/i.test(m))) set(st => ({ toast: { t: m.replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, '').slice(0, 200), n: (st.toast?.n || 0) + 1 } })); });
  s.on('watch', (x: { channelId: string; state: WatchSt | null }) => x?.channelId && set(st => ({ watch: { ...st.watch, [x.channelId]: x.state } })));
  s.on('voiceLive', (vLive: Record<string, string[]>) => set({ vLive: vLive || {} }));
  s.on('voiceFlags', (vflags: State['vflags']) => set({ vflags: vflags || {} }));
  s.on('ice', (ice: any[]) => set({ ice: ice || [] }));
  s.on('prefs', (p: Prefs) => p && set({ prefs: p }));
  s.on('tagDefs', (d: Record<string, TagDef>) => set(st => ({ acct: { ...st.acct, tagDefs: d || {} } })));
  s.on('onb', (ob: Onb) => set(st => ({ acct: { ...st.acct, onb: ob } })));
  s.on('onbReward', () => set(st => ({ acct: { ...st.acct, onb: { ...(st.acct.onb || {}), rewarded: true } } })));
  s.on('tagCan', (l: string[]) => set(st => ({ acct: { ...st.acct, tagCan: l || [] } })));
  s.on('appForm', (f: AppForm) => f?.iid && set({ appForm: f }));
  s.on('gifFavs', (d: { list?: Gif[] }) => set({ gifFav: d?.list || [] }));
  s.on('staffChanged', ({ rank }: { rank: string | null }) => set({ staff: rank || null }));
  s.on('reportCounts', (c: { site?: number }) => set({ rcSite: c?.site || 0 }));
  s.on('siteWarn', (w: SiteWarn) => w?.id && set(st => ({ warns: [...st.warns.filter(x => x.id !== w.id), w] })));
  s.on('ageGate', () => { reauth(); }); // yetkili yaş kilidini kaldırdı: güncel durumu al
  for (const [ev, fn] of pendingHandlers) s.on(ev, fn);
  s.on('forceLogout', (msg: string) => { getItem(TOKEN).then(forgetToken); setItem(TOKEN, null); setItem(TOKEN_ESKI, null); set({ phase: 'out', notice: String(msg || 'Oturumun kapatıldı.'), cur: null, msgs: {} }); });
}

export async function start() {
  if (socket) return;
  loadHesaplar();
  AppState.addEventListener('change', st => { if (state.phase === 'in') fire('vis', st === 'active'); });
  const d = await deviceId(), n = await donanimId();
  socket = io(SERVER, {
    transports: ['websocket'],
    auth: { d, ...(n ? { n } : {}), app: 'mobil', v: APP_VERSION, p: PROTOCOL, uy: 1 }, // uy: açık sunucunun üye listesini kullanıcı listesinden kurarım
    // React Native'de WebSocket başlıkları buradan gider; sunucu cihaz adını (Ayarlar > Cihazlar) bundan çıkarır
    extraHeaders: { 'user-agent': `KankaApp/${APP_VERSION} (${Platform.OS === 'ios' ? 'iPhone' : Platform.OS === 'android' ? 'Android' : 'Web'})` },
    reconnectionDelay: 800,
    reconnectionDelayMax: 6000,
  });
  onEvents(socket);
  // Telefon arka plandan dönünce: iOS askıdayken WebSocket'i sessizce kapatır, kütüphane bunu ancak ~45 sn sonra
  // (ping süresi dolunca) fark ediyordu; o arada her şey "Bağlantı yok" diyordu. Dönüşte hemen yeniden bağlan.
  const s = socket; let beat = Date.now();
  s.io.on('ping', () => { beat = Date.now(); }); s.on('connect', () => { beat = Date.now(); });
  AppState.addEventListener('change', st => {
    if (st !== 'active') return;
    if (s.connected && state.phase === 'out' && !state.switching) getItem(TOKEN).then(t => { if (t) girisDene(s); }); // arka planda anahtar okunamamıştı
    if (!s.connected) s.connect();
    else if (Date.now() - beat > 30000) s.io.engine?.close(); // bağlantı ölü olabilir: kapat, kütüphane yeniden bağlansın
  });
}

export async function login(name: string, password: string, code?: string): Promise<LoginResult> {
  const r = await ask<LoginResult>('login', { name, password, code });
  if (r && !r.error && !r.needTfa && r.token) { applyLogin(r); bootE2E(password); }
  return r;
}

// Şifre sıfırlama: mail iste, linkteki kodu kontrol et, yeni şifreyle doğrudan giriş yap
export const forgotPassword = (who: string) => ask<{ ok?: boolean; error?: string }>('forgot', who);
export const checkReset = (t: string) => ask<{ ok?: boolean; name?: string; error?: string }>('checkReset', t);
export async function resetPassword(token: string, password: string): Promise<LoginResult> {
  const r = await ask<LoginResult>('resetPw', { token, password });
  if (r && !r.error && r.token) { applyLogin(r); bootE2E(password); }
  return r;
}

export async function register(p: { name: string; password: string; email: string; dob: string; terms: boolean; veli?: boolean; code?: string }): Promise<LoginResult & { field?: string }> {
  const denetim = await ask<{ pow?: { t: string; z: number }; error?: string }>('kayitDenetim').catch(() => null);
  const pow = denetim?.pow ? await powCoz(denetim.pow) : undefined; // eski sunucuda bilmece yok: kanıtsız gider
  let r = await ask<LoginResult & { field?: string; pow?: boolean }>('register', { ...p, src: 'mobil', pow });
  if (r?.pow) { const d2 = await ask<{ pow?: { t: string; z: number } }>('kayitDenetim').catch(() => null); if (d2?.pow) r = await ask('register', { ...p, src: 'mobil', pow: await powCoz(d2.pow) }); } // bilmecenin süresi dolmuşsa bir kez daha
  if (r && !r.error && r.token) { applyLogin(r); bootE2E(p.password); }
  return r;
}
// Şifreli DM anahtarı: girişte şifre elimizdeyken yedek bu cihazda açılır (ilk seferde birkaç saniye sürebilir)
function bootE2E(pw: string | null) {
  if (!state.me) return;
  if (pw) set({ e2eBusy: true });
  e2e.boot(state.me, pw).finally(() => { set({ e2eBusy: false, e2eLocked: e2e.locked() }); retryDec(); });
}
async function e2eIs(f: () => Promise<KilitSonuc>): Promise<KilitSonuc> {
  set({ e2eBusy: true }); const r = await f().catch((): KilitSonuc => ({ error: 'Olmadı, tekrar dene' })); set({ e2eBusy: false, e2eLocked: e2e.locked() });
  if (r === true && state.cur) { await e2e.enter(state.cur); retryDec(); } return r;
}
export const unlockE2E = (pw: string, hesapPw?: string) => e2eIs(() => e2e.unlock(pw, hesapPw));
export const yenileE2E = (pw: string) => e2eIs(async () => { await e2e.yenile(pw); return true; });
export const yedekleE2E = (pw: string) => e2eIs(() => e2e.yedekle(pw));
export const eskiAcE2E = (pw: string) => e2eIs(() => e2e.eskiAc(pw));
export async function tekrarE2E(ch: string) { await e2e.enter(ch); await e2e.reshare(); retryDec(); }

export async function logout() {
  const t = await getItem(TOKEN);
  try { (await import('./push')).stopPush(); } catch {}
  try { (await import('./callkit')).stopVoip(); } catch {}
  fire('logout', t);
  if (t) await forgetToken(t);
  await setItem(TOKEN, null); await setItem(TOKEN_ESKI, null);
  await e2e.wipe(); // çıkışta bu cihazdaki şifreleme anahtarı silinir (sonraki girişte şifreyle yedekten geri gelir)
  set({ phase: 'out', me: null, meUser: null, msgs: {}, dec: {}, cur: null, servers: [], dms: [] });
}

// ---- Hesap değiştirme (Discord gibi): oturum jetonları bu telefonun şifreli deposunda, en fazla 5 hesap ----
const ACCTS = 'kanka-hesaplar';
type Hesap = { name: string; token: string; dn?: string | null };
async function loadAccts(): Promise<Hesap[]> { try { const l = JSON.parse((await getItem(ACCTS)) || '[]'); return Array.isArray(l) ? l.filter(a => a?.name && a?.token) : []; } catch { return []; } }
async function saveAccts(l: Hesap[]) { l = l.slice(0, 5); await setItem(ACCTS, JSON.stringify(l)); set({ hesaplar: l.map(a => ({ name: a.name, dn: a.dn })) }); }
async function rememberAcct(name: string, token: string, dn?: string | null) {
  const l = await loadAccts(), i = l.findIndex(a => a.name === name);
  if (i >= 0) { l[i] = { name, token, dn }; } else l.unshift({ name, token, dn });
  await saveAccts(l);
}
async function forgetToken(token: string | null) { if (!token) return; const l = await loadAccts(); if (l.some(a => a.token === token)) await saveAccts(l.filter(a => a.token !== token)); }
// Telefonda kayıtlı diğer hesapların oturumları: bildirimleri o hesaplara da bağlamak için (push.ts)
export const altTokens = async () => (await loadAccts()).filter(a => a.name !== state.me).map(a => a.token);
export const loadHesaplar = () => loadAccts().then(l => set({ hesaplar: l.map(a => ({ name: a.name, dn: a.dn })) }));
export async function forgetAccount(name: string) { await saveAccts((await loadAccts()).filter(a => a.name !== name)); }
// Bu hesaptan çık ama kayıtlı kalsın; bağlantıyı tazele (sunucu tarafında eski hesabın soketi kapanır)
async function leaveCurrent(next: string | null, label: string | null = null) {
  try { (await import('./voice')).leaveVoice(); } catch {}
  try { (await import('./push')).stopPush(); } catch {}
  try { (await import('./callkit')).stopVoip(); } catch {}
  await setItem(TOKEN, next); await setItem(TOKEN_ESKI, null); // yedek anahtar önceki hesabındı
  set({ ...INIT, hesaplar: state.hesaplar, phase: next ? 'boot' : 'out', switching: label });
  socket?.disconnect(); socket?.connect();
}
export async function switchAccount(name: string) {
  if (name === state.me) return;
  const a = (await loadAccts()).find(x => x.name === name); if (!a) return;
  await leaveCurrent(a.token, a.dn || a.name);
}
export const addAccount = () => leaveCurrent(null);

export function clearNotice() { set({ notice: null }); }

// ---- Hesap kapıları: doğum tarihi, veli onayı, site uyarıları, sunucu kuralları ----
// Oturumu yeniden doğrula ve tüm durumu sunucudan tekrar al (doğum tarihi girildikten sonra kilit kalkar)
export async function reauth() {
  const t = await getItem(TOKEN); if (!t || !socket?.connected) return;
  socket.emit('auth', t, (r: LoginResult) => { if (r && !r.error) applyLogin(r, t); });
}
export async function setDob(iso: string): Promise<{ error?: string; locked?: boolean }> {
  const r = await ask<{ ok?: boolean; error?: string; locked?: boolean }>('setDob', iso);
  if (r?.ok) { set({ ageGate: null }); reauth(); return {}; }
  if (r?.locked) set({ ageGate: 'locked' });
  return { error: r?.error || 'Bağlantı yok', locked: r?.locked };
}
export async function veliOnay() { const r = await ask<{ ok?: boolean; error?: string }>('veliOnay', {}); if (r?.ok) set({ needVeli: false }); return r?.error || null; }
export function warnSeen(id: string) { fire('warnSeen', id); set(st => ({ warns: st.warns.filter(w => w.id !== id) })); }
export const openWelcome = (serverId: string | null) => set({ welcomeFor: serverId });
export const openPicks = (serverId: string | null) => set({ picksFor: serverId });
export async function setPicks(serverId: string, ids: string[]): Promise<{ error?: string }> {
  const r = await ask<{ ok?: boolean; error?: string; picks?: string[] }>('picksSet', { serverId, ids });
  if (r?.ok) set(st => ({ servers: st.servers.map(s => (s.id === serverId ? { ...s, myPicks: r.picks || ids } : s)) }));
  return r?.ok ? {} : { error: r?.error || 'Bağlantı yok' };
}
export async function acceptRules(serverId: string, answers: string[]): Promise<{ error?: string; pending?: boolean }> {
  const r = await ask<{ ok?: boolean; error?: string; pending?: boolean }>('acceptRules', { serverId, answers });
  if (r?.ok) set(st => ({ servers: st.servers.map(s => (s.id === serverId ? (r.pending ? { ...s, apply: 'bekliyor' } : { ...s, accepted: true }) : s)) }));
  return r?.ok ? { pending: r.pending } : { error: r?.error || 'Bağlantı yok' };
}

// ---- Sohbet ----
export async function join(chId: string): Promise<{ error?: string }> {
  set({ cur: chId });
  // Henüz bağlı/girişli değilsek (soğuk açılış, bildirime dokunma, kopma): giriş bitince applyLogin odaya kendisi girer
  if (!socket?.connected || state.phase !== 'in') return {};
  const r = await ask<{ error?: string; messages?: Msg[]; watch?: WatchSt | null }>('join', chId);
  if (r?.error) return r;
  set(st => ({ watch: { ...st.watch, [chId]: r.watch || null }, msgs: { ...st.msgs, [chId]: r.messages || [] }, more: { ...st.more, [chId]: (r.messages?.length || 0) >= 150 } }));
  if (isPriv(chId)) e2e.enter(chId).then(() => decrypt(chId, state.msgs[chId] || [])); 
  markRead(chId);
  return {};
}
export function leave(chId: string) { if (state.cur === chId) { markRead(chId); set({ cur: null }); } }
// Odadaki bütün sabitlenen mesajlar (şifreliyse cihazda açılır)
export async function pinsGet(chId: string): Promise<Msg[] | null> {
  const r = await ask<{ messages?: Msg[]; error?: string }>('pins', null);
  if (!r?.messages || state.cur !== chId) return null;
  if (r.messages.some(m => m.enc)) decrypt(chId, r.messages);
  return r.messages;
}
// Okundu: sunucuya bildir (diğer cihazlar da günceller), sayaç sıfırlanır
export const closeBanner = () => set({ banner: null });
export function markRead(chId: string) {
  set(st => ({ read: { ...st.read, [chId]: Date.now() }, dmCnt: st.dmCnt[chId] ? { ...st.dmCnt, [chId]: 0 } : st.dmCnt }));
  fire('read', chId);
}
let readT: ReturnType<typeof setTimeout> | null = null;
function markReadSoon(chId: string) { if (readT) return; readT = setTimeout(() => { readT = null; if (state.cur === chId) markRead(chId); }, 1500); }
// Okunmamış mı: başkasının son mesajı, okunduğu andan sonra
// Oynadığı oyun ya da dinlediği şarkı (masaüstü uygulaması bildirir)
export function activityText(u?: User | null): string {
  const a = u?.activities; if (!a) return '';
  if (a.game?.name) return `🎮 ${a.game.name} oynuyor`;
  if (a.music?.title) return `🎧 ${a.music.title}${a.music.artist ? ' · ' + a.music.artist : ''}`;
  return '';
}
export const isUnread = (st: Pick<State, 'lastMsg' | 'read'>, chId: string) => (st.lastMsg[chId] || 0) > (st.read[chId] || 0) + 500;

export async function loadOlder(chId: string) {
  const list = state.msgs[chId]; if (!list?.length || state.cur !== chId || state.more[chId] === false) return;
  const r = await ask<{ messages?: Msg[]; more?: boolean; error?: string }>('history', { before: list[0].id });
  const older = r?.messages || [];
  set(st => ({ msgs: { ...st.msgs, [chId]: [...older.filter(m => !(st.msgs[chId] || []).some(x => x.id === m.id)), ...(st.msgs[chId] || [])] }, more: { ...st.more, [chId]: !!r?.more } }));
  if (older.some(m => m.enc)) decrypt(chId, older);
}

// ---- Dosya yükleme ----
export type Att = { uri: string; name: string; type: string; size?: number };
async function postFile(body: Uint8Array, name: string, type: string): Promise<{ id?: string; error?: string }> {
  const t = await getItem(TOKEN); if (!t) return { error: 'Giriş yapmalısın' };
  try {
    const r = await fetch(SERVER + '/api/dosya', { method: 'POST', headers: { Authorization: 'Bearer ' + t, 'Content-Type': 'application/octet-stream', 'X-File-Name': encodeURIComponent(name), 'X-File-Type': type }, body: body as any });
    const j = await r.json().catch(() => ({}));
    return r.ok && j.ok ? { id: j.id } : { error: j.error || 'Dosya yüklenemedi' };
  } catch { return { error: 'Dosya yüklenemedi, bağlantını kontrol et' }; }
}
export async function uploadPlain(a: Att) { return postFile(await readBytes(a.uri), a.name, a.type); }
// Şifreli sohbet: dosya cihazda şifrelenir, sunucuya sadece şifreli hâli gider (webdekiyle aynı biçim)
async function uploadEnc(a: Att) {
  const plain = await readBytes(a.uri), k = rnd(32), iv = rnd(12);
  const ct = gcm(k, iv).encrypt(plain);
  const r = await postFile(ct, 'sifreli.bin', 'application/octet-stream');
  return r.id ? { meta: { n: a.name.slice(0, 120), m: a.type.slice(0, 80), s: plain.length, k: b64(k), iv: b64(iv), i: r.id } } : { error: r.error };
}

export type Voice = { uri: string; type: string; dur: number };
// Şifresiz sohbette ses mesajı sitedeki gibi 'upload' ile gider (sunucu türünü doğrular, en çok 5 MB)
async function uploadVoice(v: Voice): Promise<{ url?: string; error?: string }> {
  const b = await readBytes(v.uri);
  if (b.length > 5 * 1024 * 1024) return { error: 'Kayıt çok uzun (en fazla 5 MB)' };
  const r = await ask<{ url?: string; error?: string }>('upload', { data: `data:${v.type};base64,${b64(b)}` });
  return r?.url ? { url: r.url } : { error: r?.error || 'Ses yüklenemedi' };
}

// Sunucu simgesi / afiş gibi herkese açık resimler (sitedeki gibi 'upload' ile, en çok 5 MB)
export async function uploadImage(uri: string, type: string): Promise<{ url?: string; error?: string }> {
  const b = await readBytes(uri);
  if (b.length > 5 * 1024 * 1024) return { error: 'Resim en fazla 5 MB olabilir' };
  const t = /^image\/(png|jpeg|gif|webp)$/.test(type) ? type : 'image/jpeg';
  const r = await ask<{ url?: string; error?: string }>('upload', { data: `data:${t};base64,${b64(b)}` });
  return r?.url ? { url: r.url } : { error: r?.error || 'Resim yüklenemedi' };
}

// Ses paneline ses: sunucu sadece WAV kabul ediyor (en çok 5 sn)
export async function sbAddWav(serverId: string, uri: string, name: string, emoji: string): Promise<string | null> {
  const b = await readBytes(uri);
  if (b.length > 520 * 1024) return 'Ses dosyası çok büyük (en fazla 520 KB, 5 saniye)';
  const r = await ask<{ error?: string }>('sbAdd', { serverId, data: `data:audio/wav;base64,${b64(b)}`, name, emoji });
  return r?.error || (r ? null : 'Bağlantı yok');
}

// Başka uygulamadan "Kanka'ya paylaş": seçilen sohbet açılınca yazma kutusuna düşer
type PendingShare = { chId: string; text: string; atts: Att[] };
let pendingShare: PendingShare | null = null;
export const setPendingShare = (p: PendingShare | null) => { pendingShare = p; };
export function takeShare(chId: string): { text: string; atts: Att[] } | null {
  if (!pendingShare || pendingShare.chId !== chId) return null;
  const p = pendingShare; pendingShare = null; return { text: p.text, atts: p.atts };
}

export async function send(text: string, replyTo?: string | null, atts: Att[] = [], voice?: Voice): Promise<{ error?: string }> {
  const ch = state.cur;
  const sendEnc = async () => {
    if (!ch || !state.me) return { error: 'Sohbet açık değil' };
    if (e2e.locked()) return { error: 'Şifreli mesajların kilitli. Önce kilidi aç.' };
    const f = [];
    for (const a of atts) { const u = await uploadEnc(a); if (u.error || !u.meta) return { error: u.error || 'Dosya yüklenemedi' }; f.push(u.meta); }
    let au: unknown = null;
    if (voice) { const u = await uploadEnc({ uri: voice.uri, name: 'ses', type: voice.type }); if (u.error || !u.meta) return { error: u.error || 'Ses yüklenemedi' }; au = u.meta; }
    const inner: Inner = { a: state.me, t: text, ...(f.length ? { f } : {}), ...(au ? { au, du: Math.round(voice!.dur) } : {}) };
    const s = await e2e.seal(ch, inner);
    if (!s) return { error: 'Şifreli mesaj hazırlanamadı. Karşı tarafın anahtarı bekleniyor olabilir, biraz sonra tekrar dene.' };
    const r = await ask<{ error?: string; ok?: boolean; msg?: Msg }>('message', { kind: 'text', enc: s.enc, fc: s.fc, ...(replyTo ? { replyTo } : {}) });
    if (r?.msg) set(st => ({ dec: { ...st.dec, [r.msg!.id]: { inner } } }));
    return r;
  };
  const sendPlain = async () => {
    if (voice) {
      const u = await uploadVoice(voice); if (!u.url) return { error: u.error };
      return ask<{ error?: string; ok?: boolean; msg?: Msg; e2e?: boolean }>('message', { kind: 'text', text: '', audio: u.url, duration: Math.round(voice.dur), ...(replyTo ? { replyTo } : {}) });
    }
    const files: string[] = [];
    for (const a of atts) { const u = await uploadPlain(a); if (u.error || !u.id) return { error: u.error || 'Dosya yüklenemedi' }; files.push(u.id); }
    return ask<{ error?: string; ok?: boolean; msg?: Msg; e2e?: boolean }>('message', { text, ...(files.length ? { files } : {}), ...(replyTo ? { replyTo } : {}) });
  };
  let r: { error?: string; ok?: boolean; msg?: Msg; e2e?: boolean };
  if (ch && isPriv(ch) && e2e.live(ch)) r = await sendEnc();
  else { r = await sendPlain(); if (r?.e2e && ch) { await e2e.enter(ch); r = await sendEnc(); } } // sunucu "bu sohbet şifreli" derse şifreleyip tekrar
  const nr = (r as { needRules?: string })?.needRules; if (nr) openWelcome(nr);
  if (r?.msg && state.cur) {
    const ch = state.cur, msg = r.msg;
    set(st => ({ msgs: { ...st.msgs, [ch]: (st.msgs[ch] || []).some(m => m.id === msg.id) ? st.msgs[ch] : [...(st.msgs[ch] || []), msg] } }));
  }
  return r?.error ? { error: r.error } : {};
}
export const react = (msgId: string, emoji: string) => fire('react', { msgId, emoji });
export const openUser = (name: string | null) => set({ userSheet: name });
export async function blockUser(name: string, on: boolean) {
  const r = await ask<{ error?: string }>('block', { name, on });
  if (!r?.error) set(st => ({ blocked: on ? [...new Set([...st.blocked, name])] : st.blocked.filter(x => x !== name), friends: on ? st.friends.filter(x => x !== name) : st.friends }));
  return r?.error || null;
}
export const delMsg = (msgId: string) => fire('delete', msgId);
export const pinMsg = (msgId: string) => fire('pin', msgId);
let lastTyping = 0;
export function typing() { const n = Date.now(); if (n - lastTyping > 3000) { lastTyping = n; fire('typing'); } }

// ---- Yardımcılar ----
export const dmIdWith = (a: string, b: string) => 'dm:' + [a, b].sort().join('|');
export const displayName = (n?: string | null) => (n ? state.users[n]?.displayName || n : '');
export function findChannel(chId: string): { server: Server; channel: Server['channels'][number] } | null {
  for (const s of state.servers) { const c = s.channels.find(x => x.id === chId); if (c) return { server: s, channel: c }; }
  return null;
}
export const dmPeers = (chId: string) => chId.replace(/^dm:/, '').split('|');

// ---- Hesap tercihleri ----
// Sunucu 'prefs'i bütün olarak kaydeder (eksik alan silinir): önce güncelini al, değiştir, hepsini geri gönder
export async function savePrefs(change: (p: Prefs) => Prefs): Promise<string | null> {
  const cur = await ask<Prefs & { error?: string }>('prefs', null);
  if (cur && (cur as any).error) return (cur as any).error;
  const next = change({ ...(cur || state.prefs || {}) });
  set({ prefs: next }); // ekranda hemen görünsün
  const r = await ask<Prefs & { error?: string }>('prefs', next);
  if (r && !(r as any).error) set({ prefs: r });
  return (r as any)?.error || null;
}
// Sunucu listesi sırası (webdekiyle aynı: hesapta saklanır, listede olmayanlar sona)
export function orderServers(list: Server[], order?: string[]) {
  const o = order || [], pos = (id: string) => { const i = o.indexOf(id); return i < 0 ? 1e6 : i; };
  return list.map((s, i) => [s, i] as const).sort((a, b) => pos(a[0].id) - pos(b[0].id) || a[1] - b[1]).map(x => x[0]);
}
export const setServerOrder = (ids: string[]) => savePrefs(p => ({ ...p, order: ids }));
// ---- Sunucu klasörleri (webdekiyle aynı veri) ----
// Liste "birim"lerden oluşur: tek sunucu ya da klasör. Düz sıra (order) klasör üyelerini yan yana tutar; 2'den az sunucusu kalan klasör dağılır.
export const FOLDER_COLORS = ['#7c5cff', '#4aa8ff', '#2fbf71', '#c8ef00', '#f5a524', '#ef4444', '#ec4899', '#94a3b8'];
export const FOLDER_COLOR_AD = ['Mor', 'Mavi', 'Yeşil', 'Neon', 'Turuncu', 'Kırmızı', 'Pembe', 'Gri'];
export type Unit = { id: string; f?: undefined } | { f: Folder; id?: undefined };
export function railUnits(list: Server[], prefs?: Prefs | null): Unit[] {
  const have = new Set(list.map(s => s.id)), used = new Set<string>(), of: Record<string, Folder> = {};
  const folders = (prefs?.folders || []).map(f => ({ ...f, ids: (f.ids || []).filter(id => have.has(id) && !used.has(id) && !!used.add(id)) })).filter(f => f.ids.length >= 2);
  folders.forEach(f => f.ids.forEach(id => { of[id] = f; }));
  const units: Unit[] = [], done = new Set<string>();
  for (const s of orderServers(list, prefs?.order)) { const f = of[s.id]; if (!f) units.push({ id: s.id }); else if (!done.has(f.id)) { done.add(f.id); units.push({ f }); } }
  return units;
}
export function saveUnits(units: Unit[]) {
  const folders: Folder[] = [], order: string[] = [];
  for (const u of units) { if (!u.f) { order.push(u.id); continue; } order.push(...u.f.ids); if (u.f.ids.length >= 2) folders.push({ id: u.f.id, name: u.f.name || '', color: u.f.color ?? null, open: !!u.f.open, ids: u.f.ids }); }
  return savePrefs(p => ({ ...p, order, folders }));
}
export const unitsWithout = (units: Unit[], sid: string): Unit[] => units.filter(u => u.id !== sid).map(u => (u.f && u.f.ids.includes(sid) ? { f: { ...u.f, ids: u.f.ids.filter(x => x !== sid) } } : u));
export const newFolderId = () => Math.random().toString(36).slice(2, 10).padEnd(8, '0');
export const folderName = (f: Folder, list: Server[]) => f.name || f.ids.map(id => list.find(s => s.id === id)?.name).filter(Boolean).slice(0, 3).join(', ') || 'Klasör';

// ---- Geliştirici botları ----
export async function appComp(chId: string, msgId: string, cid: string, values?: string[]) {
  const r = await ask<{ error?: string }>('appComp', { chId, msgId, cid, values });
  return r?.error || null;
}
export async function appCmd(chId: string, c: AppCmd, opts: Record<string, unknown>) {
  const r = await ask<{ error?: string }>('appCmd', { chId, app: c.app, name: c.ad, opts });
  return r?.error || null;
}
export async function appFormSubmit(iid: string, values: Record<string, string>) {
  const r = await ask<{ error?: string }>('appFormSubmit', { iid, values });
  if (!r?.error) set({ appForm: null });
  return r?.error || null;
}
export const closeAppForm = () => set({ appForm: null });
export async function dmAppCmds(bot: string): Promise<AppCmd[]> {
  const r = await ask<{ komutlar?: AppCmd[] }>('appDmCmds', bot);
  return r?.komutlar || [];
}
// "Sadece sen görüyorsun" mesajını kapat (kalıcı olanı sunucudan da sil)
export function closeEph(chId: string, m: Msg) {
  if (m.kalici) fire('ozelKapat', m.id);
  set(st => { const list = st.msgs[chId]; return list ? { msgs: { ...st.msgs, [chId]: list.filter(x => x.id !== m.id) } } : {}; });
}
export const isBot = (u?: User | null) => !!u?.bot;
export const botVerified = (u?: User | null) => !!u?.bot && typeof u.bot === 'object' && !!u.bot.dogrulandi;

// ---- Arkadaşlık ----
type R = { ok?: boolean; error?: string; accepted?: boolean };
export async function friendRequest(name: string) { const r = await ask<R>('friendRequest', name.trim().replace(/^@/, '')); return r || {}; }
export async function friendAccept(name: string) { const r = await ask<R>('friendAccept', name); return r?.error || null; }
export async function friendRemove(name: string) { const r = await ask<R>('friendRemove', name); return r?.error || null; }
export type Suggest = { name: string; sunucular: { id: string; ad: string }[]; sunucuSayisi: number; ortakArkadas: number; sohbet?: boolean };
export async function friendSuggest(): Promise<Suggest[]> {
  const r = await ask<{ sohbet?: { name: string }[]; oneriler?: Suggest[] }>('friendSuggest', {});
  return [...(r?.sohbet || []).map(x => ({ name: x.name, sunucular: [], sunucuSayisi: 0, ortakArkadas: 0, sohbet: true })), ...(r?.oneriler || [])];
}
export const friendSuggestHide = (name: string) => ask('friendSuggestHide', name);
export type Mutuals = { servers: { id: string; name: string; icon?: string; iconImg?: string | null }[]; friends: string[]; tkOy?: number };
export async function mutuals(name: string): Promise<Mutuals> { const r = await ask<Mutuals>('mutuals', name); return { servers: r?.servers || [], friends: r?.friends || [] }; }
export function friendState(name: string): 'me' | 'friend' | 'in' | 'out' | 'none' {
  if (name === state.me) return 'me';
  if (state.friends.includes(name)) return 'friend';
  if (state.reqIn.includes(name)) return 'in';
  if (state.reqOut.includes(name)) return 'out';
  return 'none';
}

// ---- Sunucuya katılma / kurma / keşfet ----
export type InvitePeek = { id: string; name: string; icon?: string; iconImg?: string | null; banner?: string | null; bannerColor?: string | null; description?: string; invite: string; members: number; online: number; joined: boolean };
// Davet kodu: "abc123", "kankahq.com/Abc123" (kısa link), "kankahq.com/davet/abc123", "https://kankahq.com/app?davet=abc123" ya da özel link "kankahq.com/isim"
export function inviteCode(text: string): string | null {
  const t = text.trim(); if (!t) return null;
  const m = /(?:davet|invite|d)[=/]([A-Za-z0-9_-]{3,40})/i.exec(t); if (m) return m[1];
  const v = /kankahq\.com\/([a-z0-9-]{2,40})\/?$/i.exec(t); if (v && !['app', 'davet', 'indir'].includes(v[1].toLowerCase())) return /^(?=[a-z]*[0-9A-Z])[A-Za-z0-9]{6,16}$/.test(v[1]) ? v[1] : 's:' + v[1].toLowerCase(); // kısa davet linki (sunucu koda, yoksa özel linke bakar)
  return /^[A-Za-z0-9_-]{3,40}$/.test(t) ? t : null;
}
export async function invitePeek(code: string): Promise<InvitePeek | null> { const r = await ask<Record<string, InvitePeek | null>>('invitePeek', [code]); return r?.[code] || null; }
export async function joinInvite(code: string): Promise<{ server?: Server; error?: string }> {
  const r = await ask<Server & { error?: string }>('joinInvite', code.startsWith('s:') ? code.slice(2) : code);
  if (!r || r.error) return { error: r?.error || 'Katılamadın' };
  set(st => { const v = uyeTum([r], st.users)[0]; return { servers: st.servers.some(x => x.id === r.id) ? st.servers.map(x => (x.id === r.id ? v : x)) : [...st.servers, v] }; });
  return { server: r };
}
export async function createServer(o: { name: string; template?: string; discord?: string }): Promise<{ server?: Server; error?: string }> {
  const r = await ask<Server & { error?: string }>('createServer', o);
  if (!r || r.error) return { error: r?.error || 'Sunucu kurulamadı' };
  set(st => ({ servers: st.servers.some(x => x.id === r.id) ? st.servers : [...st.servers, r] }));
  return { server: r };
}
export type DiscoverItem = InvitePeek & { category?: string; badges?: { id: string; ad?: string }[] };
export async function discover(q = '', cat = ''): Promise<{ list: DiscoverItem[]; cats: string[] }> { const r = await ask<{ list?: DiscoverItem[]; cats?: string[] }>('discover', { q, cat }); return { list: r?.list || [], cats: r?.cats || [] }; }

// ---- Grup DM ----
export async function createGroup(members: string[], name?: string): Promise<{ id?: string; error?: string }> { const r = await ask<{ id?: string; error?: string }>('createGroup', { members, name }); return r || { error: 'Grup açılamadı' }; }
export async function groupUpdate(id: string, p: { name?: string; add?: string[]; leave?: boolean }) { const r = await ask<R>('groupUpdate', { id, ...p }); return r?.error || null; }
export async function openDM(other: string): Promise<{ id?: string; error?: string }> { const r = await ask<{ id?: string; error?: string }>('openDM', other); return r || { error: 'Açılamadı' }; }

// ---- Profil ve hesap ----
export async function updateProfile(p: Partial<{ msgFont: string | null; avatar: string | null; bio: string; displayName: string; pronouns: string; bannerImg: string | null; color: string; theme: string[] }>) { const r = await ask<R>('updateProfile', p); return r?.error || null; }
export async function setCustomStatus(text: string, until?: number | null) { const r = await ask<R>('setCustomStatus', { text, until }); return r?.error || null; }
export async function changePassword(old: string, next: string) {
  const r = await ask<R & { token?: string }>('changePassword', { old, next });
  if (r?.token) await setItem(TOKEN, r.token); // diğer cihazlar kapanır, bu cihaz yeni oturumla devam eder
  if (r && !r.error) await e2e.rewrap(next, old).catch(() => {}); // şifreli mesaj yedeği de yeni şifreye geçsin
  return r?.error || null;
}
export async function changeName(name: string, password: string) { const r = await ask<R & { field?: string; name?: string; token?: string }>('changeName', { name, password }); if (r?.token) await setItem(TOKEN, r.token); return r || {}; }
export async function setEmail(email: string, password: string, code?: string) { const r = (await ask<R & { needTfa?: boolean; email?: string }>('setEmail', { email, password, code })) || {}; if (r.ok && r.email) set({ myEmail: r.email }); return r; }
export type Sess = { id: string; cihaz: string; k: string; ip: string; at: number; seen: number; aktif: boolean; bu: boolean; n: number };
export async function sessList(): Promise<Sess[]> { const r = await ask<{ list?: Sess[] }>('sessList'); return r?.list || []; }
export async function sessKill(p: { id?: string; all?: boolean }) { const r = await ask<R & { n?: number }>('sessKill', p); return r || {}; }
export async function tfaStatus() { return (await ask<{ on?: boolean; backupLeft?: number }>('tfaStatus')) || {}; }
export async function tfaSetup(password: string) { return (await ask<R & { secret?: string; uri?: string }>('tfaSetup', { password })) || {}; }
export async function tfaEnable(code: string) { return (await ask<R & { backup?: string[] }>('tfaEnable', { code })) || {}; }
export async function tfaDisable(password: string, code: string) { const r = await ask<R>('tfaDisable', { password, code }); return r?.error || null; }
export async function tfaNewBackup(code: string) { return (await ask<R & { backup?: string[] }>('tfaNewBackup', { code })) || {}; }
export const selectServer = (id: string) => set({ selServer: { id, n: Date.now() } });

// ---- Mesajlaşma (2. paket) ----
// Not: düzenleme / oylama / plan / xox sunucuda "şu an açık oda" (cur) üzerinden çalışır; bu ekranlar zaten o odadayken kullanılır
// Düzenle: şifreli sohbette yeni metin cihazda şifrelenip gider (webdeki gibi)
export async function editMsg(m: Msg, text: string): Promise<string | null> {
  const ch = state.cur; if (!ch) return 'Sohbet açık değil';
  if (!m.enc) { fire('edit', { msgId: m.id, text }); return null; }
  const d = state.dec[m.id];
  if (!d || !('inner' in d)) return 'Bu mesaj açılamadığı için düzenlenemiyor';
  const inner = { ...d.inner, t: text };
  const sl = await e2e.seal(ch, inner); if (!sl) return 'Şifreli düzenleme yapılamadı, biraz sonra tekrar dene';
  set(st => ({ dec: { ...st.dec, [m.id]: { inner } } }));
  fire('edit', { msgId: m.id, enc: sl.enc, fc: sl.fc });
  return null;
}
export const vote = (msgId: string, index: number) => fire('vote', { msgId, index });
export const planToggle = (msgId: string) => fire('planToggle', msgId);
export const xoxMove = (msgId: string, i: number) => fire('xoxMove', { msgId, i });
export async function sendKind(p: Record<string, unknown>) { const r = await ask<{ error?: string }>('message', p); return r?.error || null; }
export async function forwardMsg(from: string, msgId: string, to: string) { const r = await ask<{ error?: string }>('forward', { from, msgId, to }); return r?.error || null; }
export async function threadReply(msgId: string, text: string) { const r = await ask<{ error?: string }>('threadReply', { msgId, text }); return r?.error || null; }
export type Scheduled = { id: string; chId: string; text: string; at: number };
export async function schedule(text: string, at: number) { const r = await ask<{ error?: string }>('schedule', { text, at }); return r?.error || null; }
export async function scheduledList(): Promise<Scheduled[]> { const r = await ask<Scheduled[]>('scheduledList'); return Array.isArray(r) ? r : []; }
export async function unschedule(id: string): Promise<Scheduled[]> { const r = await ask<Scheduled[]>('unschedule', id); return Array.isArray(r) ? r : []; }
export type Gif = { url: string; prev: string; w?: number; h?: number; title?: string };
// src: GIF sağlayıcısı (klipy | giphy); seçicide sağlayıcının şartı olan "Powered by …" yazısı için
export async function gifs(q: string, page = 1): Promise<{ items: Gif[]; error?: string; src?: string }> { const r = await ask<{ items?: Gif[]; error?: string; src?: string }>('gifs', { q, page }); return { items: r?.items || [], error: r?.error, src: r?.src }; }
// Favori GIF ekle / çıkar; cevaptaki liste hemen yazılır (diğer cihazlara sunucu gönderir)
export async function gifFavSet(g: Gif, on: boolean): Promise<string | null> {
  const r = await ask<{ error?: string; list?: Gif[] }>('gifFav', { g, on });
  if (r?.error) return r.error;
  if (r?.list) set({ gifFav: r.list });
  return null;
}
export const isGifFav = (url?: string | null) => !!url && state.gifFav.some(x => x.url === url);
export async function noteGet(key: string) { return (await ask<{ text?: string; at?: number | null }>('noteGet', { key })) || {}; }
export async function noteSet(key: string, text: string) { const r = await ask<{ error?: string; at?: number }>('noteSet', { key, text }); return r || {}; }
// Mesaj bağlantısı (webdeki gibi): kankahq.com/kanal/<sunucu ya da @me>/<oda>/<mesaj>
export function msgLink(chId: string, msgId: string) {
  const f = chId.startsWith('dm:') || chId.startsWith('g:') ? null : findChannel(chId);
  return `${SERVER}/kanal/${encodeURIComponent(f ? f.server.id : '@me')}/${encodeURIComponent(chId)}/${encodeURIComponent(msgId)}`;
}
// Metindeki :isim: sunucu emojileri: önce o odanın sunucusu, sonra üye olunan diğer sunucular
export function emojiMap(chId?: string): Record<string, string> {
  const out: Record<string, string> = {};
  const own = chId ? findChannel(chId)?.server : null;
  for (const s of [...state.servers.filter(x => x !== own), ...(own ? [own] : [])]) for (const [k, v] of Object.entries((s as any).emojis || {})) out[k] = v as string;
  return out;
}

// ---- Topluluk (4. paket) ----
export async function ticketOpen(serverId: string, reason: string) { return (await ask<{ error?: string; channelId?: string }>('ticketOpen', { serverId, reason })) || {}; }
export async function ticketClaim(channelId: string) { const r = await ask<{ error?: string }>('ticketClaim', { channelId }); return r?.error || null; }
export async function ticketClose(channelId: string) { const r = await ask<{ error?: string }>('ticketClose', { channelId }); return r?.error || null; }
export type TopRow = { name: string; xp: number; level: number; streak: number; rank?: number };
export async function hqTops() { return (await ask<{ lvl: TopRow[]; stk: TopRow[]; me: TopRow & { lvlRank: number; stkRank: number } } | null>('hqTops')) || null; }
export async function leaderboard(serverId: string): Promise<TopRow[]> { const r = await ask<TopRow[]>('leaderboard', serverId); return Array.isArray(r) ? r : []; }
export async function myBadges() { return (await ask<{ all?: string[]; hidden?: string[]; meta?: Record<string, [string, string, string]> }>('myBadges', {})) || {}; }
export async function hideBadges(hidden: string[]) { const r = await ask<{ error?: string }>('hideBadges', { hidden }); return r?.error || null; }

// ---- Hesap: giriş sesi, gizlilik, sunucu etiketi, davet kodları, veri indirme ----
export function setAcct(patch: Partial<Acct>) { set(st => ({ acct: { ...st.acct, ...patch } })); }
export async function setEntrySound(v: { s: string | null; id: string } | null): Promise<string | null> {
  const r = await ask<{ ok?: boolean; error?: string; entry?: Acct['entry'] }>('sbEntry', v);
  if (r?.ok) setAcct({ entry: r.entry || null });
  return r?.ok ? null : r?.error || 'Bağlantı yok';
}
export async function statPrefs(p: { wrapOff?: boolean; matchOff?: boolean; wipe?: boolean }): Promise<string | null> {
  const r = await ask<{ ok?: boolean; error?: string; wrapOff?: boolean; matchOff?: boolean }>('statPrefs', p);
  if (r?.ok) setAcct({ wrapOff: !!r.wrapOff, matchOff: !!r.matchOff });
  return r?.ok ? null : r?.error || 'Bağlantı yok';
}
// ---- Kaydedilenler ve hatırlatıcılar ----
export type Saved = { id: string; ch: string; mid: string; at: number; remind?: number | null; fired?: number | null; gone?: boolean; where?: string; snap?: { author?: string | null; text?: string; enc?: boolean; time?: number } };
const savedSubs = new Set<() => void>();
const emitSaved = () => savedSubs.forEach(f => f());
export const onSavedChange = (f: () => void) => { savedSubs.add(f); return () => { savedSubs.delete(f); }; };
export const savedList = () => ask<{ list?: Saved[] }>('savedList', {}).then(r => r?.list || null);
export async function savedAdd(ch: string, mid: string, remind?: number | null) { const r = await ask<{ ok?: boolean; error?: string }>('savedAdd', { ch, mid, ...(remind !== undefined ? { remind } : {}) }); return r?.ok ? null : r?.error || 'Bağlantı yok'; }
export async function savedDel(id: string) { const r = await ask<{ ok?: boolean; error?: string }>('savedDel', id); return r?.ok ? null : r?.error || 'Bağlantı yok'; }
export async function setTag(sid: string | null): Promise<string | null> {
  const r = await ask<{ ok?: boolean; error?: string }>('tagSet', sid);
  return r?.ok ? null : r?.error || 'Bağlantı yok';
}
export type TagInfo = TagDef & { id: string; uye: number; takan: number; member: boolean; canUse: boolean; mine: boolean; public: boolean };
export const tagInfo = (sid: string) => ask<TagInfo | null>('tagInfo', sid);
export type InvCode = { code: string; usedBy?: string | null; at?: number };
export const myCodes = () => ask<{ ok?: boolean; error?: string; beta?: boolean; codes?: InvCode[]; joined?: number }>('myCodes');
export const exportData = () => ask<{ ok?: boolean; error?: string; data?: unknown }>('exportData');
export async function onbSet(k: 'dismissed' | 'done' | 'seen') {
  const r = await ask<{ ok?: boolean; onb?: Onb }>('onbSet', k);
  if (r?.onb) setAcct({ onb: r.onb });
}
export async function setBotDm(on: boolean) { const r = await ask<{ ok?: boolean; on?: boolean }>('setBotDm', on); if (r?.ok) set(st => ({ acct: { ...st.acct, botDmOff: !r.on } })); return !!r?.ok; }
export const onbClaim = () => ask<{ ok?: boolean; error?: string }>('onbClaim');
export const onbMarkInvite = (serverId?: string) => fire('onbMark', { k: 'invite', serverId });
export type LiveInfo = { since?: number | null; q?: string | null; viewers?: number; audio?: boolean; thumb?: string | null; thumbAt?: number | null; locked?: boolean } | null;
export const liveInfo = (name: string, ch: string) => ask<LiveInfo>('liveInfo', { name, ch });
export type WatchSt = { videoId: string; playing: boolean; time: number; at: number; by: string };
// Birlikte izle: sunucu sadece açık sohbete (cur) uygular
export const watchStart = (url: string) => fire('watchSet', url);
export const watchCtl = (playing: boolean, time: number) => {
  const c = state.cur; if (c) set(st => ({ watch: { ...st.watch, [c]: st.watch[c] ? { ...st.watch[c]!, playing, time, at: Date.now(), by: st.me || '' } : null } }));
  fire('watchCtl', { playing, time });
};
export const watchStop = () => fire('watchStop');
export const showToast = (t: string | null) => set(st => ({ toast: t ? { t, n: (st.toast?.n || 0) + 1 } : null }));
