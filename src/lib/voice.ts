// Sesli odalar ve aramalar. Webdekiyle aynı yapı: odadaki herkes birbirine doğrudan bağlanır (WebRTC, P2P),
// sunucu sadece bağlantı bilgilerini iletir ('signal'). Arama = "call:<sohbet>" adlı sesli oda + 'ring' bildirimi.
// Bağlantı kurma "kibar/kaba" kuralıyla (perfect negotiation): iki taraf aynı anda teklif yaparsa kimliği küçük olan geri çekilir.
import { Alert, AppState, Platform, Vibration } from 'react-native';
import { createAudioPlayer } from 'expo-audio';
import { loopOn, loopStart, loopStop, playSound as playSound0, type Snd } from './sounds';
import { callKitOn, endCallKit, muteCallKit } from './callkit';
// iPhone: uygulama sesi çalınınca ses oturumu yeniden ayarlanıp hoparlör seçimi düşebiliyor; seste isek hemen geri koy
function playSound(k: Snd) { playSound0(k); if (Platform.OS === 'ios' && st().myVoice) setTimeout(() => setSpeaker(st().speaker), 350); }
import { oturumuTut, setRecording } from './audioMode';
import { playNote } from './instrEngine';
import { abs } from './config';
import { ask, fire, getState, type State, onSocket, setVoice, socketId, findChannel, displayName, dmPeers, afterAuth, showToast } from './kanka';
import { router } from 'expo-router';
import { can as canSrv } from './admin';
import { iosYayin, onYayinBitti, yayinBaslat, yayinDurdur, yayinVar } from './yayin';
import { RTCPeerConnection, mediaDevices, MediaStream, audioStart, audioStop, setSpeaker, setRotaHandler, kulaklikVar, rotalar, rotaSec, type Rota, bgStart, bgStop, bgUpdate, setBgActionHandler, webPlay, webStop } from './rtc';

type PC = any; // RTCPeerConnection (react-native-webrtc ya da tarayıcı)
const peers: Record<string, PC> = {};
(globalThis as any).__kankaSes = peers; // geliştirme testleri için (web önizlemesi)
const peerNames: Record<string, string> = {};
let localStream: any = null;
let speakT: ReturnType<typeof setInterval> | null = null;
let joining = false;
let vSid: string | null = null; // sesli odaya girdiğimiz bağlantının kimliği (sunucu güncellenince kesintisiz dönüş için)
// Görüntü: kamera herkese gider; ekran yayını sadece izlemek isteyenlere (webdeki gibi, gereksiz yükleme olmasın)
let videoStream: any = null;
let videoKind: 'cam' | 'screen' | null = null;
const watchers = new Set<string>();
const remoteVideo: Record<string, any> = {};
export const getRemoteVideo = (sid: string) => remoteVideo[sid] || null;
export const getLocalVideo = () => videoStream;
export const sidOf = (name: string) => Object.keys(peers).find(s => peerNames[s] === name) || null;
const bump = () => setVoice({ vVer: st().vVer + 1 });

const st = getState;
const iceCfg = () => ({ iceServers: st().ice?.length ? st().ice : [{ urls: ['stun:stun.l.google.com:19302'] }] });

function makePeer(sid: string): PC {
  const pc: PC = new (RTCPeerConnection as any)(iceCfg());
  pc._iceRef = st().ice;
  // _q: bu bağlantının sinyalleri sırayla işlenir; _cand: karşı tarafın açıklaması gelmeden gelen ağ adayları (kaybolmasın)
  Object.assign(pc, { _sid: sid, _polite: (socketId() || '') < sid, _making: false, _ignore: false, _q: Promise.resolve(), _cand: [] as any[], _bas: Date.now() });
  peers[sid] = pc;
  setTimeout(syncPeers);
  // Müzik botları ('~' ile başlar) sadece dinlenir: mikrofonu bota göndermek yükleme hattını boşuna doldurur (webdeki gibi)
  if (sid.startsWith('~')) pc.addTransceiver('audio', { direction: 'recvonly' });
  else localStream?.getTracks().forEach((t: any) => pc.addTrack(t, localStream));
  if (videoStream && !sid.startsWith('~')) setTimeout(() => feedPeer(sid));
  pc.onicecandidate = (e: any) => { if (e.candidate) fire('signal', { to: pc._sid, data: { ice: e.candidate } }); }; // yeniden bağlanan karşı tarafın yeni kimliğine
  pc.onnegotiationneeded = async () => {
    try { pc._making = true; await pc.setLocalDescription(); pc._teklif = Date.now(); fire('signal', { to: pc._sid, data: { sdp: pc.localDescription } }); }
    catch (e) { console.warn('ses teklifi', e); } finally { pc._making = false; }
  };
  pc.ontrack = (e: any) => {
    if (e.track?.kind === 'video') {
      const s0 = e.streams?.[0];
      remoteVideo[sid] = s0 && s0.getVideoTracks?.().length ? s0 : new (MediaStream as any)([e.track]);
      e.track.onunmute = bump; e.track.onended = bump; e.track.onmute = bump;
      bump(); return;
    }
    if (st().deaf) e.track.enabled = false;
    webPlay(sid + ':' + (e.streams?.[0]?.id || e.track.id), e.streams?.[0] || new (MediaStream as any)([e.track]));
  };
  pc.onconnectionstatechange = () => {
    clearTimeout(pc._rt);
    if (pc.connectionState === 'connected') { pc._bozuk = 0; pc._teklif = 0; return; }
    pc._bozuk ||= Date.now();
    if (pc.connectionState === 'failed') yolTazele(pc);
    else if (pc.connectionState === 'disconnected') pc._rt = setTimeout(() => pc.connectionState === 'disconnected' && yolTazele(pc), 3000);
  };
  return pc;
}
// Bağlantı koptu: yeni ağ yolu ara (ICE restart). İki taraf aynı anda denerse kibar taraf geri çekilir.
function yolTazele(pc: PC) {
  const now = Date.now(); if (now - (pc._rs || 0) < 6000) return; pc._rs = now;
  try { pc.restartIce?.(); } catch {}
}
// Sinyaller bağlantı başına sırayla işlenir: teklif işlenirken gelen ağ adayı kaybolmasın (kaybolan aday = bazen hiç bağlanmayan ses)
async function sinyalIsle(pc: PC, data: any) {
  if (peers[pc._sid] !== pc) return; // bu arada kapandı
  if (data.sdp) {
    const offer = data.sdp.type === 'offer';
    const collision = offer && (pc._making || pc.signalingState !== 'stable');
    pc._ignore = !pc._polite && collision; if (pc._ignore) return;
    if (!offer && pc.signalingState !== 'have-local-offer') return; // geç gelen/eski cevap
    await pc.setRemoteDescription(data.sdp);
    if (!offer) pc._teklif = 0;
    for (const c of pc._cand.splice(0)) { try { await pc.addIceCandidate(c); } catch {} }
    if (offer) { await pc.setLocalDescription(); fire('signal', { to: pc._sid, data: { sdp: pc.localDescription } }); }
  } else if (data.ice) {
    if (!pc.remoteDescription) { if (pc._cand.length < 60) pc._cand.push(data.ice); return; }
    try { await pc.addIceCandidate(data.ice); } catch (e) { if (!pc._ignore) console.warn(e); }
  }
}
// Odaya girerken (henüz bağlantılar kurulmadan) gelen sinyaller bekletilir, giriş bitince işlenir
const sigBekle: { from: string; data: any }[] = [];
function sinyalAl(from: string, data: any) {
  if (!data || typeof data !== 'object') return;
  if (joining) { if (sigBekle.length < 300) sigBekle.push({ from, data }); return; }
  if (!st().myVoice || !localStream) return;
  const pc = peers[from] || makePeer(from);
  pc._q = pc._q.then(() => sinyalIsle(pc, data)).catch((e: unknown) => console.warn('ses bağlantısı', e));
}
function bekleyenSinyaller() { const l = sigBekle.splice(0); for (const x of l) sinyalAl(x.from, x.data); }

