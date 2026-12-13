// Kanka yönetim paneli (site ekibi): rütbeler, yetkiler ve ortak yardımcılar. Web'deki adminPanel ile aynı mantık.
import { Alert } from 'react-native';
import { ask, getState, showToast } from './kanka';

// Rütbeler (yukarıdan aşağı): Kurucu, Yönetici, İş Birliği Sorumlusu (partner, sunucu rozeti, bot, bot geliştirici), Moderatör, Rehber ('destek' anahtarı)
export const STAFF_TR: Record<string, string> = { owner: 'Kurucu', admin: 'Yönetici', isbirligi: 'İş Birliği Sorumlusu', mod: 'Moderatör', destek: 'Rehber' };
export const STAFF_CLR: Record<string, string> = { owner: '#ff9a4d', admin: '#ffc04d', isbirligi: '#b07cff', mod: '#5aa9ff', destek: '#3ddc97' };
const CAN: Record<string, string[]> = { isbirligi: ['owner', 'admin', 'isbirligi'], reports: ['owner', 'admin', 'mod', 'destek'], warn: ['owner', 'admin', 'mod', 'destek'], suspend: ['owner', 'admin', 'mod'], ban: ['owner', 'admin'], del: ['owner', 'admin'], reset: ['owner', 'admin'] };
export const sCan = (a: string) => (CAN[a] || []).includes(getState().staff || '');
export const isAdminRank = () => ['owner', 'admin'].includes(getState().staff || '');

// Bölümler: web'deki 4 grup, her rütbe sadece işlem yapabildiklerini görür
export type Bolum = { k: string; t: string; ic: string; sub: string };
export function bolumler(staff: string | null): [string, Bolum[]][] {
  const A = ['owner', 'admin'].includes(staff || ''), I = ['owner', 'admin', 'isbirligi'].includes(staff || ''), M = ['owner', 'admin', 'mod', 'destek'].includes(staff || '');
  const g: [string, Bolum[]][] = [
    ['Operasyon', [
      { k: 'genel', t: 'Genel Bakış', ic: 'home', sub: 'Çevrimiçi, ses, yeni katılanlar' },
      ...(M ? [{ k: 'sikayet', t: 'Şikayetler', ic: 'alert', sub: 'Kanka genelinde bildirilenler' }] : []),
      { k: 'kullanici', t: 'Kullanıcılar', ic: 'users', sub: 'Bul, uyar, askıya al, kapat' },
      { k: 'kayit', t: 'Kayıtlar', ic: 'clock', sub: 'Ekibin yaptığı işlemler' },
    ]],
    ['Büyüme ve ekonomi', [
      ...(A ? [{ k: 'mint', t: 'Spark ve Energy', ic: 'zap', sub: 'Kişiye Spark, sunucuya Energy' }] : []),
      ...(I ? [{ k: 'partner', t: 'Partnerler', ic: 'star', sub: 'Kampanyalar ve analiz' }] : []),
      ...(A ? [{ k: 'analiz', t: 'Analiz', ic: 'sparkle', sub: 'Kayıt, kalma oranı, kaynaklar' }, { k: 'beta', t: 'Beta ve davetler', ic: 'tag', sub: 'Kayıt sınırı, kodlar, bekleme listesi' }] : []),
    ]],
    ['Topluluk ve botlar', [
      ...(I ? [{ k: 'rozet', t: 'Sunucu rozetleri', ic: 'check', sub: 'Doğrulanmış, Yıldız ve Partner başvuruları' }, { k: 'bot', t: 'Botlar', ic: 'shield', sub: 'Doğrula, içerik izni, durdur' }, { k: 'gelistirici', t: 'Bot geliştiriciler', ic: 'game', sub: 'Başvurular ve rozet' }] : []),
      ...(A ? [{ k: 'ekip', t: 'Kanka ekibi', ic: 'shield', sub: 'Rütbeler, ekibe alma' }] : []),
    ]],
    ['Sistem ve altyapı', A ? [
      { k: 'guvenlik', t: 'Güvenlik', ic: 'lock', sub: 'Engellenen saldırı denemeleri' },
      { k: 'yedek', t: 'Yedekler', ic: 'down', sub: 'Günlük yedek ve e-posta kopyası' },
      { k: 'eposta', t: 'E-posta', ic: 'mail', sub: 'Gönderim durumu, toplu duyuru' },
      { k: 'mobil', t: 'Mobil ve servisler', ic: 'bell', sub: 'Bildirim, ses sunucusu, YouTube, inceleme hesapları' },
      { k: 'gif', t: 'GIF', ic: 'gif', sub: 'KLIPY / GIPHY anahtarı' },
    ] : []],
  ];
  return g.filter(([, l]) => l.length);
}
export const bolumBul = (k: string) => bolumler(getState().staff).flatMap(([, l]) => l).find(b => b.k === k);

// İstek + hata gösterimi: başarılıysa kısa bilgi, hata varsa uyarı
export async function yap<R extends { error?: string } = any>(ev: string, data: unknown, ok?: string): Promise<R | null> {
  const r = await ask<R>(ev, data);
  if (r?.error) { Alert.alert('Olmadı', r.error); return null; }
  if (ok) showToast(ok);
  return r;
}
// Geri alınamaz işlemlerden önce sor
export const onayla = (baslik: string, metin: string, evet: string, f: () => void, yikici = true) =>
  Alert.alert(baslik, metin, [{ text: 'Vazgeç', style: 'cancel' }, { text: evet, style: yikici ? 'destructive' : 'default', onPress: f }]);

export const sayi = (n?: number | null) => (n ?? 0).toLocaleString('tr-TR');
export const tarih = (t?: number | string | null, saat = false) => t ? new Date(t).toLocaleString('tr-TR', saat ? { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' } : { day: 'numeric', month: 'long', year: 'numeric' }) : '—';
export function sure(t?: number | null) { // "3 ay önce katıldı" gibi
  if (!t) return '';
  const d = Math.floor((Date.now() - t) / 864e5);
  return d < 1 ? 'bugün katıldı' : d < 30 ? `${d} gün önce katıldı` : d < 365 ? `${Math.floor(d / 30)} ay önce katıldı` : `${Math.floor(d / 365)} yıl önce katıldı`;
}
