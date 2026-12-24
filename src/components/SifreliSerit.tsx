import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { C, F } from '@/lib/theme';
import { e2e, eskiAcE2E, showToast, tekrarE2E, unlockE2E, useKanka, yedekleE2E, yenileE2E } from '@/lib/kanka';
import type { Msg } from '@/lib/types';
import { T } from './ui';
import { Icon } from './Icon';
import { Sheet } from './AdminUI';

// Şifreli özel mesajlar bu telefonda açılamıyorsa nedenini ve ne yapılacağını anlatır (web: #e2e-bar, yardim, eskiForm).
type Form = 'eskiYedek' | 'eskiAc' | 'yedek' | null;
let yedekSonra = false; // "Sonra" denince uygulama açık kaldıkça bir daha sorma

function SifreGir({ yer, dugme, busy, onGo }: { yer: string; dugme: string; busy: boolean; onGo: (v: string) => void }) {
  const [v, setV] = useState('');
  return (
    <View style={{ flexDirection: 'row', gap: 8 }}>
      <TextInput value={v} onChangeText={setV} secureTextEntry placeholder={yer} placeholderTextColor={C.faint} accessibilityLabel={yer} autoComplete="current-password" autoCapitalize="none" onSubmitEditing={() => v && onGo(v)}
        style={{ flex: 1, minWidth: 0, height: 42, borderRadius: 12, backgroundColor: C.field, color: C.ink, paddingHorizontal: 12, fontFamily: F.regular, fontSize: 15 }} />
      <Dugme t={busy ? 'Bekle…' : dugme} busy={busy || !v} onPress={() => onGo(v)} />
    </View>
  );
}
function Dugme({ t, onPress, busy, sade }: { t: string; onPress: () => void; busy?: boolean; sade?: boolean }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} disabled={busy} style={{ height: 42, paddingHorizontal: 16, borderRadius: 12, backgroundColor: sade ? C.field : C.accent, alignItems: 'center', justifyContent: 'center', opacity: busy ? 0.6 : 1 }}>
      <T style={{ color: sade ? C.ink : C.onAccent, fontFamily: F.black }}>{t}</T>
    </Pressable>
  );
}