// ---- Ses sağlığı: takılan bağlantıları ve düşen mikrofonu kendiliğinden toparla ----
let saglikT: ReturnType<typeof setInterval> | null = null, agirDeneme = 0, sonAgir = 0, micYeni = false;
const micCanli = () => { const t = localStream?.getAudioTracks?.()[0]; return !!t && t.readyState !== 'ended'; };
// Mikrofon başka bir uygulama / telefon araması yüzünden kapandıysa yenisini al ve bütün bağlantılara tak
async function micYenile() {
  if (micYeni || !st().myVoice) return; micYeni = true;
  try {
    const s = await getMic(), t = s.getAudioTracks()[0], eski = localStream;
    if (!st().myVoice) { s.getTracks().forEach((x: any) => x.stop()); return; }
    localStream = s;
    for (const pc of Object.values(peers)) for (const snd of pc.getSenders?.() || []) if (snd !== pc._vsender && (snd.track?.kind === 'audio' || snd.track === null)) snd.replaceTrack(t).catch(() => {});
    eski?.getTracks().forEach((x: any) => { try { x.stop(); } catch {} });
    applyMute();
  } catch (e) { console.warn('mikrofon yenilenemedi', e); } finally { micYeni = false; }
}
// Ses sağlık bekçisi (webdekiyle aynı, sunucuya 'sesSorun'): sunucu yeni ses sunucusu listesi gönderdiyse (yedek röle, yeni şifre)
// açık bağlantılara da uygulanır (eskiden sadece yeni bağlantılar alıyordu); 20 sn bağlanamayan taze listeyle dener, 45 sn'de
// kullanıcıya bir kez söylenir ve ekibe bildirilir; bağlıyken 12 sn hiç ses paketi gelmezse (susturulmuşken de sessizlik paketi gelir) tek yönlü ses.
const SES_PLAT = Platform.OS === 'web' ? 'web' : Platform.OS;
// Sayaç kişiye bağlı: odaya yeniden girince (fullRejoin) bağlantılar yenilense de 45 sn dolsun, uyarı kişi başına bir kez
const sesIlk: Record<string, number> = {}, sesUyardi = new Set<string>();
function sesKopuk(pc: PC, now: number) {
  const ad = peerNames[pc._sid] || pc._sid, b = pc._bozuk || pc._bas || now; sesIlk[ad] ||= b;
  if (now - b > 20000 && !pc._taze) { pc._taze = 1; ask<any[]>('iceIste').then(l => { if (Array.isArray(l) && l.length) setVoice({ ice: l }); }); }
  if (now - sesIlk[ad] > 45000 && !pc._bil) { pc._bil = 1; sesBildir(pc, 'baglanamadi');
    if (!sesUyardi.has(ad)) { sesUyardi.add(ad); setVoice({ vToast: `${displayName(peerNames[pc._sid] || '?')} ile ses bağlantısı kurulamıyor. Düzeltmeye çalışıyoruz, ekibe de bildirildi.` }); } }
}
function iceUygula(pc: PC) {
  const l = st().ice; if (pc._iceRef === l) return; pc._iceRef = l;
  try { pc.setConfiguration?.(iceCfg()); } catch {}
  if (pc.connectionState !== 'connected') { pc._rs = 0; yolTazele(pc); }
}
async function sesBildir(pc: PC, tur: 'baglanamadi' | 'tek-yon') {
  const y = new Set<string>(), u = new Set<string>();
  try { (await pc.getStats()).forEach((r: any) => { if (r.type === 'local-candidate') y.add(r.candidateType); if (r.type === 'remote-candidate') u.add(r.candidateType); }); } catch {}
  fire('sesSorun', { sid: pc._sid, tur, plat: SES_PLAT, yerel: [...y], uzak: [...u], turn: (st().ice || []).some((x: any) => [].concat(x.urls).some((v: string) => /^turns?:/.test(v))) });
}
async function tekYon(pc: PC, now: number) {
  const ister = (pc.getTransceivers?.() || []).some((t: any) => t.receiver?.track?.kind === 'audio' && /recv/.test(t.currentDirection || ''));
  let pk = 0; try { (await pc.getStats()).forEach((r: any) => { if (r.type === 'inbound-rtp' && r.kind === 'audio') pk += r.packetsReceived || 0; }); } catch { return; }
  if (!ister || pk !== pc._pk) { pc._pk = pk; pc._pkAt = now; return; }
  if (now - (pc._pkAt || now) > 12000 && now - (pc._tekAt || 0) > 60000) { pc._tekAt = now; pc._rs = 0; yolTazele(pc); if (!pc._tekBil) { pc._tekBil = 1; sesBildir(pc, 'tek-yon'); } }
}
function saglik() {
  const ch = st().myVoice; if (!ch || joining) return;
  if (localStream && !micCanli()) micYenile();
  const now = Date.now(), list = Object.values(peers).filter((pc: PC) => !pc._sid.startsWith('~'));
  for (const pc of list) {
    iceUygula(pc);
    if (pc.connectionState === 'connected') { delete sesIlk[peerNames[pc._sid] || pc._sid]; pc._taze = 0; pc._bil = 0; tekYon(pc, now); }
    else sesKopuk(pc, now);
    // Gönderdiğimiz teklif cevapsız kaldı (karşı taraf o sırada yeniden bağlanıyordu): geri al. Yoksa bu bağlantıda
    // bir daha hiçbir görüşme (kamera, yayın, kopunca yeni yol) yapılamaz. Bağlantı kopuksa hemen yeniden teklif et.
    if (pc.signalingState === 'have-local-offer' && pc._teklif && now - pc._teklif > 8000 && !pc._making) {
      pc._teklif = 0;
      pc.setLocalDescription({ type: 'rollback' }).then(() => { if (pc.connectionState !== 'connected') { pc._rs = 0; yolTazele(pc); } }).catch(() => {});
      continue;
    }
    if (pc.connectionState === 'connected') { pc._bozuk = 0; continue; }
    pc._bozuk ||= now;
    if (now - pc._bozuk > 8000 && pc.signalingState === 'stable') yolTazele(pc);
  }
  // Kimseye bağlanamıyoruz (bizim ağımız değişti / takıldı): odaya sessizce yeniden gir
  const hepsi = list.length > 0 && list.every((pc: PC) => pc._bozuk && now - pc._bozuk > 25000 && now - pc._bas > 25000);
  if (hepsi && agirDeneme < 3 && now - sonAgir > 45000) { for (const pc of list) if (!pc._bil) { pc._bil = 1; sesBildir(pc, 'baglanamadi'); } agirDeneme++; sonAgir = now; setVoice({ vToast: 'Ses bağlantısı tazeleniyor…' }); fullRejoin(ch); }
}
function saglikBaslat() { if (!saglikT) saglikT = setInterval(saglik, 4000); }
function saglikDur() { if (saglikT) clearInterval(saglikT); saglikT = null; }

