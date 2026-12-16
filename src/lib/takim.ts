// Takım Bul: oyun ilanları, hazır kontrolü, takım alarmı, takım arkadaşı oyu, ekipler, sunucu içi ilanlar.
// Sunucu tarafı kanka-chat server.js (takim* / tkAlarm* / ekipAyar olayları). Ses = takım grubunun araması (call:g:<id>).
import { useSyncExternalStore } from 'react';
import { router } from 'expo-router';
import { ask, getState, onSocket, showToast } from './kanka';

export type TakimMod = 'rekabetci' | 'normal' | 'eglence' | 'turnuva';
export type Takim = {
  id: string; by: string; oyun: string; mod: TakimMod; rank: string; kisi: number; mik: boolean; not: string; at: number; bitis: number;
  uyeler: string[]; acik: boolean; ben: boolean; grup: string | null; ses: number;
  son?: ('w' | 'l' | 'd')[] | null; oy?: Record<string, number>; srv?: string | null; srvAd?: string;
  ekip?: { emoji: string; ad: string } | null; skor?: { w: number; l: number; d: number } | null;
  hazir?: { bitis: number; ok: string[] } | null; oyAc?: boolean; oyVerdim?: string[];
};
export type Alarm = { oyun: string; mod: TakimMod | ''; rank: string[] };

export const TK_MOD: Record<TakimMod, string> = { rekabetci: 'Rekabetçi', normal: 'Normal', eglence: 'Eğlence', turnuva: 'Turnuva' };
export const TK_RANK: Record<string, string[]> = {
  'Valorant': ['Demir', 'Bronz', 'Gümüş', 'Altın', 'Platin', 'Elmas', 'Yücelik', 'Ölümsüz', 'Radyant'],
  'League of Legends': ['Demir', 'Bronz', 'Gümüş', 'Altın', 'Platin', 'Zümrüt', 'Elmas', 'Master', 'Grandmaster', 'Challenger'],
  'Counter-Strike 2': ['0-5K', '5-10K', '10-15K', '15-20K', '20-25K', '25K+'],
  'Rainbow Six Siege': ['Bakır', 'Bronz', 'Gümüş', 'Altın', 'Platin', 'Zümrüt', 'Elmas', 'Şampiyon'],
  'Overwatch 2': ['Bronz', 'Gümüş', 'Altın', 'Platin', 'Elmas', 'Master', 'Grandmaster', 'Şampiyon'],
  'Apex Legends': ['Çaylak', 'Bronz', 'Gümüş', 'Altın', 'Platin', 'Elmas', 'Master', 'Predator'],
  'Rocket League': ['Bronz', 'Gümüş', 'Altın', 'Platin', 'Elmas', 'Şampiyon', 'Grand Champion', 'SSL'],
};
export const TK_KISI: Record<string, number> = { 'Valorant': 5, 'League of Legends': 5, 'Counter-Strike 2': 5, 'Rainbow Six Siege': 5, 'Overwatch 2': 5, 'Dota 2': 5, 'Apex Legends': 3, 'Rocket League': 3, 'Fortnite': 4, 'PUBG': 4, 'Marvel Rivals': 6, 'R.E.P.O.': 6, 'Lethal Company': 4, 'PEAK': 4, 'Phasmophobia': 4, 'Rob Run': 4, 'Minecraft': 4 };
export const TK_OYUNLAR = ['Valorant', 'League of Legends', 'Counter-Strike 2', 'Rob Run', 'Fortnite', 'Minecraft', 'Apex Legends', 'Rocket League', 'Rainbow Six Siege', 'Overwatch 2', 'PUBG', 'Marvel Rivals', 'R.E.P.O.', 'Lethal Company', 'PEAK', 'Phasmophobia', 'Dota 2'];
export const OYUN_RENK: Record<string, string> = { 'Valorant': '#ff4655', 'League of Legends': '#c89b3c', 'Counter-Strike 2': '#de9b35', 'Rob Run': '#f5c542', 'Fortnite': '#9d4dbb', 'Minecraft': '#62b47a', 'Apex Legends': '#da292a', 'Rocket League': '#0a8cff', 'Rainbow Six Siege': '#4a6fa5', 'Overwatch 2': '#f99e1a', 'PUBG': '#f2a900', 'Marvel Rivals': '#e23636', 'Dota 2': '#a72714' };
export const oyunRenk = (o: string) => OYUN_RENK[o] || '#6a4bff';
export const EK_EMOJI = ['🎯', '🐺', '🦅', '🐉', '🔥', '⚡', '💀', '👑', '🦁', '🐍', '🚀', '🌙', '🛡️', '⚔️', '🎮', '🍀', '🦈', '🐻', '🦊', '👾'];
export const tkKalan = (t: Takim) => { const d = Math.max(0, t.bitis - Date.now()); return d < 60e3 ? 'son dakika' : Math.ceil(d / 60e3) + ' dk'; };
export const tkLink = (id: string) => `https://kankahq.com/takim/${id}`;

