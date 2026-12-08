# Emülatörde uygulamayı ekran kaydıyla gezdirir: giriş, sesli oda, bildirim, ekran paylaşımı.
# Her adımda ekran görüntüsü ve arayüz dökümü out/ klasörüne düşer (hata ayıklamak için).
import os, re, subprocess, sys, time, xml.etree.ElementTree as ET
OUT = 'out'; os.makedirs(OUT, exist_ok=True)
PW = os.environ['DEMO_PW']; n = [0]
def sh(*a, check=False): return subprocess.run(['adb', 'shell', *a], capture_output=True, text=True, check=check).stdout
def snap(ad):
    n[0] += 1; p = f'{OUT}/{n[0]:02d}-{ad}'
    with open(p + '.png', 'wb') as f: f.write(subprocess.run(['adb', 'exec-out', 'screencap', '-p'], capture_output=True).stdout)
    sh('uiautomator', 'dump', '/sdcard/ui.xml'); x = subprocess.run(['adb', 'exec-out', 'cat', '/sdcard/ui.xml'], capture_output=True).stdout
    open(p + '.xml', 'wb').write(x); return x
LOG = open(f'{OUT}/surucu-log.txt', 'w', encoding='utf-8')
def log(*a): print(*a); print(*a, file=LOG, flush=True)
def nodes():
    for _ in range(6):
        r = subprocess.run(['adb', 'exec-out', 'uiautomator', 'dump', '/dev/tty'], capture_output=True)
        x = r.stdout; i = x.find(b'<?xml'); j = x.rfind(b'</hierarchy>')
        if i >= 0 and j > i:
            try: ns = list(ET.fromstring(x[i:j + 12]).iter('node'))
            except Exception as e: log('ayrıştırma hatası', e); ns = None
            if ns is not None:
                # emülatör yavaş: "... isn't responding" penceresi çıkarsa Bekle'ye bas
                w = [nd for nd in ns if (nd.get('text') or '') in ('Wait', 'Bekle')]
                if w and any("responding" in (nd.get('text') or '') or 'yanıt vermiyor' in (nd.get('text') or '') for nd in ns):
                    x2, y2 = center(w[0]); sh('input', 'tap', str(x2), str(y2)); log('ANR kapatıldı'); time.sleep(2); continue
                return ns
        else: log('döküm boş', r.returncode, x[:200], r.stderr[:200])
        time.sleep(1)
    return []
def center(nd):
    a, b, c, d = map(int, re.findall(r'\d+', nd.get('bounds'))); return (a + c) // 2, (b + d) // 2
def find(rx, wait=12):
    r = re.compile(rx, re.I); t = time.time()
    while True:
        ns = nodes(); log('bul', rx, len(ns), [x.get('text') for x in ns if x.get('text')][:8])
        for nd in ns:
                if r.search(nd.get('text') or '') or r.search(nd.get('content-desc') or ''): return nd
        if time.time() - t > wait: return None
        time.sleep(1)
def tap(rx, wait=12, must=False):
    nd = find(rx, wait)
    if nd is None:
        log('YOK:', rx); snap('yok-' + re.sub(r'\W+', '_', rx)[:30])
        if must: sys.exit(1)
        return False
    x, y = center(nd); sh('input', 'tap', str(x), str(y)); log('dokun:', rx, x, y); time.sleep(1.2); return True
def kaydir_dokun(rx, kez=8):  # listede aşağı kaydırarak bul
    for _ in range(kez):
        nd = find(rx, 1)
        if nd is not None:
            x, y = center(nd)
            if y < 2050: sh('input', 'tap', str(x), str(y)); log('dokun:', rx, x, y); time.sleep(1.5); return True
        sh('input', 'swipe', '620', '1700', '620', '900', '500'); time.sleep(1.5)
    log('YOK (kaydırarak):', rx); snap('yok-kaydir'); return False
def typ(s):  # emülatör yavaş: harf harf yaz, yoksa kontrollü alanda harfler karışıyor
    for ch in s: sh('input', 'text', ch); time.sleep(0.35)
def izin():  # sistem izin pencereleri
    for _ in range(3):
        if not tap(r'^(Allow|İzin ver|While using the app|Uygulamayı kullanırken)$', 3): break

