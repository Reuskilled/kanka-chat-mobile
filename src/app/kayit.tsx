import { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View, Linking } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { C, F } from '@/lib/theme';
import { SERVER } from '@/lib/config';
import { ask, register, useKanka } from '@/lib/kanka';
import { Button, ErrorText, Field, IconButton, T } from '@/components/ui';
import { Icon } from '@/components/Icon';

// GG.AA.YYYY -> YYYY-AA-GG (sunucunun beklediği biçim)
function parseDob(s: string): string | null {
  const m = /^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/.exec(s.trim()); if (!m) return null;
  return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
}
function ageOf(iso: string | null) {
  if (!iso) return null; const [y, mo, d] = iso.split('-').map(Number); const n = new Date();
  return n.getFullYear() - y - (n.getMonth() + 1 < mo || (n.getMonth() + 1 === mo && n.getDate() < d) ? 1 : 0);
}

function Check({ on, onToggle, children }: { on: boolean; onToggle: () => void; children: React.ReactNode }) {
  return (
    <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: on }} onPress={onToggle} style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start', paddingVertical: 4 }}>
      <View style={{ width: 24, height: 24, borderRadius: 7, borderWidth: 2, borderColor: on ? C.accent : C.lineStrong, backgroundColor: on ? C.accent : 'transparent', alignItems: 'center', justifyContent: 'center', marginTop: 1 }}>
        {on && <T style={{ color: C.onAccent, fontFamily: F.black, fontSize: 15, lineHeight: 18 }}>✓</T>}
      </View>
      <View style={{ flex: 1 }}>{children}</View>
    </Pressable>
  );
}

