#!/usr/bin/env python3
# Rozet çizimleri webden üretilir: python3 scripts/rozet-uret.py ../kanka-chat/public/index.html -> src/lib/rozet.gen.ts
import json, re, sys
src = open(sys.argv[1] if len(sys.argv) > 1 else '../kanka-chat/public/index.html', encoding='utf-8').read()
sprite = re.search(r'const KB_SPRITE = `(.*?)`;', src, re.S).group(1)
grads = dict(re.findall(r'(<linearGradient id="(kbg-[\w-]+)".*?</linearGradient>)', sprite, re.S)[i][::-1] for i in range(len(re.findall(r'<linearGradient id="kbg-', sprite))))
m = re.search(r'const KB_ART = \{\n(.*?)\n\};', src, re.S)
art = {}
for line in m.group(1).split('\n'):
    mm = re.match(r"\s*(\w+):\s*'(.*)',?\s*$", line)
    if mm: art[mm.group(1)] = mm.group(2).replace("\\'", "'")
rare = json.loads(re.search(r"const RARE_B = (\[.*?\]);", src).group(1).replace("'", '"'))
defs = re.search(r'const BADGE_DEF = \{\n(.*?)\n\};', src, re.S).group(1)
rank = {k: int(r) for k, r in re.findall(r"^\s*(\w+): \{[^\n]*?\br: (\d)", defs, re.M)}
order = sorted([k for k in rank if k in rare], key=lambda k: -rank[k])
out = {}
for k in set(art) & set(rank):
    a = re.sub(r'\sclass="[^"]*"', '', art[k])
    need = sorted(set(re.findall(r'url\(#(kbg-[\w-]+)\)', a)))
    out[k] = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48">' + ('<defs>' + ''.join(grads[g] for g in need if g in grads) + '</defs>' if need else '') + a + '</svg>'
with open('src/lib/rozet.gen.ts', 'w', encoding='utf-8') as f:
    f.write('// Bu dosya scripts/rozet-uret.py ile webden üretilir, elle düzenleme.\n')
    f.write('export const ROZET_SVG: Record<string, string> = ' + json.dumps(out, ensure_ascii=False) + ';\n')
    f.write('export const ROZET_SIRA: string[] = ' + json.dumps(order) + ';\n')
    f.write('export const ROZET_NADIR: Record<string, number> = ' + json.dumps(rank) + ';\n')
print(len(out), 'rozet çizimi, sıra:', order)
