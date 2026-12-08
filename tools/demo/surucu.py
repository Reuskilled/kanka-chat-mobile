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
def nodes():
    sh('uiautomator', 'dump', '/sdcard/ui.xml'); x = subprocess.run(['adb', 'exec-out', 'cat', '/sdcard/ui.xml'], capture_output=True).stdout
    try: return list(ET.fromstring(x).iter('node'))
    except Exception: return []
def center(nd):
    a, b, c, d = map(int, re.findall(r'\d+', nd.get('bounds'))); return (a + c) // 2, (b + d) // 2
def find(rx, wait=12):
    r = re.compile(rx, re.I); t = time.time()
    while time.time() - t < wait:
        for nd in nodes():
            if r.search(nd.get('text') or '') or r.search(nd.get('content-desc') or ''): return nd
        time.sleep(1)
    return None
def tap(rx, wait=12, must=False):
    nd = find(rx, wait)
    if not nd:
        print('YOK:', rx); snap('yok-' + re.sub(r'\W+', '_', rx)[:30])
        if must: sys.exit(1)
        return False
    x, y = center(nd); sh('input', 'tap', str(x), str(y)); print('dokun:', rx, x, y); time.sleep(1.2); return True
def typ(s): sh('input', 'text', s.replace(' ', '%s'))
def izin():  # sistem izin pencereleri
    for _ in range(3):
        if not tap(r'^(Allow|İzin ver|While using the app|Uygulamayı kullanırken)$', 3): break

sh('am', 'start', '-n', 'com.kanka.chat/.MainActivity'); time.sleep(12); snap('acilis')
if find(r'kullanici_adi|Kullanıcı adı', 5) is None: tap(r'^Giriş yap$', 8)
f = find(r'kullanici_adi|Kullanıcı adı', 15)
if not f: snap('giris-yok'); sys.exit(1)
x, y = center(f); sh('input', 'tap', str(x), str(y)); typ('Deniz'); time.sleep(.5)
f = find(r'••••|^Şifre$', 5); x, y = center(f); sh('input', 'tap', str(x), str(y)); typ(PW); sh('input', 'keyevent', '66'); time.sleep(6)
izin(); snap('giris-sonrasi')
for _ in range(3):  # açılıştaki tanıtım/haber pencerelerini kapat
    if not tap(r'^(Tamam|Kapat|Anladım|Atla|Şimdi değil|Sonra)$', 3): break
snap('ana')
# --- Kayıt başlıyor ---
rec = subprocess.Popen(['adb', 'shell', 'screenrecord', '--bit-rate', '8000000', '--time-limit', '170', '/sdcard/demo.mp4']); time.sleep(2)
tap(r'Kanka HQ', 8); time.sleep(1.5); snap('sunucu')
for _ in range(3):
    if not tap(r'^(Tamam|Atla|Kaydet|Devam)$', 2): break
tap(r'^Sohbet$', 8, must=True); time.sleep(2); snap('oda')
tap(r'^(Katıl|Odaya katıl|Bağlan|Gir|Sese katıl|Sesli odaya katıl)$', 6); time.sleep(2); izin(); time.sleep(4); snap('seste')
sh('input', 'keyevent', 'KEYCODE_HOME'); time.sleep(3)
sh('cmd', 'statusbar', 'expand-notifications'); time.sleep(5); snap('bildirim-ses')
sh('cmd', 'statusbar', 'collapse'); time.sleep(1.5)
sh('am', 'start', '-n', 'com.kanka.chat/.MainActivity'); time.sleep(4); snap('geri')
if not find(r'Ekranı paylaş', 3): tap(r'Sohbet|Ses paneli|Seste', 5); time.sleep(2)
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
