#!/usr/bin/env python3
# Emoji listesini webden üretir: python3 scripts/emoji-uret.py ../kanka-chat/public/index.html -> src/lib/emoji.gen.ts
import json, re, sys
src = open(sys.argv[1] if len(sys.argv) > 1 else '../kanka-chat/public/index.html', encoding='utf-8').read()
def block(name):
    m = re.search(r'const ' + name + r' = \{\n(.*?)\n\};', src, re.S)
    if not m: sys.exit(name + ' bulunamadı')
    out = []
    for line in m.group(1).split('\n'):
        mm = re.match(r"\s*'([^']*)':\s*'([^']*)',?\s*$", line)
        if mm: out.append([mm.group(1), mm.group(2).split()])
    return out
cats, search = block('EMO'), block('EMO_SEARCH')
m = re.search(r"const EP_CAT_TR = (\{[^\n]*\});", src); cat_tr = json.loads(m.group(1).replace("'", '"')) if m else {}
m = re.search(r"const EP_TONE_BASE = new Set\((\[[^\n]*\])\);", src); tone_base = json.loads(m.group(1).replace("'", '"')) if m else []
with open('src/lib/emoji.gen.ts', 'w', encoding='utf-8') as f:
    f.write('// Bu dosya scripts/emoji-uret.py ile webden üretilir, elle düzenleme.\n')
    f.write('export const EMO_CATS: [string, string[]][] = ' + json.dumps(cats, ensure_ascii=False) + ';\n')
    f.write('export const EMO_SEARCH: [string, string[]][] = ' + json.dumps(search, ensure_ascii=False) + ';\n')
    f.write('export const EMO_CAT_AD: Record<string, string> = ' + json.dumps(cat_tr, ensure_ascii=False) + ';\n')
    f.write('export const EMO_TON_TABAN: string[] = ' + json.dumps(tone_base, ensure_ascii=False) + ';\n')
print(len(cats), 'kategori,', sum(len(c[1]) for c in cats), 'emoji,', len(search), 'arama satırı')
