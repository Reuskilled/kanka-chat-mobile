#!/usr/bin/env python3
# Yılbaşı teması çizimlerini web sürümünden üretir (çelenk, çam, ışık ipi, kar tutamı, kardan adam, yazıyor metinleri).
# Kullanım: python3 scripts/yilbasi-uret.py ../kanka-chat/public/index.html  →  src/lib/yilbasi.gen.ts
import json, os, re, sys, urllib.parse
h = open(sys.argv[1], encoding='utf8').read()
def css(sel):
  m = re.search(r'^\s*' + re.escape(sel) + r' \{.*$', h, re.M)
  assert m, sel
  return [urllib.parse.unquote(x) for x in re.findall(r'url\("data:image/svg\+xml,([^"]+)"\)', m.group(0))]
def temiz(svg, on):  # tırnaklar düz, kimlikler çizime özel (aynı sayfada çakışmasın)
  svg = re.sub(r"='([^']*)'", r'="\1"', svg)
  for i in set(re.findall(r'\bid="([^"]+)"', svg)): svg = svg.replace(f'id="{i}"', f'id="{on}{i}"').replace(f'url(#{i})', f'url(#{on}{i})')
  return svg
logo, = css('.yb .srv.home::after, .yb #auth-form .logo::after')
isik, = css('.yb #head::before')
cam = css('.yb #head::after')
kar = css('.yb #compose::before')
assert len(cam) == 2 and len(kar) == 2
sm = re.search(r"el\.innerHTML = '(<svg viewBox=\"0 0 54 48\".*?</svg>)", h).group(1).replace(' aria-hidden="true"', '').replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ')
kol = re.search(r'<g class="sm-arm">.*?</g>', sm).group(0)
govde = sm.replace(kol, '')
def sil(s, *siniflar):
  for c in siniflar: s = re.sub(r'<g class="%s">(?:<g[^>]*>.*?</g>|<(?!/?g\b)[^>]*>)*</g>|<(?:path|ellipse|circle) class="%s"[^>]*/>' % (c, c), '', s)
  return s
sapka = lambda s, t: re.sub(r'<g class="sm-hat">', f'<g transform="{t}">', s)
sade = lambda s: re.sub(r' class="[^"]*"', '', s)
sakin = sade(sapka(sil(govde, 'sm-eye-w', 'sm-m-o'), 'rotate(-10)'))
panik = sade(sapka(sil(govde, 'sm-eye-n', 'sm-m-n'), 'translate(0,-9) rotate(-26)'))
kolsvg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 54 48">' + sade(kol) + '</svg>'
yaz = {k: json.loads(re.search(r'^const %s = (\[.*?\]);' % k, h, re.M).group(1)) for k in ('YB_TYP_1', 'YB_TYP_N', 'YB_TYP_LONG')}
out = {'YB_CELENK': temiz(logo, 'yl'), 'YB_ISIK': temiz(isik, 'yi'), 'YB_CAM_SOL': temiz(cam[0], 'ya'), 'YB_CAM_SAG': temiz(cam[1], 'yb'),
  'YB_KAR_SOL': temiz(kar[0], 'yk'), 'YB_KAR_SAG': temiz(kar[1], 'yr'), 'YB_ADAM': temiz(sakin, 'ys'), 'YB_ADAM_PANIK': temiz(panik, 'yp'), 'YB_ADAM_KOL': kolsvg}
yol = os.path.join(os.path.dirname(__file__), '..', 'src', 'lib', 'yilbasi.gen.ts')
with open(yol, 'w', encoding='utf8') as f:
  f.write('// scripts/yilbasi-uret.py ile web sürümünden üretildi, elle düzenleme.\n')
  for k, v in out.items(): f.write(f'export const {k} = {json.dumps(v, ensure_ascii=False)};\n')
  for k, v in yaz.items(): f.write(f'export const {k}: string[] = {json.dumps(v, ensure_ascii=False)};\n')
print({k: len(v) for k, v in {**out, **yaz}.items()})
