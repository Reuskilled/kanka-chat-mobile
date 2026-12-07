// Mesajdaki fotoğraf / video / dosyayı telefona kaydetme (uzun basınca açılan menüden)
// Fotoğraf ve video galeriye gider; diğer dosyalar paylaş menüsüyle (iPhone'da "Dosyalar'a Kaydet") verilir.
import { Platform } from 'react-native';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as MediaLibrary from 'expo-media-library/legacy';
import { encBytes, type EncFile } from './encfile';

export type Medya = { url?: string | null; enc?: EncFile; name?: string; mime?: string; tur: 'foto' | 'video' | 'dosya' };

const EXT: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/gif': 'gif', 'image/webp': 'webp', 'video/mp4': 'mp4', 'video/quicktime': 'mov', 'video/webm': 'webm' };
const temiz = (n: string) => n.replace(/[^\p{L}\p{N}._ -]/gu, '_').slice(-80) || 'dosya';
// Galeri uzantıya bakar: adı yoksa ya da uzantısızsa türüne göre ekle
function dosyaAdi(m: Medya): string {
  let n = m.name || (m.url ? decodeURIComponent(m.url.split('?')[0].split('/').pop() || '') : '') || 'kanka';
  if (!/\.[a-z0-9]{2,5}$/i.test(n)) n += '.' + (EXT[m.mime || ''] || (m.tur === 'video' ? 'mp4' : m.tur === 'foto' ? 'jpg' : 'bin'));
  return `${Date.now().toString(36)}-${temiz(n)}`;
}

// Medyayı önbellek klasörüne indirir (şifreliyse bu cihazda çözer), yerel adresini verir
export async function yereleIndir(m: Medya): Promise<string> {
  const hedef = new File(Paths.cache, dosyaAdi(m));
  if (m.enc) { hedef.create({ overwrite: true }); hedef.write(await encBytes(m.enc)); return hedef.uri; }
  const u = m.url || '';
  if (u.startsWith('file:')) return u;
  if (u.startsWith('data:')) {
    const b64 = u.slice(u.indexOf(',') + 1);
    hedef.create({ overwrite: true }); hedef.write(b64, { encoding: 'base64' }); return hedef.uri;
  }
  const f = await File.downloadFileAsync(u, hedef, { idempotent: true });
  return f.uri;
}

async function galeriIzni(): Promise<boolean> {
  // Android 13+ galeriye kaydetmek için izin istemez; iPhone'da "sadece ekleme" izni sorulur
  const p = await MediaLibrary.requestPermissionsAsync(true, Platform.OS === 'android' ? [] : undefined);
  return p.granted || p.accessPrivileges === 'limited';
}

// Fotoğraf ve videoları galeriye kaydeder; kaç tanesinin kaydedildiğini döner
export async function galeriyeKaydet(list: Medya[]): Promise<number> {
  // Android 12 ve öncesinde galeriye yazmak depolama izni ister (uygulamada kapalı): paylaş menüsünden "Galeriye kaydet" seçilir
  if (Platform.OS === 'android' && Number(Platform.Version) < 33) { for (const m of list) await paylas(m); return list.length; }
  if (!(await galeriIzni())) throw new Error('Galeriye kaydetmek için izin gerekiyor. Ayarlar › Kanka Chat › Fotoğraflar.');
  let n = 0;
  for (const m of list) { const uri = await yereleIndir(m); await MediaLibrary.saveToLibraryAsync(uri); n++; }
  return n;
}

// Diğer dosyalar ve "Paylaş": sistemin paylaş menüsü
export async function paylas(m: Medya): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) throw new Error('Bu telefonda paylaşma açık değil');
  const uri = await yereleIndir(m);
  await Sharing.shareAsync(uri, { mimeType: m.mime, dialogTitle: m.name || 'Kanka Chat', UTI: m.tur === 'foto' ? 'public.image' : m.tur === 'video' ? 'public.movie' : undefined });
}
