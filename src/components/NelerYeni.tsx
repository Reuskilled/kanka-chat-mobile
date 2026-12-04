import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Sheet } from './AdminUI';
import { T, Button } from './ui';
import { C, F } from '@/lib/theme';
import { gordum, yeniGelenler, YENILIKLER, type Yenilik } from '@/lib/yenilikler';

export function YenilikList({ list }: { list: Yenilik[] }) {
  return (
    <>
      {list.map(y => (
        <View key={y.id} style={{ backgroundColor: C.card, borderRadius: 16, padding: 14, gap: 8 }}>
          <T style={{ fontSize: 12, color: C.faint, fontFamily: F.heavy }}>{y.tarih}</T>
          <T style={{ fontSize: 16, fontFamily: F.black }}>{y.baslik}</T>
          {y.maddeler.map((m, i) => (
            <View key={i} style={{ flexDirection: 'row', gap: 8 }}>
              <T style={{ color: C.accent, fontFamily: F.black }}>•</T>
              <T style={{ flex: 1, fontSize: 14.5, color: C.ink2, lineHeight: 20 }}>{m}</T>
            </View>
          ))}
        </View>
      ))}
    </>
  );
}

// Güncellemeden sonra kendiliğinden bir kez açılır
export function NelerYeniAuto() {
  const [list, setList] = useState<Yenilik[]>([]);
  useEffect(() => { const t = setTimeout(() => { yeniGelenler().then(setList); }, 1500); return () => clearTimeout(t); }, []);
  const close = () => { setList([]); gordum(); };
  return (
    <Sheet open={list.length > 0} onClose={close} title="Neler yeni ✨">
      <YenilikList list={list} />
      <Button title="Tamam kanka" onPress={close} />
    </Sheet>
  );
}

// Profilden elle açılan tam liste
export function NelerYeniSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Sheet open={open} onClose={onClose} title="Neler yeni ✨">
      <YenilikList list={YENILIKLER} />
    </Sheet>
  );
}
