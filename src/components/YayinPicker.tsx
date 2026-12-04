// iPhone ekran paylaşımı: sistemin "Yayını Başlat" penceresini açan görünmez düğme (RPSystemBroadcastPickerView).
// Kök düzende bir kez durur; voice.ts showYayinPicker() ile açar.
import { useEffect, useRef } from 'react';
import { findNodeHandle, NativeModules, Platform, View } from 'react-native';
import { ScreenCapturePickerView } from 'react-native-webrtc';
import { setYayinPicker } from '@/lib/yayin';

export function YayinPicker() {
  const ref = useRef<any>(null);
  useEffect(() => {
    setYayinPicker(() => {
      const tag = findNodeHandle(ref.current);
      if (tag != null) NativeModules.ScreenCapturePickerViewManager?.show(tag);
    });
    return () => setYayinPicker(null);
  }, []);
  if (Platform.OS !== 'ios') return null;
  const Picker = ScreenCapturePickerView as any;
  return <View pointerEvents="none" style={{ position: 'absolute', width: 1, height: 1, opacity: 0, left: -10, top: -10 }}><Picker ref={ref} style={{ width: 1, height: 1 }} /></View>;
}
