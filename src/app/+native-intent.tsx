// Uygulama bir linkle açılınca: davet linkleri sunucu önizlemesine, site linkleri ilgili ekrana gider
// kankahq.com/KOD (kısa davet linki) · kankahq.com/kod/KOD (kayıt davet kodu) · kankahq.com/takim/ID (Takım Bul ilanı) · kankahq.com/davet/KOD · kankahq.com/app?davet=KOD · kankahq.com/s/isim · kanka://davet/KOD
const SITE = /^https?:\/\/(?:www\.)?kankahq\.com/i;

// Sitenin kendi sayfaları: davet linki sanılmasın, tarayıcıda açılsın ("Bu davet geçersiz" hatası veriyordu)
export const SITE_SAYFA = /^\/?(?:android-test|gizlilik|kosullar|kvkk|sesli-sohbet|destek|hesap-sil(?:me)?|yayinci|partner(?:lik)?|beta|guvenli|gelistirici|app|login|register|indir|giris|yardim|blog)(?:[/?#].*)?$/i;

export function redirectSystemPath({ path }: { path: string; initial: boolean }): string {
  try {
    const p = path.replace(SITE, '').replace(/^kanka:\/\//i, '/');
    if (/^\/?expo-sharing/i.test(p)) return '/expo-sharing';
    const inv = /^\/?(?:davet\/|app\?(?:.*&)?davet=)([A-Za-z0-9_-]{3,40})/i.exec(p);
    if (inv) return `/sunucu-ekle?kod=${encodeURIComponent(inv[1])}`;
    const ml = /^\/?kanal\/([^/?#]{1,60})\/([^/?#]{1,120})\/([^/?#]{1,80})\/?$/i.exec(p);
    if (ml) { try { return `/kanal/${encodeURIComponent(decodeURIComponent(ml[2]))}?m=${encodeURIComponent(decodeURIComponent(ml[3]))}`; } catch { return '/'; } }
    const kn = /^\/?kanal\/([^/?#]{1,60})\/([^/?#]{1,120})\/?$/i.exec(p);
    if (kn) { try { return `/kanal/${encodeURIComponent(decodeURIComponent(kn[2]))}`; } catch { return '/'; } }
    const tk = /^\/?(?:takim\/|app\?(?:.*&)?takim=)([a-z0-9]{6,24})/i.exec(p);
    if (tk) return `/takim?odak=${encodeURIComponent(tk[1])}`;
    const be = /^\/?(?:bot-ekle\/([A-Za-z0-9_-]{3,40})|app\?(?:.*&)?botekle=([A-Za-z0-9_-]{3,40}))(?:[?&].*?izin=([A-Za-z,]{0,400}))?/i.exec(p);
    if (be) return `/bot-ekle?id=${encodeURIComponent(be[1] || be[2])}${be[3] ? '&izin=' + encodeURIComponent(be[3]) : ''}`;
    const rst = /^\/?login\?(?:.*&)?sifirla=([A-Za-z0-9_-]{10,100})/i.exec(p);
    if (rst) return `/sifre?t=${encodeURIComponent(rst[1])}`;
    const kod = /^\/?kod\/([A-Za-z0-9_-]{3,40})/i.exec(p);
    if (kod) return `/kayit?kod=${encodeURIComponent(kod[1])}`;
    const vanity = /^\/?s\/([a-z0-9-]{2,40})\/?$/i.exec(p);
    if (vanity) return `/sunucu-ekle?kod=${encodeURIComponent('kankahq.com/' + vanity[1].toLowerCase())}`;
    if (SITE.test(path)) {
      // kankahq.com/isim özel davet linki olabilir
      if (SITE_SAYFA.test(p)) return '/';
      const v = /^\/([a-z0-9-]{2,40})\/?$/i.exec(p);
      if (v && !['app', 'davet', 'indir', 'giris', 'kayit', 'yardim', 'blog', 'bot-ekle', 'gelistirici'].includes(v[1].toLowerCase())) return `/sunucu-ekle?kod=${encodeURIComponent('kankahq.com/' + (/^(?=[a-z]*[0-9A-Z])[A-Za-z0-9]{6,16}$/.test(v[1]) ? v[1] : v[1].toLowerCase()))}`;
      return '/';
    }
    return path;
  } catch {
    return '/';
  }
}
