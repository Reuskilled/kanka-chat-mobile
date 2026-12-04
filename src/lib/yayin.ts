// iPhone ekran paylaşımı yardımcıları (eklenti: plugins/yayin, yerel köprü: modules/kanka-call)
import { Platform } from 'react-native';
import { KankaCall } from '../../modules/kanka-call';

let show: (() => void) | null = null;
export const setYayinPicker = (fn: (() => void) | null) => { show = fn; };
export const iosYayin = () => Platform.OS === 'ios';
export function yayinVar() { try { return !!KankaCall?.yayinVar?.(); } catch { return false; } }
export function yayinDurdur() { try { KankaCall?.yayinDurdur?.(); } catch {} }

// Sistemin yayın penceresini aç ve kişinin "Yayını Başlat"a basmasını bekle (vazgeçerse false)
export function yayinBaslat(timeoutMs = 90000): Promise<boolean> {
  return new Promise(resolve => {
    if (!KankaCall || !show) return resolve(false);
    let done = false;
    const sub = KankaCall.addListener('yayin', e => { if (e?.durum === 'basladi') finish(true); });
    const t = setTimeout(() => finish(false), timeoutMs);
    function finish(ok: boolean) { if (done) return; done = true; clearTimeout(t); sub.remove(); resolve(ok); }
    show();
  });
}

// Eklenti yayını bitirdi (kişi kırmızı çubuktan durdurdu)
export function onYayinBitti(fn: () => void) {
  if (!KankaCall) return () => {};
  const sub = KankaCall.addListener('yayin', e => { if (e?.durum === 'bitti') fn(); });
  return () => sub.remove();
}
