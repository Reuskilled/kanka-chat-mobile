// Sunucunun gönderdiği verilerin (kullandığımız kısmının) biçimi
export type User = {
  ach?: Record<string, [number, number, number | null]>; // başarımlar: [kademe 0-3, değer, sonraki eşik]
  name: string;
  id?: string;
  tg?: string | null; // taktığı sunucu etiketi
  displayName?: string | null;
  pronouns?: string | null;
  color?: string;
  avatar?: string | null;
  status?: string | null; // özel durum yazısı
  bio?: string | null;
  level?: number;
  xp?: number;
  streak?: number | { n?: number };
  friendCount?: number;
  theme?: string[] | null;
  bannerImg?: string | null;
  activities?: { game?: { name?: string; detail?: string; start?: number; cover?: string; rich?: { phase?: string; mode?: string; rank?: string; state?: string; champ?: string; map?: string; extra?: string; img?: string; ranked?: boolean; kda?: [number, number, number]; start?: number } } | null; music?: { title?: string; artist?: string; album?: string | null; art?: string | null; start?: number; dur?: number; url?: string | null; src?: string } | null } | null; // masaüstünün algıladığı oyun / müzik
  sp?: number | null; // Spark
  mf?: string | null; // kalıcı mesaj yazı tipi (Spark)
  bot?: boolean | { app?: string; dogrulandi?: boolean; sahip?: string | null }; // geliştirici botu: uygulama bilgisi
  gizli?: boolean;
  // görünüm (Market): avatar çerçevesi, profil efekti, isim afişi, isim stili (sadece Kurucu)
  frame?: string | null;
  effect?: string | null;
  nameBanner?: string | null;
  nameStyle?: NameStyle | null;
  bhCer?: boolean; kurucu?: boolean;
  badges?: string[]; // profilde gösterdiği rozetler
  createdAt?: number;
  socials?: Record<string, string>;
};
export type NameStyle = { font?: string; mode?: 'none' | 'solid' | 'gradient'; c1?: string; c2?: string; anim?: 'none' | 'flow' | 'shimmer' | 'glow' | 'rainbow' };

export type Channel = {
  id: string;
  name: string;
  type: 'text' | 'voice' | 'forum' | 'stage' | string;
  cat?: string | null;
  topic?: string;
  slow?: number;
  private?: boolean;
  locked?: boolean;
  readonly?: boolean;
  news?: boolean; // duyuru odası: başka sunucular takip edebilir
  icon?: { u?: string; e?: string } | null; // oda simgesi (Energy Level 1): emoji ya da resim
  color?: string | null; color2?: string | null; font?: string | null; // oda adı rengi (Lv1), renk geçişi (Lv3), yazı tipi (Lv2)
  // sadece odaları yönetebilene gelir
  perms?: Ov;
  sync?: boolean; // izinler kategoriyle eşit
  limit?: number; // sesli oda kişi sınırı (0 = sınırsız)
  bitrate?: 'std' | 'high' | 'studio' | string;
  iconRaw?: string | null;
};
// Oda / kategori izin ayarı: hedef ('@everyone', rol kimliği, 'u:kişi') → izin → açık/kapalı (yoksa varsayılan)
export type Ov = Record<string, Record<string, boolean>>;

export type Category = { id: string; name: string; perms?: Ov };

