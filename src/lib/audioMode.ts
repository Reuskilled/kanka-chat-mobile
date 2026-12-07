// iOS'ta tek bir ses oturumu var. expo-audio bir ses çalarken oturumu kendi ayarına çeker;
// kayıt izni kapalıysa kategori "sadece çalma" olur ve WebRTC mikrofonu susar (sesli odada sesin gitmez).
// Bu yüzden sesli odadayken ya da kayıt yaparken mod hep "kayıt açık" kalır; herkes modu buradan ayarlar.
import { Platform } from 'react-native';
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';

let rec = false;
export function setRecording(on: boolean) {
  rec = on;
  // Sesli odadayken ekran kilitlenince / uygulama arka plana geçince ses oturumu ve mikrofon açık kalsın
  return setAudioModeAsync({ allowsRecording: on, playsInSilentMode: true, shouldPlayInBackground: on, allowsBackgroundRecording: on }).catch(() => {});
}
// Ses çalmadan önce: kayıt durumunu bozmadan sessiz modda da çalsın
export const ensureAudioMode = () => setAudioModeAsync({ allowsRecording: rec, playsInSilentMode: true, shouldPlayInBackground: rec, allowsBackgroundRecording: rec }).catch(() => {});

// iPhone: expo-audio her kısa ses (girdi/çıktı, mikrofon, ses paneli, sesli mesaj) bitince ses oturumunu kapatıyor
// (AVAudioSession.setActive(false)). Bu, WebRTC'nin çalışan mikrofonunu ve hoparlörünü de durduruyor: seste "ses gitti".
// expo-audio, "oturumu açık tut" diyen bir oynatıcı yaşadığı sürece oturumu kapatmaz. Seste olduğumuz sürece
// sessiz bir tutucu oynatıcı açık kalır; sesten çıkınca kaldırılır.
let tutucu: AudioPlayer | null = null;
export function oturumuTut(on: boolean) {
  if (Platform.OS !== 'ios') return;
  if (on) {
    if (tutucu) return;
    try { tutucu = createAudioPlayer(require('../../assets/sesler/sessiz.wav'), { keepAudioSessionActive: true }); tutucu.volume = 0; tutucu.play(); } catch { tutucu = null; }
  } else if (tutucu) { const p = tutucu; tutucu = null; try { p.remove(); } catch {} }
}
