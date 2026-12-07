import { Platform } from 'react-native';
import { requireOptionalNativeModule } from 'expo';

export type CallEvent = {
  type: 'token' | 'incoming' | 'answer' | 'decline' | 'end' | 'mute';
  token?: string; uuid?: string; ch?: string; from?: string; title?: string; video?: boolean; muted?: boolean;
};
type Native = {
  getToken(): Promise<string | null>;
  takeEvents(): Promise<CallEvent[]>;
  ringing(): Promise<CallEvent[]>;
  endCall(ch: string, reason: 'local' | 'remote' | 'elsewhere' | 'unanswered' | 'failed'): Promise<void>;
  setMuted(ch: string, muted: boolean): Promise<void>;
  addListener(name: 'changed', cb: () => void): { remove(): void };
  addListener(name: 'yayin', cb: (e: { durum: 'basladi' | 'bitti' }) => void): { remove(): void };
  addListener(name: 'rota', cb: (e: { kulaklik: boolean }) => void): { remove(): void };
  kulaklik?(): boolean;
  rotalar?(): { dis: { id: string; ad: string; tur: string }[]; secili: string };
  rotaSec?(uid: string | null): void;
  yayinVar(): boolean;
  yayinDurdur(): void;
};
// Sadece iPhone'da; Android ve webde yok (null)
export const KankaCall: Native | null = Platform.OS === 'ios' ? requireOptionalNativeModule<Native>('KankaCall') : null;