export type Server = {
  takimOn?: boolean; // sunucu içi Takım Bul açık
  perks?: Record<string, boolean>; // Energy avantajları (chColor, chFont, chGrad, chIcon…)
  id: string;
  name: string;
  icon?: string | null;
  iconImg?: string | null;
  banner?: string | null;
  bannerColor?: string | null;
  owner: string;
  members: string[];
  channels: Channel[];
  categories: Category[];
  memberRoles?: Record<string, string[]>;
  customRoles?: Role[];
  roles?: Record<string, string>; // eski "mod" rolü
  myPerms?: string[];
  bans?: Record<string, { by: string; time: number; reason?: string }>;
  timeouts?: Record<string, number>;
  invite?: string;
  vanity?: string | null;
  public?: boolean;
  filter?: boolean;
  slow?: number;
  description?: string;
  energy?: { total: number; level: number };
  bot?: BotCfg;
  tag?: { t?: string; i?: string; c?: string; st?: string; fx?: string; on?: boolean } | null; // sunucu etiketi
  tagAllowed?: boolean;
  siteAdmin?: boolean;
  appCmds?: AppCmd[]; // sunucudaki botların / komutları
  emojis?: Record<string, string>;
  emojiMeta?: Record<string, { by: string; at: number }>;
  sounds?: Sound[];
  sbAll?: boolean;
  welcome?: Welcome | null;
  accepted?: boolean; // hoş geldin ekranı açıksa kuralları kabul etti mi
  picks?: Picks | null; // ilgi alanı seçimi (seçenek → roller)
  partnerCamp?: boolean; // partner kampanyası var ve ben sahibim/yönetimdenim
  myPicks?: string[] | null; // benim seçtiklerim; null: hiç seçmedim
  gate?: { questions?: string[]; approval?: boolean } | null;
  secLevel?: number; // katılım güvenliği: 0 yok … 4 en yüksek
  sec?: { k: string; t: string; until?: number }[]; // benim için eksik hesap şartları
  discoverable?: boolean; category?: string | null;
  apply?: string | null; // katılım başvurusu durumu: 'bekliyor' | 'onay' | 'red'
};
export type SiteWarn = { id: string; at: number; reason: string; count?: number };
export type Sound = { id: string; name: string; emoji?: string; vol?: number; url: string; by: string; at?: number; sec?: number };
export type Picks = { title: string; multi: boolean; options: { id: string; emoji?: string; label: string; desc?: string; roles: string[] }[] };
export type Welcome = { enabled?: boolean; message?: string; rules?: string[]; channels?: { id: string; desc?: string }[] };
export type BotMod = { on?: boolean; antinuke?: boolean; spam?: boolean; invites?: boolean; links?: boolean; mentions?: boolean; caps?: boolean; words?: string };
export type BotWelcome = { on?: boolean; ch?: string | null; text?: string; count?: boolean; role?: string | null; bye?: boolean; byeText?: string };
export type BotAutorole = { on?: boolean; roles?: string[]; when?: 'join' | 'rules' | 'delay'; delayMin?: number };
export type BotTicket = { on?: boolean; panelCh?: string | null; role?: string | null; askReason?: boolean; panelText?: string; welcome?: string; cooldownMin?: number };
export type BotCfg = { added?: boolean; mod?: BotMod & { logCh?: string | null; warnLimit?: number }; welcome?: BotWelcome; autorole?: BotAutorole; ticket?: BotTicket };
export type Role = { id: string; name: string; color?: string; perms?: string[]; hoist?: boolean; bot?: boolean; mention?: boolean; icon?: string | null; managed?: string | null };

// Geliştirici botları: komut, kart (embed), bileşen (buton / seçim / kişi-rol-oda seçici), form
export type AppOpt = { ad: string; aciklama?: string; tur: string; zorunlu?: boolean; secimler: { ad: string; deger: string | number }[] };
export type AppCmd = { app: string; bot: string; ad: string; aciklama?: string; secenekler: AppOpt[] };
export type Embed = { baslik?: string; aciklama?: string; renk?: string | null; url?: string | null; alanlar?: { ad: string; deger: string; satir?: boolean }[]; resim?: string | null; kucukResim?: string | null; altyazi?: string };
export type Comp = {
  tur: 'buton' | 'secim' | 'kisi' | 'rol' | 'oda'; id?: string; stil?: string; etiket?: string; emoji?: string | null; url?: string; kapali?: boolean;
  yerTutucu?: string; min?: number; max?: number; odaTuru?: string; secenekler?: { etiket: string; deger: string; aciklama?: string | null; emoji?: string | null }[];
};
export type AppFormField = { id: string; etiket: string; tur: 'kisa' | 'uzun' | 'dosya' | 'kisi' | 'rol' | 'oda'; kabul?: string; zorunlu?: boolean; yerTutucu?: string; deger?: string; min?: number; max?: number };
export type AppForm = { iid: string; app: string; bot: string; baslik: string; alanlar: AppFormField[] };