type St = { list: Takim[]; ozet: { toplam: number; oyunlar: Record<string, number> }; alarm: Alarm[]; hazir: Takim | null; uyari: Takim | null; yuklendi: boolean };
let st: St = { list: [], ozet: { toplam: 0, oyunlar: {} }, alarm: [], hazir: null, uyari: null, yuklendi: false };
const subs = new Set<() => void>();
const set = (p: Partial<St>) => { st = { ...st, ...p }; subs.forEach(f => f()); };
export const useTakim = <T,>(pick: (s: St) => T): T => useSyncExternalStore(f => { subs.add(f); return () => { subs.delete(f); }; }, () => pick(st));
export const takimState = () => st;
const bastim = new Set<string>(); // "Hazırım" dediklerim: herkes hazır olunca aramaya kendiliğinden girilir

// genel yayında kişiye özel alanlar yok: eskisi korunur
function yaz(t: Takim): Takim {
  const me = getState().me || '', o = st.list.find(x => x.id === t.id), kisi = t.ben !== undefined && Array.isArray(t.oyVerdim);
  let y: Takim = kisi || !o ? { ...o, ...t } as Takim : { ...o, ...t, ben: o.ben && t.uyeler.includes(me), grup: o.grup, oyAc: o.oyAc, oyVerdim: o.oyVerdim };
  if (!t.uyeler.includes(me)) y = { ...y, ben: false, grup: null, oyAc: false };
  const i = st.list.findIndex(x => x.id === t.id), list = [...st.list]; if (i >= 0) list[i] = y; else list.unshift(y);
  set({ list, hazir: st.hazir?.id === t.id ? (y.hazir && y.ben ? y : null) : st.hazir }); return y;
}
export async function takimYukle(izle = false) {
  const r = await ask<{ list?: Takim[]; ozet?: St['ozet']; alarm?: Alarm[] }>('takimListe', { izle }).catch(() => null);
  if (!r?.list) return; const h = r.list.find(t => t.ben && t.hazir) || null;
  set({ list: r.list, ozet: r.ozet || st.ozet, alarm: r.alarm || st.alarm, yuklendi: true, ...(h ? { hazir: h } : {}) });
}
export const takimBirak = () => { ask('takimListe', { izle: false }).catch(() => {}); };

