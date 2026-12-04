// Discord gibi kaydırma: oda/DM listesinde sola kaydırınca en son açık sohbete dönülür
import { useMemo } from 'react';
import { PanResponder } from 'react-native';
import { router } from 'expo-router';
import { findChannel, getState } from './kanka';

let son: string | null = null;
export const setSonKanal = (id: string) => { son = id; };
// Sohbet hâlâ var mı (oda silinmiş, DM kapanmış olabilir)
const gecerli = (id: string | null) => !!id && (/^(dm|g):/.test(id) ? getState().dms.some(d => d.id === id) : !!findChannel(id));

export function useSolaKaydir() {
  return useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) => g.dx < -24 && Math.abs(g.dx) > Math.abs(g.dy) * 2 && gecerli(son),
    onPanResponderRelease: (_, g) => { if ((g.dx < -60 || (g.dx < -30 && g.vx < -0.5)) && gecerli(son)) router.push({ pathname: '/kanal/[id]', params: { id: son! } }); },
  }), []).panHandlers;
}