// Bağlantı tamamen koptuysa: bütün eşleri kapatıp aynı odaya yeniden gir (mikrofon kapanmaz; arka planda yeniden açılamayabilir)
async function fullRejoin(ch: string) {
  for (const sid of Object.keys(peers)) closePeer(sid);
  if (speakT) { clearInterval(speakT); speakT = null; }
  if (videoStream) stopVideo(true);
  setVoice({ myVoice: null });
  for (let i = 0; i < 5; i++) {
    const r = await joinVoice(ch, { rejoin: true });
    if (!r.error || st().myVoice) return;
    if (!/bağlan|cevap|sunucu/i.test(r.error)) { showToast(`Sesli odaya geri dönülemedi: ${r.error}`); break; } // izin, dolu oda vb.: tekrar denemenin anlamı yok
    await new Promise(res => setTimeout(res, 1500 * (i + 1)));
  }
  if (!st().myVoice) { localStream?.getTracks().forEach((t: any) => t.stop()); localStream = null; saglikDur(); oturumuTut(false); audioStop(); bgStop(); setRecording(false); }
}

function closePeer(sid: string) {
  try { peers[sid]?.close(); } catch {}
  delete peers[sid]; delete peerNames[sid]; delete remoteVideo[sid]; watchers.delete(sid); webStop(sid);
  const m = { ...st().vMedia }; delete m[sid];
  setVoice({ vMedia: m, ...(st().vWatch === sid ? { vWatch: null } : {}) });
  syncPeers(); bump();
}

// ---- Kamera ve ekran paylaşımı ----
function tune(pc: PC, tries = 0) {
  const snd = pc._vsender; if (!snd?.track) return;
  try {
    const p = snd.getParameters();
    if (!p.encodings?.length) { if (tries < 10) setTimeout(() => tune(pc, tries + 1), 500); return; }
    p.encodings[0].maxBitrate = videoKind === 'screen' ? 2_500_000 : 1_200_000;
    p.encodings[0].maxFramerate = videoKind === 'screen' ? 24 : 30;
    snd.setParameters(p).catch(() => {});
  } catch {}
}
function feedPeer(sid: string) {
  const pc = peers[sid]; if (!pc || sid.startsWith('~')) return;
  const share = !!videoStream && (videoKind === 'cam' || watchers.has(sid));
  const vt = share ? videoStream.getVideoTracks()[0] : null;
  if (pc._vsender) pc._vsender.replaceTrack(vt).catch(() => {});
  else if (vt) pc._vsender = pc.addTrack(vt, videoStream);
  if (vt) setTimeout(() => tune(pc), 300);
}
const feedAll = () => Object.keys(peers).forEach(feedPeer);
function sendMedia() {
  if (!st().myVoice) return;
  fire('media', { cam: videoKind === 'cam', screen: videoKind === 'screen', streamId: videoStream?.id || null, viewers: watchers.size, q: videoKind === 'screen' ? '720p30' : null, audio: false });
}
export function stopVideo(silent = false) {
  if (videoStream && !silent) playSound(videoKind === 'screen' ? 'liveEnd' : 'camOff');
  if (videoKind === 'screen' && iosYayin()) yayinDurdur(); // iPhone: kırmızı "yayın" çubuğu da kapansın
  videoStream?.getTracks().forEach((t: any) => t.stop());
  videoStream = null; videoKind = null; watchers.clear();
  for (const pc of Object.values(peers)) pc._vsender?.replaceTrack(null).catch(() => {});
  if (!silent) sendMedia();
  setVoice({ myCam: false, myScreen: false }); bump();
}
export async function toggleCam(): Promise<{ error?: string }> {
  if (!st().myVoice) return {};
  if (videoKind === 'cam') { stopVideo(); return {}; }
  let s: any;
  try { s = await (mediaDevices as any).getUserMedia({ audio: false, video: { facingMode: 'user', width: 1280, height: 720, frameRate: 30 } }); }
  catch { return { error: 'Kameraya erişilemedi. Ayarlardan Kanka\'ya kamera izni ver.' }; }
  if (!st().myVoice) { s.getTracks().forEach((t: any) => t.stop()); return {}; }
  if (videoStream) stopVideo(true);
  videoStream = s; videoKind = 'cam';
  s.getVideoTracks()[0].onended = () => { if (videoStream === s) stopVideo(); };
  setVoice({ myCam: true, myScreen: false, camFront: true }); playSound('camOn');
  feedAll(); sendMedia(); bump();
  return {};
}
export function flipCam() {
  const t = videoStream?.getVideoTracks()[0]; if (videoKind !== 'cam' || !t) return;
  const front = !st().camFront;
  try { if (typeof t._switchCamera === 'function') t._switchCamera(); else t.applyConstraints?.({ facingMode: front ? 'user' : 'environment' }); } catch {}
  setVoice({ camFront: front });
}
export async function toggleScreen(): Promise<{ error?: string }> {
  if (!st().myVoice) return {};
  if (videoKind === 'screen') { stopVideo(); return {}; }
  if (!(mediaDevices as any).getDisplayMedia) return { error: 'Bu cihaz ekran paylaşımını desteklemiyor.' };
  if (iosYayin() && !yayinVar()) return { error: 'Bu cihazda ekran paylaşımı kullanılamıyor.' };
  let s: any;
  try { s = await (mediaDevices as any).getDisplayMedia({ video: true, audio: false }); }
  catch { return { error: 'Ekran paylaşımı başlatılamadı.' }; }
  // iPhone: uygulama soketi açtı; şimdi sistemin yayın penceresi, kişi "Yayını Başlat"a basınca kareler gelir
  if (iosYayin() && !(await yayinBaslat())) { s.getTracks().forEach((t: any) => t.stop()); return {}; }
  if (!st().myVoice) { s.getTracks().forEach((t: any) => t.stop()); if (iosYayin()) yayinDurdur(); return {}; }
  if (videoStream) stopVideo(true);
  videoStream = s; videoKind = 'screen'; watchers.clear();
  s.getVideoTracks()[0].onended = () => { if (videoStream === s) stopVideo(); };
  setVoice({ myScreen: true, myCam: false }); playSound('live');
  feedAll(); sendMedia(); bump();
  return {};
}
// Başkasının ekran yayınını izle / bırak
// iPhone: yayın kırmızı çubuktan ya da Denetim Merkezi'nden durdurulunca
onYayinBitti(() => { if (videoKind === 'screen') stopVideo(); });

