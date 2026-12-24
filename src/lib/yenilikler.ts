// "Neler yeni" paneli. Yeni sürümde kullanıcıya gösterilecek değişikliği EN ÜSTE ekle, id'yi bir artır.
// Güncellemeden sonra uygulama ilk açıldığında, görülmemiş kayıtlar bir kez gösterilir. İlk kurulumda gösterilmez.
import { getItem, setItem } from './storage';

export type Yenilik = { id: number; tarih: string; baslik: string; maddeler: string[] };

export const YENILIKLER: Yenilik[] = [
  { id: 23, tarih: '24 Aralık 2026', baslik: 'Videolar sohbetin içinde', maddeler: [
    'Gönderilen videolar artık dosya olarak değil, kapak resmiyle görünüyor; dokun, sohbetin içinde oynasın',
    'Tam ekran yapabilirsin; sesli odadayken açsan da konuşman kesilmez',
    'Maç kartları, doğum günü kutlaması ve arama kayıtları (süre, cevapsız, geri ara) artık telefonda da tam görünüyor',
    'Takım ilanı ve sesli oda linkleri sohbette kart olarak çıkıyor',
    'Şifreli özel mesajlar: şifreni değiştirsen de açılıyor; açılmayan mesajın nedenini ve çözümünü sohbette görüyorsun',
  ] },
  { id: 22, tarih: '20 Aralık 2026', baslik: 'Davet et, XP kazan', maddeler: [
    'Sunucunun davet linki artık sana özel.',
    'Seninle Kanka\'ya gelen her yeni kanka Seviye 5 olunca sana +50 XP.',
  ] },
  { id: 21, tarih: '20 Aralık 2026', baslik: '@burada etiketi', maddeler: [
    '@burada (ya da @here): sadece o an çevrimiçi olanlara bildirim gider; @herkes ise herkese',
    'Kullanmak için @herkes izni gerekir; yazarken @ deyince öneride çıkar',
  ] },
  { id: 20, tarih: '16 Aralık 2026', baslik: 'Takım Bul telefonda', maddeler: [
    'Mesajlar sekmesinin en üstünde Takım Bul: ilan ver, tek dokunuşla takıma katıl',
    'Takım dolunca herkese "Hazır mısın?" sorulur; herkes hazırsa takımın araması kendiliğinden başlar',
    'Takım alarmı: seçtiğin oyunda (istersen rank ile) ilan açılınca bildirim gelir',
    'Birlikte oynadıklarına 👍 "iyi takım arkadaşı" oyu; 3 kez birlikte oynayan grup ekip olur (ad ve logo)',
  ] },
  { id: 19, tarih: '13 Aralık 2026', baslik: 'Kanka Kart yenilendi', maddeler: [
    'Kartların yeni görünümü: koyu kart, neon çerçeve',
    'Renkler artık Mercan ●, Asit ▲, Turkuaz ◆ ve Mor ■; köşedeki işaret sayesinde renkleri ayırt etmesi zor olanlar da rahat oynar',
  ] },
  { id: 18, tarih: '12 Aralık 2026', baslik: 'Mesaj yazı tipi (Spark)', maddeler: [
    'Bir kez seç, bütün mesajların o yazı tipiyle görünsün: Sen › Market › Yazı tipi',
    '14 yazı tipi: El yazısı, İmza, Kalem, Retro, Poster, Çizgi roman ve dahası; Türkçe harflerin hepsi düzgün',
    'Kalın / italik renkli yazının içinde artık rengini koruyor',
  ] },
  { id: 17, tarih: '12 Aralık 2026', baslik: 'Bildirim sesi', maddeler: [
    'Uygulama açıkken özel mesaj ya da etiket gelince artık ses çalıyor',
    'Sesi seç: Kanka, Damla, Pop, Çan, Retro; seviyesi Kısık / Orta / Yüksek (Sen → Bildirimler)',
  ] },
  { id: 16, tarih: '9 Aralık 2026', baslik: 'Emoji ve ses', maddeler: [
    'Emoji favorileri: bir emojiye basılı tut, favorilerine eklensin (webdekiyle aynı liste)',
    'Ten rengi seçimi: el ve insan emojilerinde',
    'Seste yetkili susturması kırmızı, kendi kapattığın sade görünüyor; yetkililer sunucuda sağırlaştırabiliyor',
  ] },
  { id: 15, tarih: '9 Aralık 2026', baslik: 'Mesajlarda yenilikler', maddeler: [
    'Kaydet ve Bana hatırlat: mesaja basılı tut; zamanı gelince bildirim gelir (Sen → Kaydedilenler)',
    'Davet linkleri kart olarak: tek dokunuşla sunucuya katıl',
    'YouTube ve site bağlantılarının önizlemesi',
    'Kod bloğu, alıntı, liste ve başlık biçimleri telefonda da düzgün görünüyor',
    'Yanıttaki alıntıya dokununca asıl mesaja gider',
    'Sohbetten çıkıp dönünce yarım kalan mesajın yerinde durur',
  ] },
  { id: 14, tarih: '9 Aralık 2026', baslik: 'Etiketleme', maddeler: [
    'Mesaj yazarken @ yaz: kişi, rol ve @herkes önerileri çıkar, dokununca etiketlenir',
    'Ada ya da kullanıcı adına göre arar, çevrimiçi olanlar önce gelir',
  ] },
  { id: 13, tarih: '7 Aralık 2026', baslik: 'Uzun bas, kaydet · daha sağlam ses', maddeler: [
    'Mesaja ya da resme uzun bas: fotoğrafı ve videoyu galerine kaydet, dosyayı indir, paylaş',
    'Favori GIF\'ler: GIF panelinde yıldıza bas ya da sohbetteki GIF\'e uzun bas; Favoriler sekmesinde durur, bilgisayarla aynı',
    'iPhone\'da seste bir ses çaldıktan sonra mikrofonun ya da hoparlörün susması düzeltildi',
    'Bağlantı takılırsa ses kendiliğinden toparlanır; gerekirse odaya sessizce yeniden girer',
    'Seste Bluetooth ya da kablolu kulaklık bağlıysa ses artık kulaklıktan gelir; çıkarınca hoparlöre döner',
    'Seste hoparlör düğmesine bas: Bluetooth, kulaklık, hoparlör ya da telefon gibi kulağa (ahize) seç',
    'Profil kartı yukarı çekince tam ekran olur, aşağı çekince kapanır; bütün alttan açılan pencereler içerikten tutup aşağı çekince kapanır',
  ] },
  { id: 12, tarih: '7 Aralık 2026', baslik: 'Kaydırarak kullan', maddeler: [
    'Sohbette sola kaydır: sunucuda üye listesi, özel mesajda profil, grupta grup bilgisi açılır; sağa kaydırınca kapanır',
    'Mesajlar ve oda listesinde okunmamış sohbeti sağa kaydır: okundu',
    'Resme bakarken aşağı kaydır: kapanır',
    'Ses ekranını aşağı kaydır: küçülür, seste kalırsın',
  ] },
  { id: 11, tarih: '6 Aralık 2026', baslik: 'Karşılama satırı ve Birlikte dinliyor', maddeler: [
    'Sunucuya biri katılınca sohbete kısa bir karşılama satırı düşer, "👋 Selam ver" ile karşılayabilirsin',
    'Sunucu sahipleri: Sunucu ayarları › Genel › Sistem mesajları',
    'Seste birlikte dinlediğin şarkı durumunda görünür; Sen › Etkinlik › Birlikte dinle ile kapatılır',
    'Seste susturulan yetkili, mikrofona basınca kendi susturmasını kaldırabilir',
  ] },
  { id: 10, tarih: '6 Aralık 2026', baslik: 'Yayını yan çevirerek izle', maddeler: [
    'Yayına ya da kameraya dokunup büyüt, telefonu yan çevir: görüntü tüm ekranı kaplar',
    'Otomatik döndürme kapalıysa üstteki "Yan çevir" düğmesi ekranı yatay yapar',
    'Kontroller dokununca görünür, birkaç saniye sonra kaybolur',
  ] },
  { id: 9, tarih: '5 Aralık 2026', baslik: 'Mesaj istekleri ve gizlilik', maddeler: [
    'Arkadaşın olmayanların mesajları artık "Mesaj istekleri"ne düşer, bildirim gelmez',
    'İsteği kabul et, sil, engelle ya da şikayet et; resimler sen dokunana kadar bulanık',
    'Sen → Gizlilik ve güvenlik: kim mesaj atabilir, kim arkadaşlık isteği gönderebilir',
    'Kim seni gruba ekleyebilir, kim arayabilir, sen seç',
  ] },
  { id: 8, tarih: '5 Aralık 2026', baslik: 'Etkinlik gizliliği', maddeler: [
    'Sen → Etkinlik: oynadığın oyun ve dinlediğin şarkı kime görünsün, sen seç',
    'Sadece arkadaşlarım seçeneği',
    'Oyun ayrıntılarını, süreyi ya da müziği ayrı ayrı gizle',
    'Gizli oyunlar: seçtiğin oyunları oynarken hiçbir şey görünmez',
  ] },
  { id: 7, tarih: '5 Aralık 2026', baslik: 'Masaüstündeki gibi', maddeler: [
    'Oda adlarında renk, yazı tipi, renk geçişi ve oda simgesi artık telefonda da görünür',
    'Sunucu etiketleri masaüstündeki gibi: piksel simgeler, neon ve çift renk stilleri, parıltı efektleri',
    'Sohbette kendi adına dokununca profilin açılır',
    'Sen sekmesinde "Şu an" kartı: oynadığın oyun ve dinlediğin şarkı',
    'Oyun kartında ayrıntılar: şampiyon, mod, derece, KDA',
  ] },
  { id: 6, tarih: '4 Aralık 2026', baslik: 'Spotify bağlantısı ve kolaylıklar', maddeler: [
    'Sen → Bağlantılar: Spotify’ı bağla, telefonda dinlediğin şarkı profilinde görünsün',
    'Profillerde "Şu an" kartı: dinlenen şarkı ve oynanan oyun',
    'Sohbette yukarı çıkınca "en alta in" tuşu, o sırada gelen yeni mesajları sayar',
    'Profil ve alttan açılan bütün pencereler aşağı kaydırınca kapanır',
    'Alt menü Instagram gibi: parmağını menüde sağa sola kaydır, bırakınca o sekmeye geç',
    'Rozetler ve Başarımlar ayrıldı; rozete dokununca kaç kişide olduğu ve kimlerde olduğu görünür',
  ] },
  { id: 5, tarih: '4 Aralık 2026', baslik: 'Kaydırarak gezin', maddeler: [
    'Sohbette sağa kaydır: oda listesine dön (parmağını takip eder)',
    'Oda ya da mesaj listesinde sola kaydır: en son sohbetine geri dön',
    'Yanıtlamak için mesajı artık sola kaydır',
    'Bot kartlarında @kişi ve #oda etiketleri tıklanabilir, mesajlarda #oda bağlantısı',
    'Kayıtlı tüm hesaplarının bildirimleri gelir, basınca o hesaba geçer',
  ] },
  { id: 4, tarih: '4 Aralık 2026', baslik: 'Oda ayarları ve izinler telefonda', maddeler: [
    'Odaya kimin girebileceğini, görebileceğini ve yazabileceğini telefondan seçebilirsin',
    'Rol ve kişi bazında ayrıntılı izinler (✕ / varsayılan / ✓)',
    'Kategori izinleri ve "kategoriyle eşitle"',
    'Ses odalarında kişi sınırı ve ses kalitesi, odayı çoğaltma',
    'iPhone’dan ekran paylaşımı (sesli odada Ekran düğmesi)',
    'Hesap değiştirme: Sen → Hesap değiştir (5 hesaba kadar)',
    'Güncellemeden sonra bu "Neler yeni" paneli',
  ] },
  { id: 3, tarih: '2 Aralık 2026', baslik: 'Profil, rozetler ve kolaylıklar', maddeler: [
    'Profil kartı masaüstündeki gibi: afiş, rozetler, roller, bağlantılar',
    'Hareketli rozetler, rol simgeleri',
    'Telefondan girenlerin yanında telefon simgesi',
    'Ses odasına girmeden önce onay',
  ] },
  { id: 2, tarih: '1 Aralık 2026', baslik: 'Bildirim ve ses', maddeler: [
    'Uygulama içi bildirim şeridi, grup bildirimleri tek satırda',
    'Bas-konuş, arka planda Sustur / Ayrıl kısayolları',
    'iPhone’da WhatsApp gibi tam ekran arama',
  ] },
  { id: 1, tarih: '30 Kasım 2026', baslik: 'Sohbet', maddeler: [
    'Sağa kaydırarak yanıtla, sola kaydırınca üyeler',
    'Enter ile gönder, emoji ve GIF seçici',
    'Sabitlenen mesajlar, mesaj düzenleme, okunmamış işaretleri',
  ] },
];

const KEY = 'kanka-yenilik';
// Bu panelden önceki sürümü kullananlarda kayıt yok; cihaz kimliği açılışta zaten varsa güncelleme say.
const eskiKurulum = getItem('kanka-cihaz').then(v => !!v);

// Gösterilecek kayıtlar (boşsa panel açılmaz). İlk kurulumda hepsini görülmüş say.
export async function yeniGelenler(): Promise<Yenilik[]> {
  const top = YENILIKLER[0]?.id || 0;
  const raw = await getItem(KEY);
  if (raw == null) { await setItem(KEY, String(top)); return (await eskiKurulum) ? YENILIKLER.slice(0, 1) : []; }
  const seen = Number(raw) || 0;
  return YENILIKLER.filter(y => y.id > seen).slice(0, 3);
}

export const gordum = () => setItem(KEY, String(YENILIKLER[0]?.id || 0));
