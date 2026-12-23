import Svg, { Path, Circle, Rect } from 'react-native-svg';
import type { ColorValue } from 'react-native';
import { C } from '@/lib/theme';

// Çizgi ikonlar (sitedeki ikon diliyle aynı: yuvarlak uçlu, 2.2 kalınlık)
const P: Record<string, (c: string) => React.ReactNode> = {
  home: () => <Path d="M3 10.5 12 4l9 6.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z" />,
  chat: () => <Path d="M21 12a8 8 0 0 1-11.6 7.1L4 20.5l1.4-4.6A8 8 0 1 1 21 12z" />,
  bookmark: () => <Path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1z" />,
  mail: () => (<><Rect x={3} y={5} width={18} height={14} rx={3} /><Path d="m4 7 8 6 8-6" /></>),
  bell: () => <Path d="M6 8a6 6 0 0 1 12 0c0 7 3 8 3 8H3s3-1 3-8M10 20a2 2 0 0 0 4 0" />,
  search: () => (<><Circle cx={11} cy={11} r={7} /><Path d="m20 20-3.5-3.5" /></>),
  back: () => <Path d="m15 18-6-6 6-6" />,
  chevron: () => <Path d="m9 6 6 6-6 6" />,
  arrowRight: () => <Path d="M5 12h14M13 6l6 6-6 6" />,
  down: () => <Path d="m6 9 6 6 6-6" />,
  download: () => <Path d="M12 4v11M7 10l5 5 5-5M5 20h14" />,
  share: () => (<><Path d="M12 15V3M7 8l5-5 5 5" /><Path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" /></>),
  up: () => <Path d="m6 15 6-6 6 6" />,
  close: () => <Path d="M6 6l12 12M18 6 6 18" />,
  folder: () => <Path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />,
  plus: () => <Path d="M12 5v14M5 12h14" />,
  send: () => <Path d="M5 12h14M13 6l6 6-6 6" />,
  smile: () => (<><Circle cx={12} cy={12} r={9} /><Path d="M8 14s1.5 2 4 2 4-2 4-2M9 9h.01M15 9h.01" /></>),
  users: () => (<><Circle cx={9} cy={8} r={4} /><Path d="M2 21c0-4 3-6 7-6s7 2 7 6M16 4a4 4 0 0 1 0 8M22 21c0-3-1.5-5-4-5.7" /></>),
  userAdd: () => (<><Circle cx={9} cy={8} r={4} /><Path d="M2 21c0-4 3-6 7-6s7 2 7 6M19 8v6M16 11h6" /></>),
  lock: () => (<><Rect x={5} y={11} width={14} height={10} rx={2} /><Path d="M8 11V8a4 4 0 0 1 8 0v3" /></>),
  play: c => <Path d="M8 5.2v13.6a.8.8 0 0 0 1.2.7l11-6.8a.8.8 0 0 0 0-1.4l-11-6.8A.8.8 0 0 0 8 5.2z" fill={c} />,
  speaker: () => <Path d="M11 5 6 9H3v6h3l5 4V5zM16 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12" />,
  reply: () => <Path d="M9 14 4 9l5-5M4 9h11a5 5 0 0 1 5 5v6" />,
  pen: () => <Path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" />,
  settings: () => (<><Circle cx={12} cy={12} r={3} /><Path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1" /></>),
  clock: () => (<><Circle cx={12} cy={12} r={9} /><Path d="M12 7v5l3 2" /></>),
  screen: () => (<><Rect x={3} y={4} width={18} height={12} rx={2} /><Path d="M8 20h8" /></>),
  tag: () => <Path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8zM7.5 7.5h.01" />,
  logout: () => <Path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />,
  trash: () => <Path d="M4 7h16M10 11v6M14 11v6M6 7l1 13a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-13M9 7V4h6v3" />,
  video: () => (<><Rect x={2.5} y={6} width={13} height={12} rx={2.5} /><Path d="m15.5 10.5 6-3.5v10l-6-3.5" /></>),
  videoOff: () => (<><Path d="M15.5 13.5v2.5a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h2M10 6h3.5a2 2 0 0 1 2 2v2.5l6-3.5v10" /><Path d="M3 3l18 18" /></>),
  flip: () => (<><Path d="M4 12a8 8 0 0 1 13.7-5.6L20 9M20 4v5h-5" /><Path d="M20 12a8 8 0 0 1-13.7 5.6L4 15M4 20v-5h5" /></>),
  zap: () => <Path d="M13 2 4 14h7l-1 8 9-12h-7z" />,
  crown: () => <Path d="M3 7l4.5 4L12 4l4.5 7L21 7l-2 12H5z" />,
  palette: () => (<><Path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.6-.8 1.6-1.6 0-.9-.6-1.3-.6-2.1 0-.9.7-1.6 1.6-1.6H17a4 4 0 0 0 4-4C21 6.6 17 3 12 3z" /><Circle cx={7.5} cy={11} r={1} /><Circle cx={10.5} cy={7.5} r={1} /><Circle cx={15} cy={7.5} r={1} /></>),
  sparkle: () => <Path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z" />,
  pin: () => <Path d="M9 4h6l-1 6 4 3v2H6v-2l4-3zM12 15v6" />,
  more: () => (<><Circle cx={5} cy={12} r={1.2} /><Circle cx={12} cy={12} r={1.2} /><Circle cx={19} cy={12} r={1.2} /></>),
  gif: () => (<><Rect x={3} y={5} width={18} height={14} rx={3} /><Path d="M10 10H8.5a1.5 1.5 0 0 0 0 3H10v-1.2M13 10v4M16 14v-4h2.2M16 12h1.8" /></>),
  star: () => <Path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" />,
  starFill: (c: string) => <Path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" fill={c} />,
  game: () => (<><Rect x={2.5} y={7} width={19} height={11} rx={5} /><Path d="M7 11v3M5.5 12.5h3" /><Circle cx={15.5} cy={11.5} r={0.6} /><Circle cx={17.5} cy={13.5} r={0.6} /></>),
  check: () => <Path d="m5 12.5 4.5 4.5L19 7.5" />,
  cake: () => (<><Path d="M4 21h16M5 21v-7a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v7" /><Path d="M5 16c1.5 1 3 1 4.5 0s3-1 4.5 0 3 1 4.5 0M12 12V9M12 6.5v-.01" /></>),
  shield: () => <Path d="M12 3 4.5 6v5.5c0 4.6 3.2 8.4 7.5 9.5 4.3-1.1 7.5-4.9 7.5-9.5V6z" />,
  alert: () => (<><Path d="M10.3 4.2 2.6 17.5A2 2 0 0 0 4.3 20.5h15.4a2 2 0 0 0 1.7-3L13.7 4.2a2 2 0 0 0-3.4 0z" /><Path d="M12 9.5v4M12 17h.01" /></>),
  info: () => (<><Circle cx={12} cy={12} r={9} /><Path d="M12 11v5M12 7.5h.01" /></>),
  file: () => (<><Path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" /><Path d="M14 3v6h6" /></>),
  hash: () => <Path d="M5 9h14M5 15h14M10 3 8 21M16 3l-2 18" />,
  mic: () => (<><Rect x={9} y={3} width={6} height={11} rx={3} /><Path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></>),
  micOff: () => <Path d="M3 3l18 18M9 9v3a3 3 0 0 0 5 2M15 10V5a3 3 0 0 0-6-1M19 11a7 7 0 0 1-1 3.5M5 11a7 7 0 0 0 11 5.7M12 19v3" />,
  headphones: () => <Path d="M3 18v-6a9 9 0 0 1 18 0v6M21 19a2 2 0 0 1-2 2h-1v-6h3zM3 19a2 2 0 0 0 2 2h1v-6H3z" />,
  headphonesOff: () => <Path d="M3 3l18 18M3 18v-6a9 9 0 0 1 3-6.7M9 3.5A9 9 0 0 1 21 12v4M3 19a2 2 0 0 0 2 2h1v-6H3zM18 15h3v4" />,
  phone: () => <Path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z" />,
  rotate: () => (<><Rect x={7} y={3} width={10} height={18} rx={2} transform="rotate(-45 12 12)" /><Path d="M3 14a9 9 0 0 0 7 7M21 10a9 9 0 0 0-7-7M8 21h2v-2M16 3h-2v2" /></>),
  hangup: () => <Path d="M21 15.5c-2.5-2-5.5-3-9-3s-6.5 1-9 3l2 3 3.5-1.5v-3a12 12 0 0 1 7 0v3l3.5 1.5z" />,
};

export function Icon({ name, size = 22, color: col = C.ink, stroke = 2.2 }: { name: keyof typeof P | string; size?: number; color?: ColorValue; stroke?: number }) {
  const draw = P[name]; if (!draw) return null;
  const color = String(col ?? C.ink);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round">
      {draw(color)}
    </Svg>
  );
}