export default function Kayit() {
  const { kod: kodQ } = useLocalSearchParams<{ kod?: string }>();
  const [f, setF] = useState({ name: '', email: '', password: '', dob: '', code: typeof kodQ === 'string' ? kodQ.toUpperCase().slice(0, 40) : '' });
  const [terms, setTerms] = useState(false);
  const [veli, setVeli] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<{ text: string; field?: string } | null>(null);
  const up = (k: keyof typeof f) => (v: string) => setF(o => ({ ...o, [k]: v }));
  // Kapalı beta: kalan yer, kodun anında kontrolü, dolunca bekleme listesi (webdeki kayıtla aynı)
  const [beta, setBeta] = useState<{ on?: boolean; full?: boolean; left?: number | null; waiting?: number } | null>(null);
  const [codeRes, setCodeRes] = useState<{ c: string; ok?: boolean; by?: string | null; error?: string } | null>(null);
  const [wait, setWait] = useState<{ open: boolean; email: string; busy?: boolean; err?: string; pos?: number; total?: number; invited?: boolean }>({ open: false, email: '' });
  const connected = useKanka(st => st.connected);
  useEffect(() => { if (connected) ask<typeof beta>('betaInfo').then(r => r && !(r as any).error && setBeta(r)); }, [connected]); // bağlantı kurulunca sor
  const codeSeq = useRef(0);
  useEffect(() => {
    const c = f.code.trim();
    if (c.replace(/^KNK-?/i, '').length < 6) return;
    const my = ++codeSeq.current;
    const t = setTimeout(async () => { const r = await ask<{ ok?: boolean; by?: string | null; error?: string }>('checkCode', c); if (my === codeSeq.current && r) setCodeRes({ c, ...r }); }, 300);
    return () => clearTimeout(t);
  }, [f.code]);
  const codeOk = codeRes && codeRes.c === f.code.trim() ? codeRes : null; // sadece şu an yazılı kodun sonucu
  const joinWait = async () => {
    setWait(w => ({ ...w, busy: true, err: undefined }));
    const r = await ask<{ ok?: boolean; error?: string; pos?: number; total?: number; invited?: boolean }>('waitlist', { email: wait.email.trim(), ref: f.code.trim() || null });
    setWait(w => ({ ...w, busy: false, err: r?.error, ...(r?.ok ? { pos: r.pos, total: r.total, invited: r.invited } : null) }));
  };
  const iso = parseDob(f.dob), age = ageOf(iso);

  const go = async () => {
    if (!iso) return setErr({ text: 'Doğum tarihini GG.AA.YYYY biçiminde yaz.', field: 'dob' });
    setBusy(true); setErr(null);
    const r = await register({ name: f.name.trim(), email: f.email.trim(), password: f.password, dob: iso, terms, veli: age !== null && age < 18 ? veli : undefined, code: f.code.trim() || undefined });
    setBusy(false);
    if (r.error) { setErr({ text: r.error, field: r.field }); if ((r as any).full) setWait(w => ({ ...w, open: true, email: w.email || f.email.trim() })); }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={{ height: 56, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8 }}>
          <IconButton label="Geri" onPress={() => router.back()}><Icon name="back" /></IconButton>
        </View>
        <ScrollView contentContainerStyle={{ padding: 24, paddingTop: 4, gap: 14 }} keyboardShouldPersistTaps="handled">
          <T accessibilityRole="header" style={{ fontFamily: F.black, fontSize: 28 }}>Hesap aç</T>
          <T style={{ color: C.muted, marginTop: -8, marginBottom: 6 }}>Bir dakika sürer, sonra kankalarınla buluş.</T>
          {!!beta?.on && (
            <View style={{ alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, height: 28, borderRadius: 14, backgroundColor: C.accentSoft, marginTop: -4 }}>
              <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: beta.full ? C.danger : C.accent }} />
              <T style={{ fontSize: 12.5, fontFamily: F.heavy, color: C.accent }}>Davetle kayıt{beta.full ? ' · şu an yer yok' : beta.left != null && beta.left < 1000 ? ` · ${beta.left} yer kaldı` : ''}</T>
            </View>
          )}
          {!!beta?.on && <T style={{ color: C.muted, fontSize: 13, marginTop: -4 }}>Kayıt için bir davet kodu ya da bir sunucunun davet linki gerekiyor.{beta.full ? ' Şu an yer yok; bekleme listesine yazılabilirsin.' : ''}</T>}
          {(wait.open || beta?.full) && (
            <View style={{ padding: 14, borderRadius: 14, backgroundColor: C.card, gap: 10 }}>
              <T style={{ fontFamily: F.black, fontSize: 16 }}>Bekleme listesi</T>
              {wait.pos != null || wait.invited ? (
                <T style={{ color: C.ink2 }}>{wait.invited ? 'Davetin gönderildi, e-postana bak ✉️' : `Listedesin! Sıran: ${wait.pos} / ${wait.total}. Yer açılınca e-postayla haber vereceğiz.`}</T>
              ) : <>
                <T style={{ color: C.muted, fontSize: 13.5 }}>Yer açılınca davet kodunu e-postana gönderelim.</T>
                <Field label="E-posta" value={wait.email} onChangeText={v => setWait(w => ({ ...w, email: v }))} autoCapitalize="none" keyboardType="email-address" autoComplete="email" placeholder="ornek@gmail.com" />
                <ErrorText>{wait.err}</ErrorText>
                <Button title="Listeye yazıl" kind="ghost" busy={wait.busy} disabled={!wait.email.trim()} onPress={joinWait} />
              </>}
            </View>
          )}
          <Field label="Kullanıcı adı" value={f.name} onChangeText={up('name')} autoCapitalize="none" autoCorrect={false} autoComplete="username-new" maxLength={20} placeholder="harf, rakam, _ . -" error={err?.field === 'name'} />
          <Field label="E-posta" value={f.email} onChangeText={up('email')} autoCapitalize="none" keyboardType="email-address" autoComplete="email" placeholder="ornek@gmail.com" error={err?.field === 'email'} />
          <Field label="Şifre" value={f.password} onChangeText={up('password')} secureTextEntry autoComplete="new-password" textContentType="newPassword" placeholder="En az 8 karakter" />
          <Field label="Doğum tarihi" value={f.dob} onChangeText={up('dob')} keyboardType="numbers-and-punctuation" placeholder="GG.AA.YYYY" maxLength={10} error={err?.field === 'dob'} />
          {age !== null && age < 15 && <ErrorText>{"Kanka'da hesap açmak için 15 yaşında ya da daha büyük olmalısın."}</ErrorText>}
          <Field label="Davet kodu (varsa)" value={f.code} onChangeText={up('code')} autoCapitalize="characters" placeholder="KNK-…" error={err?.field === 'code'} />
          {!!codeOk && (codeOk.ok
            ? <T style={{ color: C.online, fontSize: 13, fontFamily: F.heavy, marginTop: -8 }}>✓ Kod geçerli{codeOk.by ? ` · ${codeOk.by} seni davet etti` : ''}</T>
            : <ErrorText>{codeOk.error}</ErrorText>)}
          <Check on={terms} onToggle={() => setTerms(v => !v)}>
            <T style={{ color: C.muted, fontSize: 14, lineHeight: 20 }}>
              <T onPress={() => Linking.openURL(SERVER + '/kosullar')} style={{ color: C.accent, fontSize: 14, fontFamily: F.heavy }}>Kullanım Koşulları</T>{"'nı ve "}
              <T onPress={() => Linking.openURL(SERVER + '/gizlilik')} style={{ color: C.accent, fontSize: 14, fontFamily: F.heavy }}>Gizlilik Politikası</T>{"'nı okudum, kabul ediyorum."}
            </T>
          </Check>
          {age !== null && age >= 15 && age < 18 && (
            <Check on={veli} onToggle={() => setVeli(v => !v)}>
              <T style={{ color: C.muted, fontSize: 14, lineHeight: 20 }}>{"18 yaşından küçüğüm; Kanka'yı velimin bilgisi ve izniyle kullanıyorum."}</T>
            </Check>
          )}
          <ErrorText>{err?.text}</ErrorText>
          <Button title="Hesabı aç" onPress={go} busy={busy} disabled={!f.name || !f.email || !f.password || !f.dob || !terms || (age !== null && age < 15)} style={{ marginTop: 6 }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
