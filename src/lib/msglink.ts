// kankahq.com/kanal/<sunucu ya da @me>/<oda>/<mesaj> bağlantıları uygulamanın içinde açılır (webdeki gibi)
import { Alert, Linking } from 'react-native';
import { router } from 'expo-router';
import { ask, getState } from './kanka';
import { redirectSystemPath } from '../app/+native-intent';

const RE = /^https?:\/\/(?:www\.)?kankahq\.com\/kanal\/([^/\s?#]{1,60})\/([^/\s?#]{1,120})\/([^/\s?#]{1,80})\/?$/i;
const dec = (x: string) => { try { return decodeURIComponent(x); } catch { return null; } };
export const parseMsgLink = (u: string) => { const m = RE.exec(u.trim()); if (!m) return null; const sv = dec(m[1]), ch = dec(m[2]), mid = dec(m[3]); return sv && ch && mid ? { sv, ch, mid } : null; };

// Sohbette çip etiketi: sadece bu cihazdaki bilgiden (gizli oda adı sızmasın)
export function msgLinkLabel(u: string) {
  const p = parseMsgLink(u); if (!p) return null;
  const st = getState();
  if (p.sv === '@me') return '💬 Mesaj bağlantısı';
  const s = st.servers.find(x => x.id === p.sv), c = s?.channels?.find((x: any) => x.id === p.ch);
  return c ? `# ${c.name} › mesaj` : s ? `💬 ${s.name} › mesaj` : '💬 Mesaj bağlantısı';
}

export async function openMsgLink(u: string): Promise<boolean> {
  const p = parseMsgLink(u); if (!p) return false;
  const NO = 'Bu mesaj bulunamadı ya da görme iznin yok';
  const st = getState();
  if (p.sv !== '@me') {
    const s = st.servers.find(x => x.id === p.sv);
    if (!s) { Alert.alert('Açılamadı', 'Bu mesaj üyesi olmadığın bir sunucuda. Görmek için önce sunucuya katılman gerekiyor.'); return true; }
  }
  const r = await ask<{ ok?: boolean; sunucu?: string | null; geri?: number; error?: string }>('msgLink', { ch: p.ch, msg: p.mid });
  if (!r?.ok || (p.sv !== '@me' && r.sunucu !== p.sv)) { Alert.alert('Açılamadı', r?.error || NO); return true; }
  if ((r.geri || 0) > 1500) { Alert.alert('Açılamadı', 'Bu mesaj çok eski, buradan açılamıyor.'); return true; }
  router.push({ pathname: '/kanal/[id]', params: { id: p.ch, m: p.mid } });
  return true;
}

// Sohbetteki herhangi bir link: kankahq.com linkleri (davet, kayıt kodu, kanal, bot ekleme, özel sunucu linki)
// uygulamanın içinde açılır; diğerleri tarayıcıda.
export async function openUrl(u: string) {
  if (await openMsgLink(u)) return;
  if (/^https?:\/\/(?:www\.)?kankahq\.com/i.test(u)) {
    const to = redirectSystemPath({ path: u, initial: false });
    if (to && to !== '/' && !/^https?:/i.test(to)) { router.push(to as any); return; }
  }
  Linking.openURL(u).catch(() => {});
}
