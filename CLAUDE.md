# Kanka Chat telefon uygulaması: Claude için devir notu

Genel proje bilgisi, kullanıcıyla çalışma kuralları ve bekleyen işler **`Reuskilled/kanka-chat` reposundaki `CLAUDE.md`'de**; önce onu oku. Bu dosya sadece telefon uygulamasına özel olanları anlatır.
Son güncelleme: 27 Kasım 2026.

## Yapı
- Expo SDK 58, React Native 0.88, Expo Router, TypeScript. Ekranlar `src/app/`, ortak kod `src/lib/`, bileşenler `src/components/`.
- Sunucuyla Socket.IO; durum `src/lib/kanka.ts` (`useKanka`). Sunucu yönetimi ekranları `src/app/sunucu/[id]/` (`AdminUI.tsx` bileşenleriyle).
- Platforma özel dosyalar: `play.ts` / `play.ios.ts` / `play.web.ts`, `files.ts` / `files.web.ts`, `rtc.ts` / `rtc.web.ts`, `VideoView(.web).tsx`.
- Önemli kütüphaneler: react-native-webrtc, InCallManager, notifee (sadece Android), expo-audio, expo-file-system, expo-iap.

## Kontroller
```bash
npx tsc --noEmit
EXPO_OFFLINE=1 npx expo lint          # 7 uyarı, 0 hata normal
# Web önizlemesiyle test (yerel sunucu 3313'te açıkken):
EXPO_PUBLIC_KANKA_URL=http://localhost:3313 npx expo export --platform web --output-dir /tmp/kmweb
npx serve -s /tmp/kmweb -l 8099
```

## Derleme ve yayın (GitHub Actions)
- **Android** (`android.yml`): Her push'ta çalışır. `versionCode = 100 + run_number`, sürüm `2.0.0.<run>`. APK (arm64) ve AAB'yi `android-v<sürüm>` release'ine koyar. Sırlar tanımlı değilse test anahtarıyla imzalar; Play bunu kabul etmez.
- **Çökme testi** (`cokme.yml`): Her başarılı Android derlemesinden sonra AAB'den APK üretir, emülatörde açar, 25 saniye ayakta mı diye bakar; çökerse iş kırmızı olur. Elle de tetiklenebilir.
- **iOS** (`ios.yml`): macOS'ta Xcode 26.6. Sır yoksa imzasız simülatör derlemesi. Sırlar varsa imzalı IPA ve TestFlight. `buildNumber = 100 + run_number`. **29 Kasım 2026:** 9 sırrın hepsi GitHub'da (Android 4 + iOS 5: `APPLE_TEAM_ID` 4F8BWKN3W4, `ASC_KEY_ID`, `ASC_ISSUER_ID`, `ASC_KEY`, `IOS_DIST_KEY`). Bundle `com.kanka.chat` Apple'da kayıtlı, App Store Connect'te "Kanka Chat" uygulaması açık, API anahtarı "Kanka CI" (Admin). Şifreleme beyanı `false` (kullanıcı onayıyla): sadece standart protokoller (HTTPS/TLS, WebRTC DTLS-SRTP). `true` iken Apple onaylı uyumluluk kodu istedi, yükleme 90592 ile düştü.
- **Yükleme anahtarı (28 Kasım 2026):** Play'e kayıtlı eski anahtar (SHA1 `2F:24:AB:B4:…:85:3A`) kayboldu. Kullanıcının elindeki `kanka-yukleme.jks` (alias `kanka`, SHA1 `7E:10:3F:9F:14:4A:80:69:B9:AB:FB:98:0D:D6:06:4E:03:24:7A:93`) için Play'de yükleme anahtarı sıfırlama istendi. Onaydan sonra resmi anahtar bu. **Her imzadan önce parmak izini Play'in beklediğiyle karşılaştır.** Anahtarın kopyasını silmeden önce kullanıcıda yedeği olduğundan emin ol. Hedef: değerler GitHub sırlarında, imzalamayı CI yapsın. Play'deki son sürüm 2.0.0.20; 2.0.0.37 bu anahtarla imzalı, onay bekliyor.