export function watchStream(sid: string, on = true) {
  const cur = st().vWatch;
  if (on && cur && cur !== sid) fire('streamWatch', { to: cur, on: false });
  setVoice({ vWatch: on ? sid : cur === sid ? null : cur });
  fire('streamWatch', { to: sid, on });
}
const syncPeers = () => setVoice({ vPeers: [...new Set(Object.keys(peers).map(s => peerNames[s]).filter(Boolean))] });

// Konuşan göstergesi: bağlantı istatistiklerindeki ses seviyesi
const sbTalk: Record<string, number> = {}; // ses paneliyle ses çalan kişi: bu ana kadar konuşuyor görünür
async function speakTick() {
  const speaking: Record<string, boolean> = {};
  let mine = 0;
  for (const [sid, pc] of Object.entries(peers)) {
    try {
      const stats = await pc.getStats();
      stats.forEach((r: any) => {
        if (r.type === 'inbound-rtp' && r.kind === 'audio' && (r.audioLevel ?? 0) > 0.02) speaking[peerNames[sid] || sid] = true;
        if (r.type === 'media-source' && r.kind === 'audio') mine = Math.max(mine, r.audioLevel ?? 0);
      });
    } catch {}
  }
  const me = st().me; if (me && mine > 0.02 && !st().muted) speaking[me] = true;
  const now = Date.now(); for (const [n, t] of Object.entries(sbTalk)) { if (t > now) speaking[n] = true; else delete sbTalk[n]; } // ses paneli çalan konuşuyor görünsün
  const prev = st().speaking;
  if (Object.keys(prev).join() !== Object.keys(speaking).join()) setVoice({ speaking });
}

async function getMic() {
  return (mediaDevices as any).getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, video: false });
}

export function voiceTitle(ch: string | null) {
  if (!ch) return '';
  if (ch.startsWith('call:')) { const c = ch.slice(5); const other = c.startsWith('dm:') ? dmPeers(c).find(n => n !== st().me) : null; return other ? `${displayName(other)} ile arama` : 'Grup araması'; }
  return findChannel(ch)?.channel.name || 'Sesli oda';
}

export async function joinVoice(ch: string, opt: { rejoin?: boolean } = {}): Promise<{ error?: string }> {
  if (joining) return { error: 'Bağlanılıyor…' };
  if (st().myVoice === ch) return {};
  joining = true; sigBekle.length = 0; setVoice({ vConnecting: true });
  if (!opt.rejoin) agirDeneme = 0;
  try {
    // Önce izin: yoksa mikrofon açılmaz, bulunduğun odadan da çıkılmaz
    const can = await Promise.race([ask<{ error?: string }>('voiceCan', ch), new Promise<{ error?: string }>(r => setTimeout(() => r({}), 4000))]); // eski sunucu cevap vermezse beklemeden devam
    if (can?.error) return { error: can.error };
    const prev = st().myVoice;
    await setRecording(true); // iOS: önce oturum kayda açık olsun, yoksa sonraki sesler mikrofonu keser
    // Açık mikrofon varsa onu kullan (yeniden bağlanırken arka planda yeni mikrofon açılamayabilir)
    if (!localStream || !micCanli()) { try { localStream?.getTracks().forEach((t: any) => t.stop()); localStream = await getMic(); } catch { localStream = null; if (!prev) setRecording(false); return { error: 'Mikrofona erişilemedi. Ayarlardan Kanka\'ya mikrofon izni ver.' }; } }
    const r = await ask<{ error?: string; stage?: { speakers: string[]; hands: string[] } | null; srvMuted?: boolean; srvDeaf?: boolean; peers?: { sid: string; name: string; media?: { cam?: boolean; screen?: boolean } | null }[] }>('voiceJoin', ch);
    if (r?.error || !r) { // girilemedi: eski odada kal; hiçbir odada değilken açtığımız mikrofonu kapat
      if (!prev && !opt.rejoin) { localStream?.getTracks().forEach((t: any) => t.stop()); localStream = null; setRecording(false); }
      return { error: r?.error || 'Bağlantı yok' };
    }
    if (prev) { // sunucu eski odadan çıkardı; burada da eski bağlantıları kapat (mikrofon açık kalır)
      if (speakT) { clearInterval(speakT); speakT = null; }
      if (videoStream) stopVideo(true);
      for (const sid of Object.keys(peers)) closePeer(sid);
      setVoice({ speaking: {}, vPeers: [], vMedia: {}, vWatch: null, myCam: false, myScreen: false, vStage: null });
    }
    await audioStart(st().speaker); // kayıt modu yukarıda açıldı; ses yönü (hoparlör/ahize) en son InCallManager'da kalsın
    setTimeout(cikisYenile, 1200);
    oturumuTut(true); // iPhone: kısa sesler bitince ses oturumu kapanmasın (mikrofon ve hoparlör düşmesin)
    setVoice({ myVoice: ch, speaking: {}, vStage: r.stage || null, srvMuted: r.srvMuted ? { by: st().srvMuted?.by || null } : null, srvDeaf: r.srvDeaf ? { by: st().srvDeaf?.by || null } : null, ...(r.srvMuted || r.srvDeaf || st().ptt ? { muted: true } : {}), ...(r.srvDeaf ? { deaf: true } : {}) });
    vSid = socketId();
    applyMute();
    const vm: State['vMedia'] = {};
    for (const p of r.peers || []) { peerNames[p.sid] = p.name; if (p.media) vm[p.sid] = { name: p.name, cam: !!p.media.cam, screen: !!p.media.screen }; makePeer(p.sid); }
    setVoice({ vMedia: vm });
    if (ch.startsWith('call:')) { const live = Object.entries(vm).find(([, m]) => m.screen); if (live) watchStream(live[0]); }
    speakT = setInterval(speakTick, 450);
    if (!ch.startsWith('call:') && !opt.rejoin) playSound('join');
    bgStart(voiceTitle(ch), st().muted || st().deaf);
    saglikBaslat();
    return {};
  } finally { joining = false; setVoice({ vConnecting: false }); bekleyenSinyaller(); }
}

