// Sohbet ekranı şeffaf katman olarak açılıyor (Discord gibi kaydırma). Hızlı çift dokunuşta iki sohbet üst üste açılıyor,
// geri çıkınca biri görünmez kalıp bütün dokunuşları yutuyordu ("Mesajlar ekranı bir noktadan sonra çalışmıyor").
// Çözüm: router.push uygulama açılışında bir kez sarılır; 0,8 sn içinde ikinci sohbet açma isteği yok sayılır.
import { router } from 'expo-router';

let patched = false, lastAt = 0;
const isChat = (href: unknown) => typeof href === 'string' ? href.startsWith('/kanal/') : (href as { pathname?: string })?.pathname === '/kanal/[id]';

export function guardChatPush() {
  if (patched) return; patched = true;
  const orig = router.push.bind(router);
  (router as { push: typeof router.push }).push = ((href: Parameters<typeof router.push>[0], opts?: Parameters<typeof router.push>[1]) => {
    if (isChat(href)) { const now = Date.now(); if (now - lastAt < 800) return; lastAt = now; }
    return orig(href, opts);
  }) as typeof router.push;
}

