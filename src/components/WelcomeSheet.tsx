// Sunucunun hoş geldin ekranı: mesaj, önerilen odalar, kurallar, katılım soruları.
// Kuralları kabul etmeden (ya da başvuru onaylanmadan) sunucuda yazılamaz ve sese girilemez.
import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { acceptRules, getState, openPicks, openWelcome, setPicks, useKanka } from '@/lib/kanka';
import { C, F } from '@/lib/theme';
import type { Server } from '@/lib/types';
import { Sheet } from './AdminUI';
import { T, Button } from './ui';
import { Icon } from './Icon';

const shown = new Set<string>(), pShown = new Set<string>();
// Sunucu açıldığında bir kez kendiliğinden göster (kabul edilmemişse); kurallar tamamsa ilgi alanı seçimi
export function maybeWelcome(s: Server | undefined) {
  if (!s) return;
  if (s.welcome?.enabled && !s.accepted) { if (!shown.has(s.id)) { shown.add(s.id); openWelcome(s.id); } return; }
  maybePicks(s);
}
function maybePicks(s: Server) {
  if (!s.picks || s.myPicks != null || s.owner === getState().me || pShown.has(s.id)) return; // sahip kurduğu seçimi her girişte görmesin
  pShown.add(s.id); setTimeout(() => openPicks(s.id), 350);
}

// İlgi alanı seçimi: seçeneğe bağlı roller verilir, odalar o rollerin izinlerine göre açılır
export function PicksSheet() {
  const id = useKanka(st => st.picksFor);
  const s = useKanka(st => (id ? st.servers.find(x => x.id === id) || null : null));
  return <Sheet open={!!s?.picks} onClose={() => openPicks(null)} title={s?.picks?.title}>{s?.picks && <PicksBody key={s.id} s={s} />}</Sheet>;
}
function PicksBody({ s }: { s: Server }) {
  const p = s.picks!;
  const [sel, setSel] = useState<string[]>(() => s.myPicks || []), [busy, setBusy] = useState(false), [err, setErr] = useState('');
  const first = s.myPicks == null;
  const tap = (oid: string) => { setErr(''); setSel(x => (p.multi ? (x.includes(oid) ? x.filter(y => y !== oid) : [...x, oid]) : [oid])); };
  const save = async () => { setBusy(true); const r = await setPicks(s.id, sel); setBusy(false); if (r.error) return setErr(r.error); openPicks(null); };
  return (
    <>
      <T style={{ color: C.muted, lineHeight: 21 }}>{first ? `${s.name} sunucusunda seçtiklerine göre odalar açılır.` : 'Seçimini değiştirebilirsin; odaların ona göre güncellenir.'} {p.multi ? 'Birden fazla seçebilirsin.' : 'Birini seç.'}</T>
      <View style={{ gap: 8 }}>
        {p.options.map(o => { const on = sel.includes(o.id); return (
          <Pressable key={o.id} accessibilityRole={p.multi ? 'checkbox' : 'radio'} accessibilityState={{ checked: on }} accessibilityLabel={o.label} onPress={() => tap(o.id)}
            style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 16, borderWidth: 1.5, borderColor: on ? C.accent : C.line, backgroundColor: pressed ? C.hover : on ? C.accent + '18' : C.card })}>
            {!!o.emoji && <T style={{ fontSize: 26 }}>{o.emoji}</T>}
            <View style={{ flex: 1 }}><T style={{ fontFamily: F.heavy }}>{o.label}</T>{!!o.desc && <T style={{ fontSize: 12.5, color: C.muted }}>{o.desc}</T>}</View>
            <View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: on ? C.accent : C.lineStrong, backgroundColor: on ? C.accent : 'transparent', alignItems: 'center', justifyContent: 'center' }}>{on && <Icon name="check" size={13} color={C.onAccent} stroke={3} />}</View>
          </Pressable>
        ); })}
      </View>
      {!!err && <T style={{ color: '#f87171', fontSize: 13.5 }}>{err}</T>}
      <Button title="Kaydet" busy={busy} onPress={save} />
      <T style={{ color: C.faint, fontSize: 12.5, textAlign: 'center' }}>Sonra değiştirmek için sunucu menüsünden İlgi alanlarım satırına dokun.</T>
    </>
  );
}

export function WelcomeSheet() {
  const id = useKanka(st => st.welcomeFor);
  const s = useKanka(st => (id ? st.servers.find(x => x.id === id) || null : null));
  return <Sheet open={!!s} onClose={() => openWelcome(null)} title={s?.name}>{s && <Body key={s.id} s={s} />}</Sheet>;
}