export async function leaveVoice(notify = true) {
  const ch = st().myVoice; loopStop('out');
  if (ch?.startsWith('call:')) endCallKit(ch.slice(5)); // iPhone arama ekranı da kapansın
  if (ch) playSound(ch.startsWith('call:') ? 'callEnd' : 'leave');
  if (speakT) { clearInterval(speakT); speakT = null; }
  if (videoStream) stopVideo(true);
  for (const sid of Object.keys(peers)) closePeer(sid);
  localStream?.getTracks().forEach((t: any) => t.stop()); localStream = null;
  if (notify && ch) fire('voiceLeave');
  saglikDur(); sigBekle.length = 0;
  audioStop(); bgStop(); setRecording(false); setTimeout(() => { if (!st().myVoice && !joining) oturumuTut(false); }, 1500); // çıkış sesi bitsin
  setVoice({ myVoice: null, speaking: {}, outgoing: null, vPeers: [], vMedia: {}, vWatch: null, myCam: false, myScreen: false, vStage: null, srvMuted: null, ...(st().srvDeaf ? { srvDeaf: null, deaf: false } : {}) });
}

// Sahnede konuşmacı değilsen mikrofonun kapalı kalır (dinleyici)
export const isListener = () => { const s = st(); return !!s.vStage && !!s.me && !s.vStage.speakers.includes(s.me); };
function applyMute() {
  const { muted, deaf } = st();
  localStream?.getAudioTracks().forEach((t: any) => { t.enabled = !muted && !deaf && !isListener(); });
  for (const pc of Object.values(peers)) pc.getReceivers?.().forEach((r: any) => { if (r.track?.kind === 'audio') r.track.enabled = !deaf; });
  if (st().myVoice) fire('vflags', { m: muted || deaf || isListener(), d: deaf });
  if (!st().ptt) bgUpdate(muted || deaf);
}
// Bas-konuş: açınca mikrofon kapanır, düğmeye basılıyken açılır (sesler çalmaz, sadece bırakınca kısa bir tık)
export function setPtt(on: boolean) {
  setVoice({ ptt: on, ...(on ? { muted: true } : {}) }); applyMute();
  setVoice({ vToast: on ? 'Bas-konuş açık: konuşmak için düğmeyi basılı tut.' : 'Bas-konuş kapandı. Mikrofonun kapalı, açmak için mikrofona dokun.' });
}
export function pttHold(down: boolean) {
  if (!st().ptt || isListener() || st().srvDeaf) return;
  setVoice({ muted: !down, ...(down ? { deaf: false } : {}) }); applyMute();
  if (Platform.OS !== 'web') Vibration.vibrate(down ? 15 : 8);
}
export function toggleMute() {
  if (st().srvDeaf) { srvDeafUyar(); return; }
  const sm = st().srvMuted, f = sm && st().myVoice ? findChannel(st().myVoice!) : null;
  if (sm) { // Discord'daki gibi: seste susturma yetkisi olan kendi susturmasını kaldırabilir
    if (f && canSrv(f.server, 'voiceMute')) { voiceMod(f.server.id, st().me!, 'unmute').then(e => { if (e) setVoice({ vToast: e }); else { setVoice({ muted: false, srvMuted: null }); applyMute(); } }); return; }
    setVoice({ vToast: `${sm.by ? displayName(sm.by) + ' seni' : 'Bir yetkili seni'} seste herkes için susturdu. Sadece yetkililer kaldırabilir.` }); return; }
  if (isListener()) { setVoice({ vToast: 'Sahnede dinleyicisin. Konuşmak için söz iste.' }); return; } const m = !st().muted; setVoice({ muted: m, ...(m ? {} : { deaf: false }) }); applyMute(); playSound(m ? 'mute' : 'unmute'); const ch = st().myVoice; if (ch?.startsWith('call:')) muteCallKit(ch.slice(5), m); }
function srvDeafUyar() { const sd = st().srvDeaf, f = sd && st().myVoice ? findChannel(st().myVoice!) : null; // yetkili sağırlaştırdıysa sadece yetkili kaldırır
  if (f && canSrv(f.server, 'voiceMute')) { voiceMod(f.server.id, st().me!, 'undeafen').then(e => { if (e) setVoice({ vToast: e }); }); return; }
  setVoice({ vToast: `${sd?.by ? displayName(sd.by) + ' seni' : 'Bir yetkili seni'} seste sağırlaştırdı. Sadece yetkililer kaldırabilir.` });
}
export function toggleDeaf() { if (st().srvDeaf) { srvDeafUyar(); return; } const d = !st().deaf; setVoice({ deaf: d }); applyMute(); playSound(d ? 'deafen' : 'undeafen'); }
// Ses çıkışı seçimi (hoparlör düğmesi): Bluetooth, kulaklık, hoparlör, telefon ahizesi
export { rotalar as sesCikislari };
export type { Rota };
export async function cikisYenile() {
  try { const l = await rotalar(); const s = l.find(x => x.secili); setVoice({ sesCikis: s?.tur || (st().speaker ? 'hoparlor' : 'ahize') }); } catch {}
}
export function cikisSec(id: string) {
  const hop = rotaSec(id); setVoice({ speaker: hop });
  setTimeout(cikisYenile, 700); setTimeout(cikisYenile, 2000); // Bluetooth'a geçiş bir iki saniye sürebilir
}
export function toggleSpeaker() {
  const s = !st().speaker; setVoice({ speaker: s }); setSpeaker(s);
  if (kulaklikVar()) setVoice({ vToast: 'Kulaklık bağlı: ses kulaklıktan gelmeye devam ediyor. Çıkarınca ' + (s ? 'hoparlöre' : 'ahizeye') + ' geçer.' });
}

