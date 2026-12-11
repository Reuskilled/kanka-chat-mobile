#!/usr/bin/env python3
# Uygulama seslerini üretir (assets/sesler/*.wav). Tanımlar web sürümündeki (kanka-chat/public/index.html: SND ve ZIL) ile aynı.
# Not: [frekans, başlangıç sn, süre sn, dalga, bitiş frekansı, ses]. 'mar' = marimba tınısı.
# Kullanım: python3 scripts/sesler.py
import numpy as np, wave, os
SR = 22050
OUT = os.path.join(os.path.dirname(__file__), '..', 'assets', 'sesler')
SND = {
  'join': [[523, 0, .1], [784, .1, .14]], 'leave': [[784, 0, .1], [523, .1, .14]],
  'mute': [[620, 0, .09, 'triangle', 380]], 'unmute': [[380, 0, .09, 'triangle', 640]],
  'deafen': [[523, 0, .08, 'triangle'], [349, .09, .14, 'triangle']], 'undeafen': [[349, 0, .08, 'triangle'], [523, .09, .14, 'triangle']],
  'live': [[784, 0, .07, 'triangle'], [1047, .07, .07, 'triangle'], [1568, .14, .22, 'triangle']], 'liveEnd': [[1319, 0, .08, 'triangle'], [880, .09, .18, 'triangle']],
  'camOn': [[740, 0, .06], [988, .07, .1]], 'camOff': [[988, 0, .06], [740, .07, .1]],
  'callOk': [[659, 0, .1, 'mar'], [880, .1, .1, 'mar'], [1319, .2, .5, 'mar']], 'callEnd': [[659, 0, .14, 'mar'], [523, .14, .14, 'mar'], [392, .28, .5, 'mar']],
}
ZIL = {
  'kanka': ([[659, 0, .3, 'mar'], [784, .14, .3, 'mar'], [988, .28, .3, 'mar'], [1319, .42, .5, 'mar'], [1175, .74, .3, 'mar'], [988, .88, .7, 'mar']],
            [[523, 0, .5, 'mar', None, .09], [659, .2, .7, 'mar', None, .09]]),
  'pop': ([[880, 0, .09, 'triangle'], [1175, .1, .09, 'triangle'], [880, .2, .09, 'triangle'], [1175, .3, .09, 'triangle'], [1568, .45, .25, 'triangle'], [1319, .75, .3, 'triangle']],
          [[784, 0, .12, 'triangle', None, .07], [988, .16, .25, 'triangle', None, .07]]),
  'retro': ([[f, t, d, 'square', None, .05] for f, t, d in [(1047, 0, .07), (1319, .08, .07), (1568, .16, .07), (2093, .24, .12), (1047, .5, .07), (1319, .58, .07), (1568, .66, .07), (2093, .74, .14)]],
            [[523, 0, .1, 'square', None, .04], [784, .14, .16, 'square', None, .04]]),
  'klasik': ([[740, 0, .18], [880, .2, .18], [740, .5, .18], [880, .7, .18]], [[425, 0, 1, 'sine', None, .07]]),
}
# Mesaj/etiket bildirim sesi (web: BILDIRIM). Uygulama açıkken üstte bildirim kartı çıkınca çalar.
BILDIRIM = {
  'kanka': ([[1047, 0, .4, 'mar', None, .3], [1568, .08, .6, 'mar', None, .3]], [[1047, 0, .3, 'mar', None, .3], [1319, .08, .3, 'mar', None, .3], [1568, .16, .7, 'mar', None, .3]]),
  'damla': ([[800, 0, .22, 'sine', 1700, .6], [1200, .14, .2, 'sine', 2300, .36]], [[700, 0, .2, 'sine', 1500, .6], [1000, .13, .22, 'sine', 2100, .6]]),
  'pop': ([[1175, 0, .2, 'triangle', None, .42], [1568, .08, .32, 'triangle', None, .42]], [[988, 0, .18, 'triangle', None, .4], [1319, .08, .18, 'triangle', None, .4], [1760, .16, .34, 'triangle', None, .4]]),
  'zil': ([[1760, 0, 1, 'mar', None, .3]], [[1760, 0, .6, 'mar', None, .28], [2093, .14, 1, 'mar', None, .28]]),
  'retro': ([[1319, 0, .16, 'square', None, .24], [1976, .07, .26, 'square', None, .24]], [[1047, 0, .14, 'square', None, .22], [1568, .07, .14, 'square', None, .22], [2093, .14, .28, 'square', None, .22]]),
  'sade': ([[880, 0, .08]], [[660, 0, .1], [990, .11, .14]]),
}
def wav(typ, ph):
  if typ == 'square': return np.sign(np.sin(ph))
  if typ == 'triangle': return 2 / np.pi * np.arcsin(np.sin(ph))
  return np.sin(ph)
def render(notes):
  L = max(n[1] + n[2] for n in notes) + .05; out = np.zeros(int(L * SR))
  for n in notes:
    f, t, d = n[0], n[1], n[2]; typ = n[3] if len(n) > 3 else 'sine'; f2 = n[4] if len(n) > 4 else None; vol = n[5] if len(n) > 5 and n[5] else .12
    for r, a, k in ([[1, 1, 1], [3.93, .32, 3.5], [9.2, .1, 8]] if typ == 'mar' else [[1, 1, 1]]):
      dd = d / k; N = int((dd + .02) * SR); x = np.arange(N) / SR
      fr = f * r * ((f2 / f) ** (x / d) if f2 else 1) * np.ones(N)
      w = wav('sine' if typ == 'mar' else typ, 2 * np.pi * np.cumsum(fr) / SR)
      if d > .5 and typ != 'mar': env = np.minimum(1, x / .01) * np.where(x < d - .05, 1, np.exp(np.log(1e-4) * np.clip((x - (d - .05)) / .05, 0, 1)))
      else: env = np.minimum(1, x / (.004 if typ == 'mar' else .01)) * np.exp(np.log(1e-4) * np.clip(x / dd, 0, 1))
      i = int(t * SR); seg = w * env * vol * a; out[i:i + N] += seg[:len(out) - i]
  return out
def save(name, a, g=4.5):
  a = np.clip(a * g, -1, 1)  # telefonda yeterince duyulsun (web'deki ses düzeyinin üstünde)
  with wave.open(os.path.join(OUT, name + '.wav'), 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((a * 32767).astype('<i2').tobytes())
os.makedirs(OUT, exist_ok=True)
for k, v in SND.items(): save(k, render(v))
for k, (ring, out) in ZIL.items(): save('zil-' + k, render(ring)); save('bekle-' + k, render(out))
# bildirim sesleri: tepesi en fazla %90 olacak şekilde (seviye uygulamada ayarlanır), eski Sade sesi web'deki gibi kısık
for k, (m, me) in BILDIRIM.items():
  for t, n in (('msg', m), ('ment', me)):
    a = render(n); save(f'bildirim-{k}-{t}', a, 4.5 if k == 'sade' else min(2.4, .9 / max(1e-6, np.max(np.abs(a)))))
print('ok', len(os.listdir(OUT)))
