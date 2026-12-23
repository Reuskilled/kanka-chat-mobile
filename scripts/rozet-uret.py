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
for k, o in re.findall(r'^KB_ART\.(\w+) = KB_ART\.(\w+);', src, re.M): art[k] = art[o]  # başka rozetin çizimini kullananlar (Android Öncüsü)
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
# Rozet ayrıntı sayfası ve Başarımlar bölümü için webdeki tanımlar
def jsobj(name):
    body = re.search(r'const ' + name + r' = (\{.*?\});', src, re.S).group(1)
    return dict((k, v.replace("\\'", "'")) for k, v in re.findall(r"(\w+): '((?:[^'\\]|\\.)*)'", body))
how = {k: h.replace("\\'", "'") for k, h in re.findall(r"^\s*(\w+): \{[^\n]*?how: '((?:[^'\\]|\\.)*)'", defs, re.M)}
lim = {k: int(n) for k, n in re.findall(r"^\s*(\w+): \{[^\n]*?limited: (\d+)", defs, re.M)}
rar = json.loads(re.search(r"const RARITY = (\[.*?\]);", src).group(1).replace("'", '"'))
ach = json.loads(re.search(r"const ACH_ORDER = (\[.*?\]);", src).group(1).replace("'", '"'))
tiers = json.loads(re.search(r"const TIERS = (\[.*?\]);", src).group(1).replace("'", '"'))
with open('src/lib/rozet.gen.ts', 'a', encoding='utf-8') as f:
    f.write('export const ROZET_NADIR_LIST: string[] = ' + json.dumps(rare) + '; // ismin yanında görünenler; gerisi başarım\n')
    f.write('export const ROZET_NASIL: Record<string, string> = ' + json.dumps(how, ensure_ascii=False) + ';\n')
    f.write('export const ROZET_SINIRLI: Record<string, number> = ' + json.dumps(lim) + ';\n')
    f.write('export const NADIRLIK: [string, string][] = ' + json.dumps(rar, ensure_ascii=False) + ';\n')
    f.write('export const BASARIM_SIRA: string[] = ' + json.dumps(ach) + ';\n')
    f.write('export const BASARIM_AD: Record<string, string> = ' + json.dumps(jsobj('ACH_NAME'), ensure_ascii=False) + ';\n')
    f.write('export const BASARIM_NASIL: Record<string, string> = ' + json.dumps(jsobj('ACH_HOW'), ensure_ascii=False) + ';\n')
    f.write('export const BASARIM_BIRIM: Record<string, string> = ' + json.dumps(jsobj('ACH_UNIT'), ensure_ascii=False) + ';\n')
    f.write('export const KADEME: ([string, string] | null)[] = ' + json.dumps(tiers, ensure_ascii=False) + ';\n')
print(len(out), 'rozet çizimi, sıra:', order, '| başarım:', ach)