// ---- Aramalar ----
// Arama bildirimine dokunuldu: arayan hâlâ hatdaysa aramaya katıl, kapattıysa haber ver
export async function joinCallFromPush(chatId: string) {
  stopRing();
  const r = await joinVoice('call:' + chatId);
  if (r.error) { Alert.alert('Aramaya katılamadın', r.error); return; }
  if (!Object.keys(peers).length) { leaveVoice(); Alert.alert('Arama bitmiş', 'İstersen sen geri arayabilirsin.'); return; }
  router.push('/ses');
}

// iPhone arama ekranında "Aç"a basıldı (uygulama kapalıyken de): aramaya katıl, arayan kapattıysa ekranı kapat
export async function joinCallFromCallKit(chatId: string, video = false) {
  if (st().myVoice === 'call:' + chatId) return;
  stopRing();
  const r = await joinVoice('call:' + chatId);
  if (r.error) { endCallKit(chatId, 'failed'); Alert.alert('Aramaya katılamadın', r.error); return; }
  if (!Object.keys(peers).length) { leaveVoice(); Alert.alert('Arama bitmiş', 'İstersen sen geri arayabilirsin.'); return; }
  if (video) await toggleCam();
  router.push('/ses');
}
// Arama ekranından kapatıldı
export function callKitEnded(chatId: string) {
  if (st().ringing?.chatId === chatId) stopRing();
  if (st().myVoice === 'call:' + chatId) leaveVoice();
}
// Arama ekranındaki sessize alma düğmesi
export function callKitMute(chatId: string, muted: boolean) {
  if (st().myVoice === 'call:' + chatId && st().muted !== muted && !isListener()) toggleMute();
}

export async function startCall(chatId: string, video = false) {
  const r = await joinVoice('call:' + chatId);
  if (r.error) return r;
  setVoice({ outgoing: chatId });
  if (video) await toggleCam();
  fire('ring', { chId: chatId, video }); loopStart('out');
  setTimeout(() => { // 35 sn cevap yoksa (kimse gelmediyse) aramayı bitir
    if (st().outgoing === chatId && st().myVoice === 'call:' + chatId && !Object.keys(peers).length) { fire('ringCancel', chatId); leaveVoice(); }
  }, 35000);
  return {};
}
let ringT: ReturnType<typeof setTimeout> | null = null;
function stopRing() { Vibration.cancel(); loopStop('ring'); if (ringT) clearTimeout(ringT); ringT = null; setVoice({ ringing: null }); }
export async function acceptCall(withVideo?: boolean) {
  const r = st().ringing; stopRing(); if (!r) return {};
  const j = await joinVoice(r.callId);
  if (!j.error) playSound('callOk');
  if (!j.error && (withVideo ?? r.video)) await toggleCam();
  return j;
}
export function declineCall() { const r = st().ringing; if (r) fire('callDecline', r.chatId); stopRing(); }

