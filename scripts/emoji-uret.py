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
with open('src/lib/emoji.gen.ts', 'w', encoding='utf-8') as f:
    f.write('// Bu dosya scripts/emoji-uret.py ile webden üretilir, elle düzenleme.\n')
    f.write('export const EMO_CATS: [string, string[]][] = ' + json.dumps(cats, ensure_ascii=False) + ';\n')
    f.write('export const EMO_SEARCH: [string, string[]][] = ' + json.dumps(search, ensure_ascii=False) + ';\n')
print(len(cats), 'kategori,', sum(len(c[1]) for c in cats), 'emoji,', len(search), 'arama satırı')