let kurulu = false;
export function wireTakim() {
  if (kurulu) return; kurulu = true;
  onSocket('takimDegisti', (t: Takim) => { if (t?.id) yaz(t); });
  onSocket('takimSay', (o: St['ozet']) => { if (o) set({ ozet: o }); });
  onSocket('takimHazir', (t: Takim) => { if (!t?.id) return; const y = yaz(t); if (y.hazir && y.ben) set({ hazir: y }); });
  onSocket('takimBasla', async ({ id, grup, kimler }: { id: string; grup: string; kimler: string[] }) => {
    set({ hazir: null }); const me = getState().me; if (!me || !kimler?.includes(me) || !grup) return;
    const b = bastim.has(id); bastim.delete(id); showToast('✅ Herkes hazır! Takım araması başlıyor.');
    const s = getState(); if (s.myVoice === 'call:' + grup) return;
    if (b || !s.myVoice) { router.push({ pathname: '/kanal/[id]', params: { id: grup } }); const { joinVoice } = await import('./voice'); setTimeout(() => { joinVoice('call:' + grup).catch(() => {}); }, 500); }
  });
  onSocket('takimHazirBitti', ({ id, cikan = [], sahip }: { id: string; cikan?: string[]; sahip?: boolean }) => {
    if (st.hazir?.id === id) set({ hazir: null }); const me = getState().me || '';
    if (cikan.includes(me)) showToast('⏱️ Hazır olmadığın için takımdan çıktın.'); else if (sahip) showToast('İlan sahibi hazır değildi, hazır kontrolü bitti.');
    else if (cikan.length) showToast(`${cikan.join(', ')} hazır olmadığı için çıktı; ilan yeniden açıldı.`);
  });
  onSocket('tkAlarm', (t: Takim) => { if (t?.id) { yaz(t); set({ uyari: t }); } });
  onSocket('tkOyAldin', ({ from, oyun }: { from: string; oyun: string }) => showToast(`👍 ${from} seni iyi takım arkadaşı olarak işaretledi (${oyun})`));
}
export const uyariKapat = () => set({ uyari: null });
export const hazirKapat = () => set({ hazir: null });

type R = { ok?: boolean; error?: string };
export async function takimKatil(id: string) {
  type K = R & { grup?: string; dolu?: boolean };
  const r = await ask<K>('takimKatil', id).catch((): K => ({ error: 'Bağlantı yok' }));
  if (r.error) { showToast(r.error); return null; }
  showToast(r.dolu ? '🎯 Takım tamam! Herkes hazır olunca arama başlar.' : '🎯 Takıma katıldın!'); return r.grup || null;
}
export async function takimAc(o: { oyun: string; mod: TakimMod; rank: string; kisi: number; mik: boolean; not: string; srv?: string; ekip?: string }) {
  const r = await ask<R & { takim?: Takim; alarm?: number }>('takimAc', o).catch(() => ({ error: 'Bağlantı yok' }) as R & { takim?: Takim; alarm?: number });
  if (r.takim) yaz(r.takim); return r;
}
export const takimKapat = (id: string) => ask<R>('takimKapat', id).then(r => { if (r?.error) showToast(r.error); else showToast('İlan kapandı. Takım sohbetin duruyor.'); });
export const takimUzat = (id: string) => ask<R>('takimUzat', id).then(r => showToast(r?.error || '⏱️ İlan 30 dakika uzatıldı'));
export const takimAyril = (id: string) => ask<R>('takimAyril', id).then(r => { if (r?.error) showToast(r.error); else { if (st.hazir?.id === id) set({ hazir: null }); showToast('Takımdan çıktın.'); takimYukle(); } });
export const takimHazirim = (id: string) => { bastim.add(id); return ask<R>('takimHazirim', id).then(r => { if (r?.error) showToast(r.error); }); };
export const takimHazirBaslat = (id: string) => ask<R>('takimHazirBaslat', id).then(r => { if (r?.error) showToast(r.error); else bastim.add(id); });
export const takimOy = (id: string, kime: string[]) => ask<R & { yeni?: number }>('takimOy', { id, kime });
export async function alarmKaydet(list: Alarm[]) {
  const r = await ask<R & { list?: Alarm[] }>('tkAlarmSet', list).catch(() => ({ error: 'Bağlantı yok' }) as R & { list?: Alarm[] });
  if (r.list) set({ alarm: r.list }); return r;
}
export const ekipAyar = (id: string, emoji: string, ad: string) => ask<R>('ekipAyar', { id, emoji, ad });
export const srvTakim = (serverId: string, on: boolean) => ask<R & { on?: boolean }>('srvTakim', { serverId, on });