function Body({ s }: { s: Server }) {
  const w = s.welcome || {};
  const needs = !s.accepted, pend = needs && s.apply === 'bekliyor';
  const qs = needs && !pend ? (s.gate?.questions || []).filter(Boolean) : [];
  const rules = w.rules || [];
  const [ok, setOk] = useState(!rules.length), [ans, setAns] = useState<string[]>(() => qs.map(() => '')), [busy, setBusy] = useState(false), [err, setErr] = useState('');
  const go = async (after?: () => void) => {
    if (needs && !ok) return setErr('Önce kuralları kabul et.');
    if (ans.some(a => !a.trim())) return setErr('Önce soruları cevapla.');
    setBusy(true); const r = await acceptRules(s.id, ans.map(a => a.trim())); setBusy(false);
    if (r.error) return setErr(r.error);
    if (r.pending) return; // sayfa "başvurun inceleniyor" durumuna geçer
    openWelcome(null); after?.(); maybePicks({ ...s, accepted: true });
  };
  const openCh = (cid: string) => { const nav = () => router.push({ pathname: '/kanal/[id]', params: { id: cid } }); if (needs && !pend) go(nav); else { openWelcome(null); nav(); } };
  return (
    <>
      <T style={{ color: C.muted, lineHeight: 21 }}>{w.message || `${s.name} sunucusuna hoş geldin!`}</T>
      {(w.channels || []).length > 0 && (
        <View style={{ gap: 6 }}>
          <T style={{ fontSize: 12, fontFamily: F.black, color: C.faint, letterSpacing: 1 }}>BURADAN BAŞLA</T>
          {(w.channels || []).map(c => { const ch = s.channels.find(x => x.id === c.id); return ch ? (
            <Pressable key={c.id} accessibilityRole="button" accessibilityLabel={`#${ch.name}`} onPress={() => openCh(ch.id)}
              style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 14, backgroundColor: pressed ? C.hover : C.card })}>
              <Icon name="hash" size={18} color={C.muted} />
              <View style={{ flex: 1 }}><T style={{ fontFamily: F.heavy }}>{ch.name}</T>{!!c.desc && <T style={{ fontSize: 12.5, color: C.muted }}>{c.desc}</T>}</View>
              <Icon name="chevron" size={16} color={C.faint} />
            </Pressable>
          ) : null; })}
        </View>
      )}
      {rules.length > 0 && (
        <View style={{ gap: 6 }}>
          <T style={{ fontSize: 12, fontFamily: F.black, color: C.faint, letterSpacing: 1 }}>SUNUCU KURALLARI</T>
          {rules.map((r, i) => (
            <View key={i} style={{ flexDirection: 'row', gap: 10 }}><T style={{ width: 20, fontFamily: F.black, color: C.accent }}>{i + 1}</T><T style={{ flex: 1, lineHeight: 20 }}>{r}</T></View>
          ))}
        </View>
      )}
      {qs.length > 0 && (
        <View style={{ gap: 8 }}>
          <T style={{ fontSize: 12, fontFamily: F.black, color: C.faint, letterSpacing: 1 }}>KATILIM SORULARI</T>
          {qs.map((q, i) => (
            <View key={i} style={{ gap: 6 }}>
              <T style={{ fontFamily: F.heavy }}>{q}</T>
              <TextInput value={ans[i]} onChangeText={v => { setAns(a => a.map((x, j) => (j === i ? v.slice(0, 300) : x))); setErr(''); }} accessibilityLabel={q} placeholderTextColor={C.faint}
                style={{ minHeight: 46, borderRadius: 12, backgroundColor: C.field, color: C.ink, paddingHorizontal: 14, fontFamily: F.regular, fontSize: 15 }} />
            </View>
          ))}
        </View>
      )}
      {pend ? (
        <View style={{ flexDirection: 'row', gap: 10, padding: 14, borderRadius: 14, backgroundColor: C.card }}>
          <Icon name="clock" size={20} color={C.accent} />
          <View style={{ flex: 1 }}><T style={{ fontFamily: F.heavy }}>Başvurun inceleniyor</T><T style={{ color: C.muted, fontSize: 13.5 }}>Bir yetkili onaylayınca haber vereceğiz. O zamana kadar okuyabilirsin ama yazamazsın.</T></View>
        </View>
      ) : needs ? (
        <>
          {!!s.gate?.approval && <T style={{ color: C.muted, fontSize: 13, textAlign: 'center' }}>Bu sunucuya katılım yetkililerin onayıyla oluyor.</T>}
          {rules.length > 0 && (
            <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: ok }} onPress={() => { setOk(!ok); setErr(''); }} style={{ flexDirection: 'row', gap: 12, alignItems: 'center', paddingVertical: 4 }}>
              <View style={{ width: 24, height: 24, borderRadius: 7, borderWidth: 2, borderColor: ok ? C.accent : C.lineStrong, backgroundColor: ok ? C.accent : 'transparent', alignItems: 'center', justifyContent: 'center' }}>{ok && <Icon name="check" size={15} color={C.onAccent} stroke={3} />}</View>
              <T style={{ flex: 1 }}>Kuralları okudum ve kabul ediyorum</T>
            </Pressable>
          )}
          {!!err && <T style={{ color: '#f87171', fontSize: 13.5 }}>{err}</T>}
          <Button title={s.gate?.approval ? 'Başvur' : 'Kabul et ve devam et'} busy={busy} onPress={() => go()} />
        </>
      ) : <Button title="Tamam" kind="ghost" onPress={() => openWelcome(null)} />}
    </>
  );
}