## Bilinen tuzaklar
- **R8 sınıf siliyor:** `plugins/with-proguard.js` keep kuralları içeriyor (webrtc, InCallManager, Room/WorkManager). WorkManager kuralı yokken 2.0.0.17 telefonda açılışta çöktü. Yeni yerel kütüphane eklersen çökme testine bak.
- **iOS bildirim verisi:** `content.data` yerine `trigger.payload` içinde gelir.
- **Web önizlemesi:** RN-web'de `Alert` çalışmıyor; `webAlert.web.ts` onu `confirm`/`alert`'e çeviriyor.
- **Telefona özel parçalar:** Paylaşım menüsü `expo-sharing` ile (`src/app/expo-sharing.tsx`, sadece Android; iOS share extension app group ister). Linkler `src/app/+native-intent.tsx`'te yönlenir. Android'de kankahq.com linklerinin doğrudan uygulamada açılması için sunucuda `ANDROID_SHA256` ortam değişkenine Play uygulama imzalama anahtarının SHA-256'sı girilmeli (assetlinks.json). Biyometrik kilit `src/lib/lock.ts`. Android widget'ı `src/widget/` (giriş noktası `index.js` arka plan görevini kaydeder).
- **Görünüm kataloğu (çerçeve, efekt, isim afişi) webden üretilir:** `python3 scripts/kozmetik-uret.py ../kanka-chat/public/index.html` → `src/lib/kozmetik.gen.ts`. Webde Market'e yeni öğe eklenince bu betiği çalıştır; `.gen.ts`'i elle düzenleme. Çizim `src/components/Kozmetik.tsx` (Avatar çerçeveyi kendisi çizer, `frame={false}` ile kapanır). Sunucu "yakında" öğelerini sadece pisago'ya gösterir; başkasında görünmemesi hata değil.
- **Rozet çizimleri webden üretilir:** `python3 scripts/rozet-uret.py ../kanka-chat/public/index.html` → `src/lib/rozet.gen.ts` (`Medal` bileşeni çizer; nadirlik, nasıl kazanılır, Başarım adları/kademeleri de oradan). Webde rozet eklenince çalıştır. İsmin yanında sadece `ROZET_NADIR_LIST` (web `RARE_B`); kolay kazanılanlar profilde Başarımlar bölümünde (`u.ach`). Dokununca `RozetSayfasi.tsx` (sunucu `badgeStats`).
- **Etiket simgeleri webden üretilir:** `node scripts/etiket-uret.mjs ../kanka-chat/public/index.html` → `src/lib/etiket.gen.ts` (`TAG_PX` piksel simgeler, `TAG_DUO`). Webde `TAG_PX_SPRITES`'a simge eklenince çalıştır. Çizim `src/components/TagChip.tsx` (`TagView`, `UserTag`: stil soft/neon/duo, efekt shimmer/pulse/bounce).
- **Oda adı stili:** `src/components/OdaAdi.tsx` (`odaStili`, `OdaAdi`, `OdaSimgesi`); sunucunun `perks`'ine (`chColor`, `chFont`, `chGrad`, `chIcon`) bakar, çizimi `StilliIsim` yapar.
- **Emoji listesi webden üretilir:** `python3 scripts/emoji-uret.py ../kanka-chat/public/index.html` → `src/lib/emoji.gen.ts` (elle düzenleme).
- **iPhone arama ekranı:** `modules/kanka-call` (Swift, CallKit + PushKit VoIP), JS tarafı `src/lib/callkit.ts`. Sunucu iOS'a aramayı VoIP jetonuna gönderir; her VoIP bildirimi CallKit'e bildirilmek zorunda (Apple kuralı).
- **Telefonda bilerek olmayan web özellikleri (2 Aralık 2026 karşılaştırması):** site yönetimi (admin*), geliştirici portalı (app*/dev*), masaüstü aktivite paylaşımı (matchShare), web push (pushSub/pushKey), tagCfgSet, serverBadge.
- **Neler yeni paneli:** Kullanıcıya görünen bir özellik çıkınca `src/lib/yenilikler.ts`'te listenin EN ÜSTÜNE yeni kayıt ekle (id bir artar). Güncellemeden sonra bir kez açılır; Profil → Neler yeni'de tamamı durur.
- **Oda/kategori ayarları:** `src/app/sunucu/[id]/oda.tsx` (`?cid=` ya da `?kat=`), izin bileşenleri `src/components/PermEditor.tsx` (sunucunun `channelSave`/`catSave` `perms` biçimi).
- **iPhone ekran paylaşımı (4 Aralık 2026):** ReplayKit yayın eklentisi `KankaYayin` (`com.kanka.chat.broadcast`), kaynaklar `plugins/yayin/*.swift`, hedefi `plugins/with-ios-broadcast.js` ekler. Kareler App Group `group.com.kanka.chat` klasöründeki `rtc_SSFD` soketinden react-native-webrtc'nin `ScreenCapturer`'ına gider (JPEG + HTTP başlıkları). Uygulama ↔ eklenti Darwin bildirimleri: `kanka.yayin.basladi/bitti/durdur` (`modules/kanka-call/ios/KankaYayinBridge.swift`, JS `src/lib/yayin.ts`, picker `src/components/YayinPicker.tsx`). **App Store Connect API App Group atayamıyor:** developer.apple.com'da grup iki kimliğe elle atanmalı. `scripts/ios-imza.mjs` profillerde grubu bulamazsa CI `KANKA_IOS_YAYIN=0` ile eklentisiz derler (uyarı yazar); uygulama `yayinVar()` false ise Ekran düğmesini iPhone'da göstermez. Eklenti 50 MB bellek sınırında: kareler 0,5 ölçek.
- **Kaydırma (Discord gibi):** iPhone'da `kanal/[id]` sistemin sayfa geçişiyle açılır (`fullScreenGestureEnabled`: ekranın her yerinden sağa kaydırınca alttaki liste görünür). Android'de şeffaf katman (`transparentModal`) + kendi kayma animasyonu ve geri hareketi (Android geri tuşu da kayar). **iPhone'da şeffaf katmana geri dönme:** takılı kalan görünmez katman bütün dokunuşları yutuyordu (4 Aralık 2026, "dokunmalar tepki vermiyor"). Hızlı çift dokunuşta iki sohbet açılmasın diye `router.push` `src/lib/nav.ts`'te sarılı. Listede sola kaydırma son sohbete döner (`src/lib/kaydir.ts`). Mesaj yanıtlama sola kaydırma (`Message.tsx` `SwipeReply`).
- **Bağlantılar (4 Aralık 2026):** `src/app/baglantilar.tsx`. Spotify Şubat 2026'dan beri geliştirici uygulamalarını 5 kullanıcıyla sınırlıyor (genişletme 250 bin aylık kullanıcı ister), bu yüzden dinleme durumu Last.fm'den okunur (üye Spotify'ı Last.fm'e bağlar, kullanıcı adını bize yazar). Sunucu olayları `connGet` / `connSet {svc:'lastfm', user|null|show}`. Profilde "Şu an" kartı `UserSheet.tsx` `Etkinlik`. Bütün alttan pencereler (`AdminUI` `Sheet`) aşağı kaydırınca kapanır.
- **Etkinlik gizliliği (5 Aralık 2026):** `src/app/etkinlik.tsx` (Sen → Etkinlik). Sunucu `actCfgGet`/`actCfgSet` (`on, game, music, detail, time, kim: herkes|arkadas, gizli[]`). Sadece arkadaşlar seçiliyse herkese açık listede `activities: null, aktArk: true` gelir; `kanka.ts` `aktCache` + `privProfiles` ile kendin ve arkadaşların için doldurur.
- **Mesaj istekleri ve gizlilik (5 Aralık 2026):** `dms` içinde `req` (bana gelen istek) ve `bekliyor` (benim gönderdiğim) işaretli gelir; Mesajlar listesi `req`'leri göstermez, üstte "Mesaj istekleri" satırı → `src/app/istekler.tsx`. Sohbette istekse yazma kutusu yerine `IstekKart` (kabul / sil / engelle / şikayet), gönderen tarafta `IstekNotu`. Bulanık resim `ImageViewer` `Bulanik` context'i (`privCfg.bulanik`). Ayarlar `src/app/gizlilik.tsx` (`privCfgGet/Set`, `state.privCfg`). Liste seçicilerinde `filter` yapma, `useMemo` kullan (yoksa React #185 sonsuz döngü).
- **Alt menü (4 Aralık 2026):** `src/components/KankaTabBar.tsx` (Expo Router `tabBar`): kayan vurgu, menüde yatay sürükleyince vurgu parmağı izler, `expo-haptics` ile her sekmede titreşim, bırakınca o sekme. Yüksekliği `TAB_H` (VoiceBar buna göre).
- **Henüz yapılmadı:** CallKit ve ekran paylaşımı TestFlight'ta cihaz testi bekliyor.