export type Dm = { id: string; req?: boolean; bekliyor?: boolean; with?: string; name?: string; members?: string[]; owner?: string | null; last?: number; ekip?: { emoji: string; oyun?: string | null; skor?: { w: number; l: number; d: number } | null }; takim?: string; prev?: { a: string | null; t: string | null; e?: number; em?: { id: string; author: string; enc: { ep: string; iv: string; ct: string }; fc?: string } } | null };

export type MatchCard = { game: string; result: 'win' | 'loss' | 'draw'; mode?: string | null; map?: string | null; dur?: number | null; score?: [number, number] | null; ranked?: boolean; bg?: string | null;
  players: { n: string; champ?: string | null; img?: string | null; kda?: [number, number, number] | null; extra?: string[]; rank?: { after?: string; delta?: number; dir?: string } | null }[] };
export type CallLog = { by?: string | null; state?: 'start' | 'end' | 'missed'; ms?: number; members?: string[] };
export type Msg = {
  match?: MatchCard; call?: CallLog; wh?: { id?: string; name: string; avatar?: string | null };
  id: string;
  sj?: { n?: string; t?: string; app?: boolean; list?: string[]; more?: number }; // sunucu sistem satırı (katıldı / uygulama eklendi)
  author: string;
  color?: string;
  time: number;
  kind: string;
  text?: string;
  enc?: unknown;
  reactions?: Record<string, string[]>;
  replyTo?: { id: string; author: string; text?: string; enc?: boolean } | null;
  edited?: number | boolean;
  deleted?: boolean;
  pinned?: boolean;
  files?: { id?: string; url: string; name?: string; size?: number; kind?: string; poster?: string }[];
  image?: string | null;
  audio?: string | null;
  duration?: number;
  gif?: string | { url: string; prev?: string; w?: number; h?: number; title?: string } | null;
  poll?: { question: string; options: { text: string; votes: string[] }[] };
  plan?: { title: string; when?: string; going: string[] };
  game?: { sides?: number; result?: number | string; x?: string; o?: string | null; board?: string; turn?: string; winner?: string | null };
  song?: { title: string; url: string; by?: string };
  thread?: { id: string; author: string; text: string; time: number }[];
  fwd?: { author?: string | null };
  ticketPanel?: boolean;
  ticket?: { no?: number; by?: string; claimedBy?: string | null; closed?: boolean | number };
  xfrom?: { server?: string; channel?: string };
  bot?: { title?: string; text?: string; tone?: string; fields?: [string, string][]; plain?: boolean; color?: string | null };
  app?: string; // geliştirici botunun mesajı
  appInfo?: { id: string; ad: string; gorunenAd?: string; dogrulandi?: boolean };
  embeds?: Embed[];
  comps?: Comp[][];
  ephemeral?: boolean; // sadece sen görüyorsun
  kalici?: boolean;
  loading?: boolean; // bot düşünüyor…
  inter?: { user: string; cmd?: string };
  channelId?: string;
};

export type LoginResult = {
  error?: string;
  needTfa?: boolean;
  banned?: boolean;
  token?: string;
  user?: User;
  users?: User[];
  online?: [string, string][];
  servers?: Server[];
  dms?: Dm[];
  voice?: Record<string, string[]>;
  ageGate?: 'need' | 'locked' | 'u15' | null;
  u15?: { son?: string; acilis?: string | null } | null;
  needVeli?: boolean;
  warns?: SiteWarn[];
  minor?: boolean;
  lastMsg?: Record<string, number>;
  prefs?: Prefs | null;
  social?: { friends?: string[]; reqIn?: string[]; reqOut?: string[]; blocked?: string[] };
};

// Hesapta saklanan tercihler (her cihazda aynı). Sunucuya gönderirken hepsi birlikte gider, yoksa eksik alanlar silinir.
export type Folder = { id: string; name: string; color: number | null; open: boolean; ids: string[] };
export type Prefs = { notif?: boolean; muted?: string[]; ch?: Record<string, 'all' | 'none'>; srv?: Record<string, { lvl?: string; ev?: number; rol?: number }>; order?: string[]; folders?: Folder[]; muteUntil?: Record<string, number>; emoji?: unknown };