export function SifreliSerit({ id, msgs }: { id: string; msgs: Msg[] }) {
  const locked = useKanka(s => s.e2eLocked), dec = useKanka(s => s.dec), users = useKanka(s => s.users), mesgul = useKanka(s => s.e2eBusy);
  const [busy, setBusy] = useState(false), [err, setErr] = useState<string | null>(null), [form, setForm] = useState<Form>(null), [yardim, setYardim] = useState(false), [pw, setPw] = useState(''), [, tik] = useState(0);
  const ad = (n: string) => users[n]?.displayName || n;
  const bekle = msgs.filter(m => m.enc && 'wait' in (dec[m.id] || {}));
  const kim = bekle.length ? e2e.bekleyen(id, [...new Set(bekle.map(m => (m.enc as any).ep as string))]) : [];
  const isle = async (f: () => ReturnType<typeof unlockE2E>, sonra: () => void) => {
    setBusy(true); setErr(null); const r = await f(); setBusy(false);
    if (r === true) return sonra();
    if (r === 'eski') return setForm('eskiYedek');
    setErr(r === 'yanlis' ? 'Şifre yanlış' : r.error);
  };
  const kapat = () => { setForm(null); setErr(null); setPw(''); };
  const Hata = err ? <T style={{ fontSize: 13, color: C.danger }}>{err}</T> : null;

  let ic = null;
  if (locked && msgs.some(m => !!m.enc)) ic = <>
    <Yazi b="Şifreli mesajların kilitli. " t="Bu telefonda görmek için hesap şifreni bir kez gir." />
    <SifreGir yer="Hesap şifren" dugme="Kilidi aç" busy={busy} onGo={v => { setPw(v); isle(() => unlockE2E(v), () => showToast('Şifreli mesajların açıldı')); }} />
    {!form && Hata}
  </>;
  else if (bekle.length) ic = <>
    <Yazi b="Bazı eski mesajlar henüz açılmadı. " t={kim.length ? `${kim.slice(0, 2).map(ad).join(' ya da ')} Kanka'yı açınca kendiliğinden gelir.` : 'Kanka\'yı daha önce kullandığın cihazda aç, kendiliğinden gelir.'} />
    <Dugme sade t="Nasıl açılır?" onPress={() => setYardim(true)} />
  </>;
  else if (e2e.yedeksiz() && !yedekSonra && msgs.some(m => !!m.enc)) ic = <>
    <Yazi b="Mesajların yedeksiz. " t="Hesap şifreni bir kez gir, başka cihazdan girince de mesajların açılsın." />
    <View style={{ flexDirection: 'row', gap: 8 }}><View style={{ flex: 1 }}><Dugme sade t="Sonra" onPress={() => { yedekSonra = true; tik(x => x + 1); }} /></View><View style={{ flex: 1 }}><Dugme t="Yedekle" onPress={() => setForm('yedek')} /></View></View>
  </>;

  return <>
    {!!ic && !mesgul && <View style={{ marginHorizontal: 10, marginBottom: 6, padding: 12, borderRadius: 14, backgroundColor: 'rgba(61,220,132,0.08)', borderWidth: 1, borderColor: 'rgba(61,220,132,0.25)', gap: 8 }}>{ic}</View>}
    <Sheet open={yardim} onClose={() => setYardim(false)} title="Eski mesajlar neden kapalı?">
      <View style={{ gap: 12, paddingHorizontal: 16, paddingBottom: 16 }}>
        <T style={st}>Özel mesajlar şifreli; açan anahtar bizde değil, sadece cihazlarda durur. Bu telefona anahtar henüz ulaşmadı. Mesajların silinmedi.</T>
        {kim.length > 0 && <T style={st}>• <T style={[st, { color: C.ink, fontFamily: F.heavy }]}>{kim.slice(0, 3).map(ad).join(', ')}</T> {"Kanka'yı açınca anahtar sana kendiliğinden gelir."}</T>}
        <T style={st}>{"• Kanka'yı daha önce kullandığın telefonda, bilgisayarda ya da tarayıcıda aç: mesajlar oradan buraya geçer. O cihazdan çıkış yapma."}</T>
        <T style={st}>• Yeni yazılan mesajlar bundan etkilenmez.</T>
        {e2e.eskiVar() && <Dugme sade t="Eski şifremle aç" onPress={() => { setYardim(false); setTimeout(() => setForm('eskiAc'), 350); }} />}
        <Dugme t="Tekrar dene" onPress={() => { setYardim(false); tekrarE2E(id); }} />
      </View>
    </Sheet>
    <Sheet open={!!form} onClose={kapat} title={form === 'yedek' ? 'Mesajlarını yedekle' : 'Mesajların eski şifrenle kilitli'}>
      <View style={{ gap: 12, paddingHorizontal: 16, paddingBottom: 16 }}>
        <T style={st}>{form === 'yedek' ? 'Mesaj anahtarın hesap şifrenle kilitlenip saklanır; başka cihazdan girdiğinde mesajların açılır. Kanka ekibi anahtarı açamaz.' : `${form === 'eskiYedek' ? 'Şifren doğru, ama mesaj yedeğin önceki şifrenle kilitlenmiş. ' : ''}Hatırlıyorsan önceki şifreni gir, hepsi hemen açılır.`}</T>
        {!!form && <SifreGir key={form} yer={form === 'yedek' ? 'Hesap şifren' : 'Önceki şifren'} dugme={form === 'yedek' ? 'Yedekle' : 'Aç'} busy={busy}
          onGo={v => isle(() => form === 'yedek' ? yedekleE2E(v) : form === 'eskiAc' ? eskiAcE2E(v) : unlockE2E(v, pw), () => { kapat(); showToast(form === 'yedek' ? 'Mesajların yedeklendi' : 'Şifreli mesajların açıldı'); })} />}
        {Hata}
        {form === 'eskiYedek' && <><Dugme sade busy={busy} t="Hatırlamıyorum" onPress={() => isle(() => yenileE2E(pw), () => { kapat(); showToast('Yeni anahtarın hazır'); })} />
          <T style={[st, { fontSize: 12.5 }]}>{"Hatırlamıyorsan yeni anahtar oluşturulur; eski mesajların, yazıştığın kişiler Kanka'yı açtıkça geri gelir."}</T></>}
      </View>
    </Sheet>
  </>;
}
const st = { fontSize: 14, lineHeight: 20, color: C.ink2 } as const;
const Yazi = ({ b, t }: { b: string; t: string }) => (
  <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
    <Icon name="lock" size={18} color={C.online} />
    <T style={{ flex: 1, fontSize: 13, lineHeight: 18, color: C.ink2 }}><T style={{ fontSize: 13, fontFamily: F.black }}>{b}</T>{t}</T>
  </View>
);
