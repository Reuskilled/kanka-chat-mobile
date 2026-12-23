// OTOMATİK ÜRETİLDİ: scripts/kozmetik-uret.py (webdeki public/index.html kataloğundan). Elle düzenleme.
export type Cerceve = { id: string; ad: string; lvl: number; img?: string; ring?: string[] };
export type Efekt = { id: string; ad: string; ic: string; bg: string; renk: string; poster?: string; sahip?: boolean };
export type Afis = { id: string; ad: string; soon?: boolean; poster?: string; renk?: string[] };
export const CERCEVELER: Cerceve[] = [
 {
  "id": "none",
  "ad": "Yok",
  "lvl": 0
 },
 {
  "id": "yinyang",
  "ad": "Yin & Yang",
  "lvl": -2,
  "img": "/effects/yinyang_frame.webp?v=1"
 },
 {
  "id": "gunesay",
  "ad": "Güneş & Ay",
  "lvl": -2,
  "img": "/effects/sunmoon_frame.webp?v=1"
 },
 {
  "id": "buzalev",
  "ad": "Buz & Alev",
  "lvl": -2,
  "img": "/effects/frostflame_frame.webp?v=1"
 },
 {
  "id": "isikgolge",
  "ad": "Işık & Gölge",
  "lvl": -2,
  "img": "/effects/lightshadow_frame.webp?v=1"
 },
 {
  "id": "zamancark",
  "ad": "Zaman & Çark",
  "lvl": -2,
  "img": "/effects/chrono_frame.webp?v=1"
 },
 {
  "id": "kankaasit",
  "ad": "Kanka Asit",
  "lvl": -2,
  "img": "/effects/acid_frame.webp?v=1"
 },
 {
  "id": "ikizkoi",
  "ad": "İkiz Koi",
  "lvl": -2,
  "img": "/effects/koi_frame.webp?v=1"
 },
 {
  "id": "altinas",
  "ad": "Altın As",
  "lvl": -2,
  "img": "/effects/gold_ace_frame.webp?v=1"
 },
 {
  "id": "kozmik",
  "ad": "Kozmik Yörünge",
  "lvl": -2,
  "img": "/effects/cosmic_frame.webp?v=1"
 },
 {
  "id": "korcelik",
  "ad": "Kor & Çelik",
  "lvl": -2,
  "img": "/effects/ember_frame.webp?v=1"
 },
 {
  "id": "minikhayalet",
  "ad": "Minik Hayalet",
  "lvl": -2,
  "img": "/effects/ghost_frame.webp?v=1"
 },
 {
  "id": "sakuramoon",
  "ad": "Ay & Sakura",
  "lvl": -2,
  "img": "/effects/sakura_frame.webp?v=1"
 },
 {
  "id": "kitsune",
  "ad": "Siber Tilki",
  "lvl": -2,
  "img": "/effects/kitsune_frame.webp?v=1"
 },
 {
  "id": "halka",
  "ad": "Halka",
  "lvl": 2,
  "ring": [
   "#d4ff00"
  ]
 },
 {
  "id": "gokkusagi",
  "ad": "Gökkuşağı",
  "lvl": 5,
  "ring": [
   "#ff5d5d",
   "#ffb347",
   "#f6e05e",
   "#4cc38a",
   "#4aa8ff",
   "#b07cff"
  ]
 },
 {
  "id": "ates",
  "ad": "Ateş",
  "lvl": 10,
  "ring": [
   "#ff6b2b",
   "#ffb347"
  ]
 },
 {
  "id": "neon",
  "ad": "Neon",
  "lvl": 15,
  "ring": [
   "#38bdf8",
   "#a78bfa"
  ]
 },
 {
  "id": "altin",
  "ad": "Altın",
  "lvl": 25,
  "ring": [
   "#f6c445",
   "#fff1a8"
  ]
 },
 {
  "id": "okyanus",
  "ad": "Okyanus",
  "lvl": 30,
  "ring": [
   "#0ea5e9",
   "#22d3ee",
   "#1e40af"
  ]
 },
 {
  "id": "zumrut",
  "ad": "Zümrüt",
  "lvl": 35,
  "ring": [
   "#10b981",
   "#6ee7b7",
   "#065f46"
  ]
 },
 {
  "id": "geceyarisi",
  "ad": "Gece Yarısı",
  "lvl": 40,
  "ring": [
   "#7c3aed",
   "#ec4899",
   "#312e81"
  ]
 },
 {
  "id": "prizma",
  "ad": "Prizma",
  "lvl": 45,
  "ring": [
   "#ffc2d4",
   "#c1f0ff",
   "#e2d1ff",
   "#fff3b8",
   "#c4ffe3"
  ]
 },
 {
  "id": "elmas",
  "ad": "Elmas",
  "lvl": 50,
  "ring": [
   "#e0fbff",
   "#7dd3fc",
   "#a5b4fc",
   "#67e8f9"
  ]
 },
 {
  "id": "kuzey",
  "ad": "Kuzey Işığı",
  "lvl": 60,
  "ring": [
   "#22d3ee",
   "#a3e635",
   "#c084fc"
  ]
 },
 {
  "id": "karadelik",
  "ad": "Kara Delik",
  "lvl": 75,
  "ring": [
   "#6d28d9",
   "#0b0b14",
   "#f97316"
  ]
 },
 {
  "id": "efsane",
  "ad": "Efsane",
  "lvl": 100,
  "ring": [
   "#D4FF00",
   "#ff5c7a",
   "#2ee6d6",
   "#a66bff"
  ]
 },
 {
  "id": "filiz",
  "ad": "Yeni Kanka",
  "lvl": -3,
  "ring": [
   "#d4ff00"
  ]
 },
 {
  "id": "kurucu",
  "ad": "Kurucu",
  "lvl": -1,
  "ring": [
   "#ff8a4c",
   "#ffb347"
  ]
 }
];
export const EFEKTLER: Efekt[] = [
 {
  "id": "none",
  "ad": "Yok",
  "ic": "⊘",
  "bg": "#18181c",
  "renk": "#71717a"
 },
 {
  "id": "glitch",
  "ad": "Siber Glitch",
  "ic": "▓",
  "bg": "#0d1404",
  "renk": "#d4ff00"
 },
 {
  "id": "matrix",
  "ad": "Asit Akış",
  "ic": "⋮",
  "bg": "#091204",
  "renk": "#d4ff00"
 },
 {
  "id": "starry",
  "ad": "Yıldızlı",
  "ic": "✦",
  "bg": "#070b1a",
  "renk": "#93c5fd"
 },
 {
  "id": "embers",
  "ad": "Kor Alev",
  "ic": "🔥",
  "bg": "#1a0a05",
  "renk": "#ff6b2b"
 },
 {
  "id": "lightning",
  "ad": "Şimşek",
  "ic": "⚡",
  "bg": "#061322",
  "renk": "#38bdf8"
 },
 {
  "id": "snow",
  "ad": "Kar Yağışı",
  "ic": "❄",
  "bg": "#0f172a",
  "renk": "#e2e8f0"
 },
 {
  "id": "rain",
  "ad": "Yağmur",
  "ic": "⛆",
  "bg": "#0a1220",
  "renk": "#60a5fa"
 },
 {
  "id": "sakura",
  "ad": "Sakura",
  "ic": "✿",
  "bg": "#210d19",
  "renk": "#f472b6"
 },
 {
  "id": "sparkles",
  "ad": "Prizma",
  "ic": "✧",
  "bg": "#181429",
  "renk": "#fde047"
 }
];
export const SAHIP_EFEKTLERI: Efekt[] = [
 {
  "id": "yin_yang",
  "ad": "Yin & Yang",
  "ic": "☯️",
  "bg": "#0b0c10",
  "renk": "#e2e8f0",
  "poster": "/effects/yinyang_profile_poster.webp?v=2",
  "sahip": true
 },
 {
  "id": "sun_moon",
  "ad": "Güneş & Ay",
  "ic": "☀️",
  "bg": "#0b1024",
  "renk": "#fcd34d",
  "poster": "/effects/sunmoon_profile_poster.webp?v=2",
  "sahip": true
 },
 {
  "id": "frost_flame",
  "ad": "Buz & Alev",
  "ic": "❄️",
  "bg": "#091826",
  "renk": "#67e8f9",
  "poster": "/effects/frostflame_profile_poster.webp?v=2",
  "sahip": true
 },
 {
  "id": "light_shadow",
  "ad": "Işık & Gölge",
  "ic": "🪽",
  "bg": "#140a20",
  "renk": "#f8ce62",
  "poster": "/effects/lightshadow_profile_poster.webp?v=2",
  "sahip": true
 },
 {
  "id": "chrono_gear",
  "ad": "Zaman & Çark",
  "ic": "⏳",
  "bg": "#0d101c",
  "renk": "#e8b858",
  "poster": "/effects/chrono_profile_poster.webp?v=2",
  "sahip": true
 },
 {
  "id": "acid_volt",
  "ad": "Kanka Asit",
  "ic": "⚡",
  "bg": "#0a1208",
  "renk": "#b8ff2c",
  "poster": "/effects/acid_profile_poster.webp?v=2",
  "sahip": true
 },
 {
  "id": "koi_ripple",
  "ad": "İkiz Koi",
  "ic": "🌊",
  "bg": "#081529",
  "renk": "#74e8f5",
  "poster": "/effects/koi_profile_poster.webp?v=2",
  "sahip": true
 },
 {
  "id": "gold_ace",
  "ad": "Altın As",
  "ic": "🃏",
  "bg": "#140b0f",
  "renk": "#f8d06b",
  "poster": "/effects/gold_ace_profile_poster.webp?v=2",
  "sahip": true
 },
 {
  "id": "cosmic_orbit",
  "ad": "Kozmik Yörünge",
  "ic": "🪐",
  "bg": "#0b071c",
  "renk": "#c084fc",
  "poster": "/effects/cosmic_profile_poster.webp?v=2",
  "sahip": true
 },
 {
  "id": "ember_blade",
  "ad": "Kor & Çelik",
  "ic": "🔥",
  "bg": "#160908",
  "renk": "#ff6b35",
  "poster": "/effects/ember_profile_poster.webp?v=2",
  "sahip": true
 },
 {
  "id": "ghost_wisp",
  "ad": "Minik Hayalet",
  "ic": "👻",
  "bg": "#08111f",
  "renk": "#7dd3fc",
  "poster": "/effects/ghost_profile_poster.webp?v=1",
  "sahip": true
 },
 {
  "id": "sakura_moon",
  "ad": "Ay & Sakura",
  "ic": "🌸",
  "bg": "#090c1d",
  "renk": "#f9a8d4",
  "poster": "/effects/sakura_profile_poster.webp?v=1",
  "sahip": true
 },
 {
  "id": "kitsune_cyber",
  "ad": "Siber Tilki",
  "ic": "🦊",
  "bg": "#080c18",
  "renk": "#00e5ff",
  "poster": "/effects/kitsune_profile_poster.webp?v=2",
  "sahip": true
 },
 {
  "id": "dragon_crimson",
  "ad": "Kızıl Ejderha",
  "ic": "🐉",
  "bg": "#120405",
  "renk": "#fb923c",
  "poster": "/effects/dragon_crimson.jpg",
  "sahip": true
 },
 {
  "id": "dragon_jade",
  "ad": "Zümrüt Ejderha",
  "ic": "🐉",
  "bg": "#04140e",
  "renk": "#34d399",
  "poster": "/effects/dragon_jade.jpg",
  "sahip": true
 },
 {
  "id": "dragon_frost",
  "ad": "Buzul Ejderhası",
  "ic": "❄️",
  "bg": "#06121f",
  "renk": "#38bdf8",
  "poster": "/effects/dragon_crimson.jpg",
  "sahip": true
 },
 {
  "id": "vfx_inferno",
  "ad": "Cehennem Alevi",
  "ic": "🔥",
  "bg": "radial-gradient(ellipse 100% 75% at 50% 100%,#fef08a 0%,#f97316 32%,#dc2626 58%,#1a0404 92%)",
  "renk": "#fb923c",
  "poster": "",
  "sahip": true
 },
 {
  "id": "vfx_volt",
  "ad": "Yüksek Voltaj",
  "ic": "⚡",
  "bg": "linear-gradient(118deg,transparent 36%,rgba(212,255,0,.9) 48%,#fff 50%,rgba(56,189,248,.85) 53%,transparent 66%),radial-gradient(circle at 50% 50%,#102418,#06090e 80%)",
  "renk": "#d4ff00",
  "poster": "",
  "sahip": true
 },
 {
  "id": "vfx_rift",
  "ad": "Siber Katana",
  "ic": "⚔️",
  "bg": "linear-gradient(142deg,transparent 43%,rgba(244,63,94,.9) 48.5%,#fff 50%,rgba(212,255,0,.85) 51.5%,transparent 58%),radial-gradient(circle at 50% 50%,#2a0614,#08050a 80%)",
  "renk": "#fb7185",
  "poster": "",
  "sahip": true
 },
 {
  "id": "vfx_blackhole",
  "ad": "Kozmik Kara Delik",
  "ic": "✦",
  "bg": "radial-gradient(ellipse 92% 24% at 50% 52%,rgba(212,255,0,.85) 0%,rgba(168,85,247,.72) 38%,transparent 78%),radial-gradient(circle at 50% 50%,#020105 23%,rgba(255,255,255,.88) 26%,#06040d 62%)",
  "renk": "#c084fc",
  "poster": "",
  "sahip": true
 },
 {
  "id": "vfx_aurora",
  "ad": "Kuzey Işıkları",
  "ic": "🌌",
  "bg": "radial-gradient(ellipse 110% 45% at 30% 35%,rgba(52,211,153,.8),transparent 68%),radial-gradient(ellipse 90% 42% at 75% 50%,rgba(168,85,247,.75),transparent 68%),linear-gradient(180deg,#050b18,#09131c)",
  "renk": "#2dd4bf",
  "poster": "",
  "sahip": true
 }
];
export const AFISLER: Afis[] = [
 {
  "id": "none",
  "ad": "Yok"
 },
 {
  "id": "yinyang",
  "ad": "Yin & Yang",
  "soon": true,
  "poster": "/effects/yinyang_nameplate_poster.webp?v=1",
  "renk": [
   "#0b0c10",
   "#1a1d26",
   "#313542",
   "#4f5566"
  ]
 },
 {
  "id": "gunesay",
  "ad": "Güneş & Ay",
  "soon": true,
  "poster": "/effects/sunmoon_nameplate_poster.webp?v=1",
  "renk": [
   "#0b1024",
   "#182346",
   "#382e4a",
   "#7c521c"
  ]
 },
 {
  "id": "buzalev",
  "ad": "Buz & Alev",
  "soon": true,
  "poster": "/effects/frostflame_nameplate_poster.webp?v=2",
  "renk": [
   "#071928",
   "#0f324a",
   "#3c1f24",
   "#7a2912"
  ]
 },
 {
  "id": "isikgolge",
  "ad": "Işık & Gölge",
  "soon": true,
  "poster": "/effects/lightshadow_nameplate_poster.webp?v=1",
  "renk": [
   "#12091c",
   "#26123b",
   "#441c5c",
   "#63491c"
  ]
 },
 {
  "id": "zamancark",
  "ad": "Zaman & Çark",
  "soon": true,
  "poster": "/effects/chrono_nameplate_poster.webp?v=1",
  "renk": [
   "#0c0e18",
   "#192138",
   "#3b2d1c",
   "#6e4e1c"
  ]
 },
 {
  "id": "kankaasit",
  "ad": "Kanka Asit",
  "soon": true,
  "poster": "/effects/acid_nameplate_poster.webp?v=1",
  "renk": [
   "#0a0f08",
   "#13240c",
   "#203d12",
   "#356018"
  ]
 },
 {
  "id": "ikizkoi",
  "ad": "İkiz Koi",
  "soon": true,
  "poster": "/effects/koi_nameplate_poster.webp?v=1",
  "renk": [
   "#071224",
   "#0d2240",
   "#15395e",
   "#1d5575"
  ]
 },
 {
  "id": "altinas",
  "ad": "Altın As",
  "soon": true,
  "poster": "/effects/gold_ace_nameplate_poster.webp?v=1",
  "renk": [
   "#120a0e",
   "#2a121c",
   "#471d22",
   "#6e4514"
  ]
 },
 {
  "id": "kozmik",
  "ad": "Kozmik Yörünge",
  "soon": true,
  "poster": "/effects/cosmic_nameplate_poster.webp?v=1",
  "renk": [
   "#090616",
   "#1c103b",
   "#371b68",
   "#5e2a84"
  ]
 },
 {
  "id": "korcelik",
  "ad": "Kor & Çelik",
  "soon": true,
  "poster": "/effects/ember_nameplate_poster.webp?v=2",
  "renk": [
   "#140909",
   "#30100d",
   "#5c1910",
   "#8f2d14"
  ]
 },
 {
  "id": "minikhayalet",
  "ad": "Minik Hayalet",
  "soon": true,
  "poster": "/effects/ghost_nameplate_poster.webp?v=1",
  "renk": [
   "#08111f",
   "#11243e",
   "#1b3a60",
   "#29517a"
  ]
 },
 {
  "id": "sakuramoon",
  "ad": "Ay & Sakura",
  "soon": true,
  "poster": "/effects/sakura_nameplate_poster.webp?v=1",
  "renk": [
   "#090c1d",
   "#1b183a",
   "#3a1f49",
   "#6a2f5b"
  ]
 },
 {
  "id": "kitsune",
  "ad": "Siber Tilki",
  "soon": true,
  "poster": "/effects/kitsune_nameplate_poster.webp?v=1",
  "renk": [
   "#080d1a",
   "#10203d",
   "#1d1a4a",
   "#0f4c6e"
  ]
 },
 {
  "id": "cyberlime",
  "ad": "Asit Siber",
  "renk": [
   "#090b07",
   "#172306",
   "#3c5905",
   "#a3e600"
  ]
 },
 {
  "id": "embers",
  "ad": "Kor Alev",
  "renk": [
   "#160c09",
   "#4d1c0c",
   "#b8420c",
   "#ff8224"
  ]
 },
 {
  "id": "magma",
  "ad": "Magma",
  "renk": [
   "#12090a",
   "#3a1109",
   "#7c2408",
   "#d95d16"
  ]
 },
 {
  "id": "frostbite",
  "ad": "Buz Kristali",
  "renk": [
   "#0e161d",
   "#193140",
   "#396c85",
   "#82c4de"
  ]
 },
 {
  "id": "deepsea",
  "ad": "Derin Deniz",
  "renk": [
   "#07131a",
   "#0b3446",
   "#125c70",
   "#2298a8"
  ]
 },
 {
  "id": "thunder",
  "ad": "Fırtına",
  "renk": [
   "#0d101f",
   "#1c2240",
   "#2f3b68",
   "#556ca8"
  ]
 },
 {
  "id": "nebula",
  "ad": "Samanyolu",
  "renk": [
   "#0e0a1e",
   "#2b1557",
   "#6d28d9",
   "#c084fc"
  ]
 },
 {
  "id": "eclipse",
  "ad": "Tutulma",
  "renk": [
   "#09090d",
   "#1b132b",
   "#3c1e59",
   "#f59e0b"
  ]
 },
 {
  "id": "prism",
  "ad": "Neon Prizma",
  "renk": [
   "#100c1e",
   "#33134a",
   "#0e4a6b",
   "#00e5ff"
  ]
 },
 {
  "id": "sakura",
  "ad": "Sakura",
  "renk": [
   "#190d16",
   "#461938",
   "#8c3168",
   "#f472b6"
  ]
 },
 {
  "id": "goldsilk",
  "ad": "Altın İpek",
  "renk": [
   "#14110b",
   "#332610",
   "#6e5118",
   "#eab308"
  ]
 }
];
