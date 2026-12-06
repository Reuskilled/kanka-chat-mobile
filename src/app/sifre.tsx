// Şifremi unuttum: kullanıcı adı ya da e-posta → sıfırlama maili. Maildeki link (kankahq.com/login?sifirla=…) uygulamayı
// buraya t parametresiyle açar: yeni şifre belirlenir ve doğrudan giriş yapılır.
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { C, F } from '@/lib/theme';
import { forgotPassword, checkReset, resetPassword, useKanka } from '@/lib/kanka';
import { Button, ErrorText, Field, IconButton, T } from '@/components/ui';
import { Icon } from '@/components/Icon';

export default function Sifre() {
  const { t } = useLocalSearchParams<{ t?: string }>();
  const [who, setWho] = useState('');
  const [sent, setSent] = useState(false);
  const [wait, setWait] = useState(0);
  const [name, setName] = useState<string | null>(null);
  const [p1, setP1] = useState('');
  const [p2, setP2] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [bad, setBad] = useState(false);

  const connected = useKanka(st => st.connected); // link uygulamayı açtığında bağlantı henüz kurulmamış olabilir
  useEffect(() => { if (t && connected) checkReset(String(t)).then(r => { if (r.error) { setErr(r.error); setBad(true); } else setName(r.name || null); }); }, [t, connected]);
  useEffect(() => { if (wait <= 0) return; const x = setTimeout(() => setWait(w => w - 1), 1000); return () => clearTimeout(x); }, [wait]);

  const send = async () => {
    if (!who.trim()) return setErr('Kullanıcı adını ya da e-postanı yaz.');
    setBusy(true); setErr(null);
    const r = await forgotPassword(who.trim());
    setBusy(false);
    if (r.error) return setErr(r.error);
    setSent(true); setWait(60);
  };
  const save = async () => {
    if (p1.length < 8) return setErr('Şifre en az 8 karakter olmalı.');
    if (p1 !== p2) return setErr('İki şifre aynı değil.');
    setBusy(true); setErr(null);
    const r = await resetPassword(String(t), p1);
    setBusy(false);
    if (r.error) setErr(r.error); else router.replace('/'); // başarılıysa o hesapla giriş yapıldı
  };

  const reset = !!t && !bad;
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={{ height: 56, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8 }}>
          <IconButton label="Geri" onPress={() => (router.canGoBack() ? router.back() : router.replace('/giris'))}><Icon name="back" /></IconButton>
        </View>
        <ScrollView contentContainerStyle={{ padding: 24, paddingTop: 4, gap: 14 }} keyboardShouldPersistTaps="handled">
          <T accessibilityRole="header" style={{ fontFamily: F.black, fontSize: 28 }}>{reset ? 'Yeni şifre' : 'Şifremi unuttum'}</T>
          {reset ? (
            <>
              <T style={{ color: C.muted, marginTop: -8, marginBottom: 6 }}>{name ? <>Hesap: <T style={{ color: C.ink, fontFamily: F.heavy }}>{name}</T></> : 'Link kontrol ediliyor…'}</T>
              <Field label="Yeni şifre" value={p1} onChangeText={setP1} secureTextEntry autoComplete="new-password" textContentType="newPassword" placeholder="En az 8 karakter" />
              <Field label="Yeni şifre (tekrar)" value={p2} onChangeText={setP2} secureTextEntry autoComplete="new-password" textContentType="newPassword" returnKeyType="go" onSubmitEditing={save} />
              <ErrorText>{err}</ErrorText>
              <Button title="Şifreyi kaydet ve gir" onPress={save} busy={busy} disabled={!name || !p1 || !p2} />
            </>
          ) : sent ? (
            <>
              <T style={{ color: C.muted, lineHeight: 22 }}>Bu bilgiye ait bir hesap varsa e-postana bir link gönderdik. Link 1 saat geçerli; telefondan açarsan doğrudan buraya gelirsin. Gelmediyse gereksiz klasörüne de bak.</T>
              <ErrorText>{err}</ErrorText>
              <Button title={wait > 0 ? `Tekrar gönder (${wait})` : 'Tekrar gönder'} kind="ghost" onPress={send} busy={busy} disabled={wait > 0} />
              <Button title="Girişe dön" onPress={() => router.replace('/giris')} />
            </>
          ) : (
            <>
              <T style={{ color: C.muted, marginTop: -8, marginBottom: 6 }}>{bad ? 'Bu link artık çalışmıyor, yenisini iste.' : 'Sana şifre sıfırlama linki gönderelim.'}</T>
              <Field label="Kullanıcı adı ya da e-posta" value={who} onChangeText={setWho} autoCapitalize="none" autoCorrect={false} autoComplete="email" keyboardType="email-address" returnKeyType="send" onSubmitEditing={send} />
              <ErrorText>{err}</ErrorText>
              <Button title="Link gönder" onPress={send} busy={busy} />
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