// ---- Sunucu olayları ----
let wired = false;
const devirCikan = new Set<string>(); // sesi yeni sayfasına devreden kişinin eski bağlantısı
export function wireVoice() {
  // Android bildirimindeki düğmeler
  setRotaHandler(k => { if (st().myVoice) { setVoice({ vToast: k ? '🎧 Ses kulaklığa geçti' : (st().speaker ? '🔊 Ses hoparlöre geçti' : 'Ses ahizeye geçti') }); setTimeout(cikisYenile, 800); } });
  setBgActionHandler(a => { if (!st().myVoice) return; if (a === 'leave') leaveVoice(); else { if (st().ptt) setVoice({ ptt: false }); toggleMute(); } });
  if (wired) return; wired = true;
  // Kesintisiz güncelleme (masaüstü): aynı kişi yeni sayfasından bağlanır, eski bağlantısı sessizce çıkar; giriş/çıkış sesi çalmasın
  onSocket('voiceDevir', ({ eski, sid, name }: { eski?: string; sid?: string; name?: string } = {}) => { if (eski) { devirCikan.add(eski); setTimeout(() => devirCikan.delete(eski), 30e3); } if (sid && name) peerNames[sid] = name; });
  onSocket('voiceJoined', ({ sid, name, devir }: { sid: string; name: string; devir?: boolean }) => { peerNames[sid] = name;
    if (devir) { syncPeers(); sendMedia(); return; }
    if (st().myVoice?.startsWith('call:')) { const first = loopOn('out'); loopStop('out'); playSound(first ? 'callOk' : 'join'); } else playSound('join');
    if (st().outgoing) setVoice({ outgoing: null }); syncPeers(); sendMedia(); });
  onSocket('media', ({ sid, name, cam, screen }: { sid: string; name: string; cam?: boolean; screen?: boolean }) => {
    if (!st().myVoice) return;
    const was = st().vMedia[sid]?.screen;
    peerNames[sid] = name;
    if (screen && !was) playSound('live'); else if (!screen && was) playSound('liveEnd');
    setVoice({ vMedia: { ...st().vMedia, [sid]: { name, cam: !!cam, screen: !!screen } }, ...(!screen && st().vWatch === sid ? { vWatch: null } : {}) });
    // Aramada karşı taraf ekran paylaşınca doğrudan izle (odalarda isteyen "İzle"ye dokunur)
    if (screen && !was && st().myVoice?.startsWith('call:') && videoKind !== 'screen' && st().vWatch !== sid) watchStream(sid);
    bump();
  });
  onSocket('streamWatch', ({ from, on }: { from: string; name: string; on: boolean }) => {
    if (on && videoKind === 'screen') watchers.add(from); else watchers.delete(from);
    feedPeer(from); sendMedia();
  });
  onSocket('toast', (msg: string) => { // ör. "Bu odada kamera açma iznin yok": sunucu reddettiyse görüntüyü kapat
    if (!st().myVoice || typeof msg !== 'string') return;
    setVoice({ vToast: msg.replace(/<[^>]+>/g, '').slice(0, 200) });
    if (videoStream && /kamera|yayın|ekran/i.test(msg)) stopVideo(true);
  });
  onSocket('voiceRekey', ({ sid, name, old }: { sid: string; name: string; old: string }) => { // karşı taraf yeniden bağlandı: bağlantıyı yeni kimliğe taşı
    if (old && peers[old] && (!peerNames[old] || peerNames[old] === name)) { // başkasının bağlantısını kendine taşıyamasın: eski kimlik aynı kişiye ait olmalı
      if (peers[sid] && peers[sid] !== peers[old]) { try { peers[sid].close(); } catch {} } // aynı kişiye ikinci bağlantı açılmışsa kapat
      peers[sid] = peers[old]; peers[sid]._sid = sid; peers[sid]._polite = (socketId() || '') < sid; delete peers[old];
      if (remoteVideo[old]) { remoteVideo[sid] = remoteVideo[old]; delete remoteVideo[old]; }
      const m = { ...st().vMedia }; if (m[old]) { m[sid] = m[old]; delete m[old]; setVoice({ vMedia: m }); }
      if (watchers.delete(old)) watchers.add(sid);
    }
    peerNames[sid] = name;
  });
  onSocket('signal', ({ from, data }: { from: string; data: any }) => sinyalAl(from, data));
  onSocket('voiceLeft', (sid: string) => { if (devirCikan.has(sid)) { devirCikan.delete(sid); closePeer(sid); return; } closePeer(sid); playSound(st().myVoice?.startsWith('call:') && !Object.keys(peers).length ? 'callEnd' : 'leave'); });
  onSocket('stage', ({ ch, speakers, hands }: { ch: string; speakers: string[]; hands: string[] }) => {
    if (st().myVoice !== ch) return;
    const me = st().me || '', was = !!st().vStage?.speakers.includes(me), now = speakers.includes(me);
    setVoice({ vStage: { speakers, hands }, ...(was !== now ? { vToast: now ? '🎤 Sahnedesin, artık konuşabilirsin' : 'Sahneden indin, dinleyicisin', ...(now ? { muted: false } : {}) } : {}) });
    applyMute();
  });
  // Ses paneli: biri ses çalınca odadaki herkes kendi cihazında çalar
  onSocket('sbPlay', (d: { by: string; url: string; vol?: number; name?: string; emoji?: string; entry?: boolean }) => {
    if (!st().myVoice || st().deaf) return;
    const u = abs(d.url); if (!u) return;
    try {
      const pl = createAudioPlayer(u); pl.volume = Math.max(0, Math.min(1, d.vol ?? 0.8)); pl.play();
      if (Platform.OS === 'ios') setTimeout(() => setSpeaker(st().speaker), 350);
      if (d.by) { sbTalk[d.by] = Date.now() + 2500; setVoice({ speaking: { ...st().speaking, [d.by]: true } }); }
      const sub = pl.addListener?.('playbackStatusUpdate', (x: any) => { if (d.by && x?.duration) sbTalk[d.by] = Date.now() + Math.max(0, (x.duration - (x.currentTime || 0)) * 1000); if (x?.didJustFinish) { sub?.remove(); } });
      setTimeout(() => { try { sub?.remove(); pl.remove(); } catch {} }, 8000);
    } catch {}
    if (!d.entry && d.by !== st().me) setVoice({ vToast: `${displayName(d.by)}: ${d.emoji || '🔊'} ${d.name || ''}` });
  });
  onSocket('voiceKicked', () => { leaveVoice(false); });
  // Odadakilerin çaldığı notalar (enstrüman paneli)
  onSocket('instr', (d: { i: string; n: number; v: number }) => { if (st().myVoice && !st().deaf && d?.i) playNote(d.i, d.n, d.v); });
  onSocket('vCount', (d: { n: number; label: string; by: string; at: number }) => { if (st().myVoice && d?.n) setVoice({ vCount: d }); });
  onSocket('voiceMoveTo', ({ ch }: { ch: string }) => { joinVoice(ch); });
  onSocket('srvDeaf', ({ on, by }: { on: boolean; by?: string }) => { if (on) { setVoice({ muted: true, deaf: true, srvDeaf: { by: by || st().srvDeaf?.by || null } }); applyMute(); } else if (st().srvDeaf) { setVoice({ srvDeaf: null, deaf: false, muted: !!st().srvMuted || st().ptt, vToast: 'Seste sağırlaştırman kaldırıldı' }); applyMute(); } });
  onSocket('srvMute', ({ on, by }: { on: boolean; by?: string }) => { if (on) { setVoice({ muted: true, srvMuted: { by: by || st().srvMuted?.by || null } }); applyMute(); } else setVoice({ srvMuted: null, vToast: 'Seste susturman kaldırıldı' }); });
  onSocket('ring', (r: NonNullable<ReturnType<typeof st>['ringing']>) => {
    if (st().myVoice === r.callId) return;
    if (callKitOn() && AppState.currentState !== 'active') return; // iPhone arka planda: telefonun kendi arama ekranı çalıyor
    setVoice({ ringing: r });
    Vibration.vibrate([0, 700, 500, 700, 500], true);
    if (getState().presence[getState().me || ''] !== 'dnd') loopStart('ring'); // rahatsız etmeyin: sadece titrer
    if (ringT) clearTimeout(ringT); ringT = setTimeout(stopRing, 32000);
  });
  onSocket('ringCancel', ({ chatId }: { chatId: string }) => { if (st().ringing?.chatId === chatId) stopRing(); if (st().myVoice !== 'call:' + chatId) endCallKit(chatId, 'remote'); });
  onSocket('callDecline', ({ chatId }: { chatId: string }) => { if (st().outgoing === chatId) loopStop('out'); if (st().outgoing === chatId && chatId.startsWith('dm:')) leaveVoice(); });
  // Bağlantı koptu ve geri geldiyse sunucu bizi odadan çıkarmıştır: aynı odaya yeniden gir
  afterAuth.push(() => {
    const ch = st().myVoice; if (!ch || joining) return;
    // Önce kesintisiz dönüşü dene: aynı ses bağlantıları yeni kimliğe taşınır, kimse "ayrıldı/girdi" görmez
    const old = vSid;
    if (old && localStream && old !== socketId()) {
      let done = false;
      const fb = setTimeout(() => { if (!done) { done = true; fullRejoin(ch); } }, 5000);
      ask<{ error?: string; peers?: { sid: string; name: string; old?: string | null; media?: { cam?: boolean; screen?: boolean } | null }[]; stage?: State['vStage'] }>('voiceRejoin', { ch, old }).then(r => {
        if (done) return; done = true; clearTimeout(fb);
        if (!r || r.error || st().myVoice !== ch) return fullRejoin(ch);
        vSid = socketId();
        const me = socketId() || '', keep = new Set<string>(), before = Object.keys(peers);
        for (const pc of Object.values(peers)) pc._polite = me < pc._sid;
        for (const p of r.peers || []) {
          peerNames[p.sid] = p.name; keep.add(p.sid);
          if (peers[p.sid]) continue;
          if (p.old && peers[p.old]) { peers[p.sid] = peers[p.old]; peers[p.sid]._sid = p.sid; peers[p.sid]._polite = me < p.sid; delete peers[p.old]; if (remoteVideo[p.old]) { remoteVideo[p.sid] = remoteVideo[p.old]; delete remoteVideo[p.old]; } }
          else makePeer(p.sid);
        }
        if (r.stage !== undefined) setVoice({ vStage: r.stage || null });
        applyMute();
        // 25 sn içinde yeni kimliğe geçmeyenler güncelleme sırasında ayrılmış demektir
        // eski kimlikle kalanlar 25 sn içinde yeni kimliğe geçmezse (voiceRekey) güncelleme sırasında ayrılmış demektir
        const stale = before.filter(x => !keep.has(x) && peers[x]);
        setTimeout(() => { if (st().myVoice === ch) for (const sid of stale) if (peers[sid]) closePeer(sid); }, 25e3);
        syncPeers(); bump();
      });
      return;
    }
    fullRejoin(ch);
  });
  // Android arka planda kamerayı kapatır: karşı tarafta donmuş görüntü kalmasın diye biz de kapatırız
  AppState.addEventListener('change', s => { if (s === 'background' && videoKind === 'cam') { stopVideo(); setVoice({ vToast: 'Uygulama arka plana geçince kameran kapandı.' }); } });
  // Öne gelince: ses oturumu kayda açık mı, hoparlör seçimi yerinde mi, mikrofon canlı mı, kopuk bağlantı var mı
  AppState.addEventListener('change', s => {
    if (s !== 'active' || !st().myVoice) return;
    setRecording(true).then(() => setSpeaker(st().speaker));
    if (localStream && !micCanli()) micYenile();
    for (const pc of Object.values(peers)) if (pc.connectionState !== 'connected') { pc._rs = 0; yolTazele(pc); }
  });
}

