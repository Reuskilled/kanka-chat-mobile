import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

// Oturum anahtarı telefonda şifreli depoda (Android Keystore / iOS Keychain) durur.
// Web önizlemesinde (sadece geliştirme için) localStorage kullanılır.
const web = Platform.OS === 'web';

export async function getItem(key: string): Promise<string | null> {
  if (web) { try { return globalThis.localStorage?.getItem(key) ?? null; } catch { return null; } }
  try { return await SecureStore.getItemAsync(key); } catch { return null; }
}

export async function setItem(key: string, value: string | null): Promise<void> {
  if (web) { try { if (value == null) globalThis.localStorage?.removeItem(key); else globalThis.localStorage?.setItem(key, value); } catch {} return; }
  try { if (value == null) await SecureStore.deleteItemAsync(key); else await SecureStore.setItemAsync(key, value); } catch {}
}

// Cihaz kimliği: sunucunun "yeni cihazdan giriş" uyarısı ve cihaz listesi için. Rastgele, kişisel bilgi içermez.
export async function deviceId(): Promise<string> {
  let d = await getItem('kanka-cihaz');
  if (!d) {
    const hex = '0123456789abcdef';
    d = 'm-' + Array.from({ length: 30 }, () => hex[Math.floor(Math.random() * 16)]).join('');
    await setItem('kanka-cihaz', d);
  }
  return d;
}

// Telefonun donanım kimliği (Kanka Kalkan: partner kampanyasında aynı telefondan açılan yan hesapları ayırmak için).
// Android: ANDROID_ID (uygulama silinip kurulsa da aynı kalır). iPhone: üretici kimliği (IDFV). Sunucu sadece geri çevrilemez özetini tutar.
export async function donanimId(): Promise<string | null> {
  if (web) return null;
  try {
    const A = await import('expo-application');
    const v = Platform.OS === 'android' ? A.getAndroidId() : await A.getIosIdForVendorAsync();
    return v && /^[A-Za-z0-9-]{8,64}$/.test(v) ? v : null;
  } catch { return null; }
}
