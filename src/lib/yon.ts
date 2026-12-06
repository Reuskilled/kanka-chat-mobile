// Ekran yönü: uygulama dik çalışır; büyük görüntüde (yayın, kamera) telefon yan çevrilebilir.
// Android'de otomatik döndürme kapalıysa "Yan çevir" düğmesi ekranı yatay kilitler.
import { Platform } from 'react-native';
import * as SO from 'expo-screen-orientation';

const ok = Platform.OS !== 'web';
export const dikKilitle = () => (ok ? SO.lockAsync(SO.OrientationLock.PORTRAIT_UP).catch(() => {}) : Promise.resolve());
export const yatayKilitle = () => (ok ? SO.lockAsync(SO.OrientationLock.LANDSCAPE).catch(() => {}) : Promise.resolve());
// Telefon nasıl tutuluyorsa öyle (otomatik döndürme açıksa)
export const serbestBirak = () => (ok ? SO.unlockAsync().catch(() => {}) : Promise.resolve());