// ---- Ses paneli, sahne, yetkili işlemleri ----
export const SB_DEFAULTS: { id: string; name: string; emoji: string }[] = [['korna', 'Korna', '📯'], ['ba-dum-tss', 'Ba dum tss', '🥁'], ['alkis', 'Alkış', '👏'], ['tada', 'Tada', '🎉'], ['yanlis', 'Yanlış', '❌'], ['dramatik', 'Dramatik', '😱'],
  ['kriket', 'Sessizlik', '🦗'], ['ding', 'Ding', '🔔'], ['boing', 'Boing', '🤸'], ['vuuu', 'Vuuu', '💨'], ['seviye', 'Seviye atladı', '🆙'], ['pop', 'Pop', '🫧']].map(([f, name, emoji]) => ({ id: 'd:' + f, name, emoji }));
// Ekip geri sayımı: odadaki herkesin ekranında aynı anda sayar
export const VC_PRESETS: [string, string, number][] = [['Soygun başlıyor', 'SOYGUN BAŞLIYOR', 5], ['Baskın', 'BASKIN', 3], ['Maç başlıyor', 'MAÇ BAŞLIYOR', 10], ['Herkes hazır mı?', 'HAZIR OLUN', 5]];
export async function vCountStart(n: number, label: string) { const r = await ask<{ error?: string }>('vCount', { n, label }); return r?.error || null; }
export async function sbPlay(id: string, from?: string) { const r = await ask<{ error?: string }>('sbPlay', { id, from }); return r?.error || null; }
export async function stageHand(on: boolean) { const r = await ask<{ error?: string }>('stageHand', on); return r?.error || null; }
export async function stageSpeaker(name: string, on: boolean) { const r = await ask<{ error?: string }>('stageSpeaker', { name, on }); return r?.error || null; }
export async function voiceMod(serverId: string, name: string, action: 'mute' | 'unmute' | 'deafen' | 'undeafen' | 'disconnect' | 'move', to?: string) { const r = await ask<{ error?: string }>('voiceMod', { serverId, name, action, to }); return r?.error || null; }

// ---- Bağlantı istatistikleri (ping penceresi) ----
export type PeerStat = { name: string; ms: number | null; loss: number; jit: number; relay: boolean };
const lostPrev: Record<string, { l: number; r: number }> = {};
export async function voiceStats(): Promise<{ per: PeerStat[]; server: number | null }> {
  const per: PeerStat[] = [];
  for (const [sid, pc] of Object.entries(peers)) {
    try {
      const rep = await pc.getStats(); let rtt: number | null = null, pair: any = null, relay = false, jit = 0, lost = 0, recv = 0;
      const all: any[] = []; rep.forEach((r: any) => all.push(r));
      for (const r of all) {
        if (r.type === 'candidate-pair' && (r.nominated || r.selected) && r.state === 'succeeded') pair = r;
        if (r.type === 'remote-inbound-rtp' && r.kind === 'audio' && r.roundTripTime != null && rtt == null) rtt = r.roundTripTime * 1000;
        if (r.type === 'inbound-rtp' && r.kind === 'audio') { jit = Math.max(jit, (r.jitter || 0) * 1000); lost += r.packetsLost || 0; recv += r.packetsReceived || 0; }
      }
      if (pair?.currentRoundTripTime != null) rtt = pair.currentRoundTripTime * 1000;
      if (pair) { const lc = all.find(x => x.id === pair.localCandidateId), rc = all.find(x => x.id === pair.remoteCandidateId); relay = lc?.candidateType === 'relay' || rc?.candidateType === 'relay'; }
      const pv = lostPrev[sid] || { l: 0, r: 0 }; lostPrev[sid] = { l: lost, r: recv };
      const dl = lost - pv.l, dr = recv - pv.r, loss = dl + dr > 0 ? (dl / (dl + dr)) * 100 : 0;
      per.push({ name: peerNames[sid] || '?', ms: rtt == null ? null : Math.round(rtt), loss: Math.max(0, loss), jit: Math.round(jit), relay });
    } catch {}
  }
  const t0 = Date.now(); const r = await ask<{ error?: string }>('vping');
  return { per, server: r && !(r as any).error ? Date.now() - t0 : null };
}
