// iOS'ta tek bir ses oturumu var. expo-audio bir ses çalarken oturumu kendi ayarına çeker;
// kayıt izni kapalıysa kategori "sadece çalma" olur ve WebRTC mikrofonu susar (sesli odada sesin gitmez).
// Bu yüzden sesli odadayken ya da kayıt yaparken mod hep "kayıt açık" kalır; herkes modu buradan ayarlar.
import { setAudioModeAsync } from 'expo-audio';

let rec = false;
export function setRecording(on: boolean) {
  rec = on;
  // Sesli odadayken ekran kilitlenince / uygulama arka plana geçince ses oturumu ve mikrofon açık kalsın
  return setAudioModeAsync({ allowsRecording: on, playsInSilentMode: true, shouldPlayInBackground: on, allowsBackgroundRecording: on }).catch(() => {});
}
// Ses çalmadan önce: kayıt durumunu bozmadan sessiz modda da çalsın
export const ensureAudioMode = () => setAudioModeAsync({ allowsRecording: rec, playsInSilentMode: true, shouldPlayInBackground: rec, allowsBackgroundRecording: rec }).catch(() => {});
