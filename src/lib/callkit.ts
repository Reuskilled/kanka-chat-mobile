// iPhone'un kendi arama ekranı (CallKit): uygulama kapalı ya da telefon kilitliyken gelen arama WhatsApp'taki gibi tam ekran çalar.
// Sunucu iPhone'a aramayı VoIP bildirimiyle gönderir (server.js nativePush, voip jetonu). Ekranı yerel modül açar
// (modules/kanka-call); burada sadece JS tarafı: jetonu kaydet, açılınca aramaya katıl, reddedince haber ver,
// arayan kapatırsa ya da başka cihazdan açılırsa ekranı kapat.
import { KankaCall, type CallEvent } from '../../modules/kanka-call';
import { afterAuth, ask, fire, getState } from './kanka';

export const callKitOn = () => !!KankaCall;

let voipToken: string | null = null;
let registered: string | null = null;
const authed = () => getState().phase === 'in';

async function registerVoip() {
  if (!voipToken || registered === voipToken || !authed()) return;
  const r = await ask<{ ok?: boolean; error?: string }>('pushNative', { token: voipToken, platform: 'ios', sandbox: __DEV__, voip: true });
  if (r?.ok) registered = voipToken;
}
export function stopVoip() {
  if (registered) fire('pushNativeOff', { token: registered });
  registered = null;
}

// reason: local = kullanıcı uygulamadan kapattı (sistemin arama ekranı da kapanır)
export function endCallKit(ch: string, reason: 'local' | 'remote' | 'elsewhere' | 'failed' = 'local') {
  KankaCall?.endCall(ch, reason).catch(() => {});
}
export function muteCallKit(ch: string, muted: boolean) {
  KankaCall?.setMuted(ch, muted).catch(() => {});
}

function whenIn(fn: () => void) {
  if (authed()) return fn();
  const t = setInterval(() => { if (authed()) { clearInterval(t); fn(); } }, 300);
  setTimeout(() => clearInterval(t), 30000);
}

// Çalarken arayan hâlâ hatta mı? Kapattıysa ya da arama başka cihazımızdan açıldıysa telefondaki ekran kapanır.
const watching = new Set<string>();
function watch(ch: string) {
  if (!KankaCall || watching.has(ch)) return;
  watching.add(ch);
  const t0 = Date.now();
  const tick = async () => {
    if (!watching.has(ch)) return;
    const ringing = (await KankaCall!.ringing().catch(() => [] as CallEvent[])).some(c => c.ch === ch);
    if (!ringing || Date.now() - t0 > 60000) { watching.delete(ch); return; }
    if (authed()) {
      const r = await ask<{ alive?: boolean; mine?: boolean; error?: string }>('callAlive', ch);
      if (r && !r.error && (r.mine || r.alive === false)) { watching.delete(ch); endCallKit(ch, r.mine ? 'elsewhere' : 'remote'); return; }
    }
    setTimeout(tick, 2500);
  };
  setTimeout(tick, 1500);
}

function handle(e: CallEvent) {
  const ch = e.ch || '';
  switch (e.type) {
    case 'token':
      voipToken = e.token || null; registerVoip(); break;
    case 'incoming':
      if (ch) watch(ch); break;
    case 'answer':
      watching.delete(ch);
      if (ch) whenIn(() => { import('./voice').then(v => v.joinCallFromCallKit(ch, !!e.video)); });
      break;
    case 'decline':
      watching.delete(ch);
      if (ch) whenIn(() => fire('callDecline', ch));
      break;
    case 'end':
      watching.delete(ch);
      if (ch) import('./voice').then(v => v.callKitEnded(ch));
      break;
    case 'mute':
      if (ch) import('./voice').then(v => v.callKitMute(ch, !!e.muted));
      break;
  }
}
async function drain() {
  if (!KankaCall) return;
  const evs = await KankaCall.takeEvents().catch(() => [] as CallEvent[]);
  for (const e of evs) handle(e);
}

let wired = false;
export function wireCallKit() {
  if (!KankaCall || wired) return;
  wired = true;
  KankaCall.addListener('changed', () => { drain(); });
  drain();
  KankaCall.getToken().then(t => { if (t) { voipToken = t; registerVoip(); } }).catch(() => {});
  KankaCall.ringing().then(l => l.forEach(c => c.ch && watch(c.ch))).catch(() => {});
  // Her girişte (hesap değişmiş ya da bağlantı yenilenmiş olabilir) jetonu yeniden kaydet
  afterAuth.push(() => { registered = null; registerVoip(); });
}