time.sleep(20); nodes(); sh('am', 'start', '-n', 'com.kanka.chat/.MainActivity'); time.sleep(12); snap('acilis')
if find(r'kullanici_adi|Kullanıcı adı', 5) is None: tap(r'^Giriş yap$', 8)
def alanlar(): return [nd for nd in nodes() if nd.get('class') == 'android.widget.EditText']
def temizle_yaz(nd, metin):
    x, y = center(nd); sh('input', 'tap', str(x), str(y)); time.sleep(1.5)
    sh('input', 'keycombination', '113', '29'); time.sleep(.5); sh('input', 'keyevent', '67'); time.sleep(.8); typ(metin); time.sleep(1)
for deneme in range(4):
    e = alanlar()
    if len(e) < 2:
        if deneme == 0 and find(r'^Giriş yap$', 1) is None: snap('giris-yok'); sys.exit(1)
        time.sleep(3); continue
    temizle_yaz(e[0], 'Deniz')
    e = alanlar()
    if (e[0].get('text') or '') != 'Deniz': log('kullanıcı adı tutmadı:', e[0].get('text')); continue
    temizle_yaz(e[1], PW); snap('girildi'); sh('input', 'keyevent', 'KEYCODE_BACK'); time.sleep(1.5)
    tap(r'^Giriş yap$', 5); time.sleep(10)
    if len(alanlar()) < 2: log('giriş tamam'); break
    log('giriş olmadı, tekrar')
izin(); snap('giris-sonrasi')
for _ in range(3):  # açılıştaki tanıtım/haber pencerelerini kapat
    if not tap(r'^(Tamam|Kapat|Anladım|Atla|Şimdi değil|Sonra)$', 3): break
snap('ana')
# --- Kayıt başlıyor ---
rec = subprocess.Popen(['adb', 'shell', 'screenrecord', '--bit-rate', '8000000', '--time-limit', '170', '/sdcard/demo.mp4']); time.sleep(2)
tap(r'Kanka HQ', 8); time.sleep(1.5); snap('sunucu')
for _ in range(3):
    if not tap(r'^(Tamam|Atla|Kaydet|Devam)$', 2): break
if not kaydir_dokun(r'^Oyun Odası 1$'): sys.exit(1)
time.sleep(2); snap('oda')
tap(r'^(Katıl|Odaya katıl|Bağlan|Gir|Sese katıl|Sesli odaya katıl)$', 6); time.sleep(2); izin(); time.sleep(4); snap('seste')
sh('input', 'keyevent', 'KEYCODE_HOME'); time.sleep(3)
sh('cmd', 'statusbar', 'expand-notifications'); time.sleep(5); snap('bildirim-ses')
sh('cmd', 'statusbar', 'collapse'); time.sleep(1.5)
sh('am', 'start', '-n', 'com.kanka.chat/.MainActivity'); time.sleep(4); snap('geri')
if find(r'Ekranı paylaş', 3) is None: tap(r'Oyun Odası 1|Ses paneli|Seste', 5); time.sleep(2)
tap(r'Ekranı paylaş', 8); time.sleep(3); snap('izin-penceresi')
tap(r'^(Entire screen|Tüm ekran|Ekranın tamamı)$', 4); time.sleep(1)
tap(r'^(Start|Start now|Şimdi başlat|Başlat|Next|İleri)$', 6); time.sleep(1); tap(r'^(Start|Start now|Şimdi başlat|Başlat)$', 3)
time.sleep(4); snap('yayinda')
sh('input', 'keyevent', 'KEYCODE_HOME'); time.sleep(2)
sh('am', 'start', '-a', 'android.settings.SETTINGS'); time.sleep(4)
sh('cmd', 'statusbar', 'expand-notifications'); time.sleep(6); snap('bildirim-yayin')
sh('cmd', 'statusbar', 'collapse'); time.sleep(2)
sh('am', 'start', '-n', 'com.kanka.chat/.MainActivity'); time.sleep(4)
tap(r'Ekran paylaşımını durdur', 5); time.sleep(3); snap('bitti')
sh('pkill', '-INT', 'screenrecord'); time.sleep(4); rec.wait(timeout=20)
subprocess.run(['adb', 'pull', '/sdcard/demo.mp4', f'{OUT}/demo.mp4'])
print('tamam')
