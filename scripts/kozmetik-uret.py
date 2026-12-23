#!/usr/bin/env python3
"""Webdeki görünüm kataloğunu (çerçeve, profil efekti, isim afişi) telefon uygulamasına aktarır.
Kullanım: python3 scripts/kozmetik-uret.py ../kanka-chat/public/index.html
Çıktı: src/lib/kozmetik.gen.ts (elle düzenleme; web değişince betiği tekrar çalıştır)."""
import json, re, sys, os
src = open(sys.argv[1] if len(sys.argv) > 1 else '../kanka-chat/public/index.html', encoding='utf-8').read()

def js_array(name):
    i = src.index(f'const {name} = [') + len(f'const {name} = ')
    d = 0
    for j in range(i, len(src)):
        c = src[j]
        if c == '[': d += 1
        elif c == ']':
            d -= 1
            if d == 0: return src[i:j + 1]
def lit(s):  # JS dizi/nesne → JSON (tek tırnak, tırnaksız anahtar, sondaki virgül)
    s = re.sub(r"'((?:[^'\\]|\\.)*)'", lambda m: json.dumps(m.group(1).replace("\\'", "'")), s)
    s = re.sub(r'([{,]\s*)([A-Za-z_][A-Za-z0-9_]*)\s*:', r'\1"\2":', s)
    s = re.sub(r',\s*([\]}])', r'\1', s)
    return json.loads(s)
first_hex = lambda css: (re.findall(r'#[0-9a-fA-F]{6}\b', css) or [None])
def css_rule(sel):
    m = re.search(re.escape(sel) + r'\s*\{([^}]*)\}', src); return m.group(1) if m else ''

frames = []
cat_default = re.search(r"background: url\('(/effects/cat_frame_midnight\.webp[^']*)'\)", src)
RING = {'halka': ['#d4ff00'], 'gokkusagi': ['#ff5d5d', '#ffb347', '#f6e05e', '#4cc38a', '#4aa8ff', '#b07cff'], 'ates': ['#ff6b2b', '#ffb347'],
        'neon': ['#38bdf8', '#a78bfa'], 'altin': ['#f6c445', '#fff1a8'], 'kurucu': ['#ff8a4c', '#ffb347'],
        'okyanus': ['#0ea5e9', '#22d3ee', '#1e40af'], 'zumrut': ['#10b981', '#6ee7b7', '#065f46'], 'geceyarisi': ['#7c3aed', '#ec4899', '#312e81'],
        'prizma': ['#ffc2d4', '#c1f0ff', '#e2d1ff', '#fff3b8', '#c4ffe3'], 'elmas': ['#e0fbff', '#7dd3fc', '#a5b4fc', '#67e8f9'],
        'kuzey': ['#22d3ee', '#a3e635', '#c084fc'], 'karadelik': ['#6d28d9', '#0b0b14', '#f97316'], 'efsane': ['#D4FF00', '#ff5c7a', '#2ee6d6', '#a66bff']}
for fid, ad, lvl in lit(js_array('FRAMES')):
    m = re.search(r"\.pav\.fr-" + fid + r"::after\s*\{\s*background-image:\s*url\('([^']+)'\)", src)
    img = m.group(1) if m else (cat_default.group(1) if fid == 'gecekedi' and cat_default else None)
    ring = RING.get(fid)
    # Webde liste çerçeveleri artık durağan PNG (üzerine gelince WebP); telefonda hareketli WebP kalsın
    if img: img = img.replace('_frame.png', '_frame.webp')
    if not ring and not img and fid != 'none':
        h = first_hex(css_rule(f'.av.fr-{fid} > .av-fr') + css_rule(f'.fr-{fid}::before'))[0]; ring = [h] if h else ['#d4ff00']
    frames.append({'id': fid, 'ad': ad, 'lvl': lvl, **({'img': img} if img else {}), **({'ring': ring} if ring else {})})

effects = [{'id': e[0], 'ad': e[1], 'ic': e[2], 'bg': first_hex(e[3])[0] or '#0d0d10', 'renk': e[4]} for e in lit(js_array('PEFFECTS'))]
owner = [{'id': e[0], 'ad': e[1], 'ic': e[2], 'bg': e[3], 'renk': e[4], 'poster': e[5], 'sahip': True} for e in lit(js_array('PEFFECTS_OWNER'))]

banners = []
def banner_rows():  # afiş satırlarında svg şablon metni var, JSON'a çevrilemez: her satırdan alanları ayrı oku
    for line in js_array('NAME_BANNERS').splitlines():
        m = re.match(r"\s*\{\s*id:\s*'([^']+)'", line)
        if not m: continue
        g = lambda k: (re.search(k + r":\s*'([^']*)'", line) or [None, None])[1]
        yield {'id': m.group(1), 'name': g('name'), 'soon': bool(re.search(r'soon:\s*true', line)), 'poster': g('poster')}
for b in banner_rows():
    bg = css_rule(f'.nb-{b["id"]} .nb-bg')
    cols = re.findall(r'#[0-9a-fA-F]{6}\b', bg)
    banners.append({'id': b['id'], 'ad': b['name'], **({'soon': True} if b.get('soon') else {}), **({'poster': b['poster']} if b.get('poster') else {}),
                    **({'renk': cols} if cols else {})})

out = '// OTOMATİK ÜRETİLDİ: scripts/kozmetik-uret.py (webdeki public/index.html kataloğundan). Elle düzenleme.\n'
out += 'export type Cerceve = { id: string; ad: string; lvl: number; img?: string; ring?: string[] };\n'
out += 'export type Efekt = { id: string; ad: string; ic: string; bg: string; renk: string; poster?: string; sahip?: boolean };\n'
out += 'export type Afis = { id: string; ad: string; soon?: boolean; poster?: string; renk?: string[] };\n'
out += f'export const CERCEVELER: Cerceve[] = {json.dumps(frames, ensure_ascii=False, indent=1)};\n'
out += f'export const EFEKTLER: Efekt[] = {json.dumps(effects, ensure_ascii=False, indent=1)};\n'
out += f'export const SAHIP_EFEKTLERI: Efekt[] = {json.dumps(owner, ensure_ascii=False, indent=1)};\n'
out += f'export const AFISLER: Afis[] = {json.dumps(banners, ensure_ascii=False, indent=1)};\n'
p = os.path.join(os.path.dirname(__file__), '..', 'src', 'lib', 'kozmetik.gen.ts')
open(p, 'w', encoding='utf-8').write(out)
print(f'{len(frames)} çerçeve, {len(effects)}+{len(owner)} efekt, {len(banners)} afiş → {p}')
