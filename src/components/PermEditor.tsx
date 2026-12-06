// Oda ve kategori izinleri (webdeki izin düzenleyicinin telefona sade hali)
// Kolay ayar: "kim görebilir / kim yazabilir / kim girebilir" tek dokunuşla. Gelişmiş: herkes, roller ve kişiler için tek tek izinler.
import { useMemo, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { C, F } from '@/lib/theme';
import { useKanka } from '@/lib/kanka';
import type { Ov, Server } from '@/lib/types';
import { Sheet, Section, Row, Dot } from './AdminUI';
import { T } from './ui';
import { Icon } from './Icon';
import { Avatar } from './Avatar';

export const PERM_ROWS: Record<string, [string, string]> = {
  view: ['Odayı görüntüle', 'Kapalıysa oda listede hiç görünmez.'],
  manage: ['Mesajları yönet', 'Başkalarının mesajlarını silip sabitleyebilir.'],
  send: ['Mesaj gönder', 'Bu odaya yazabilir. Duyuru odaları için kapat.'],
  history: ['Mesaj geçmişini oku', 'Kapalıysa sadece girdikten sonra yazılanları görür.'],
  attach: ['Dosya ve resim gönder', 'Resim, ses kaydı ve dosya paylaşabilir.'],
  embed: ['Bağlantı önizlemesi ve GIF', 'Link kartı çıkar, GIF gönderebilir.'],
  react: ['Tepki ekle', 'Mesajlara yeni emoji tepkisi ekleyebilir.'],
  mention: ['@herkes etiketle', 'Tüm odayı tek mesajla uyarabilir.'],
  apps: ['Anket, plan ve oyunlar', 'Anket, plan, zar, XOX, birlikte izle.'],
  thread: ['Yanıt dizilerine yaz', 'Mesaj altında konu açıp yazabilir.'],
  connect: ['Sesli odaya bağlan', 'Bu sesli odaya girebilir.'],
  speak: ['Konuş', 'Kapalıysa girer ama sadece dinler.'],
  video: ['Kamera aç', 'Sesli odada kamerasını açabilir.'],
  stream: ['Ekran paylaş', 'Ekranını yayınlayabilir.'],
  soundboard: ['Ses panelini kullan', 'Ses panelinden ses çalabilir.'],
  muzik: ['Birlikte dinle: şarkı ekle', 'Ortak müzik sırasına şarkı ekleyebilir, /çal kullanabilir.'],
  muzikYonet: ['Müziği yönet', 'Oylamasız atlar, durdurur, başkasının şarkısını çıkarır.'],
};
const SECS: [string, string[]][] = [['Genel', ['view', 'manage']], ['Yazı', ['send', 'history', 'attach', 'embed', 'react', 'mention', 'apps', 'thread']], ['Ses', ['connect', 'speak', 'video', 'stream', 'soundboard', 'muzik', 'muzikYonet']]];
export const secsFor = (type: string | null) => type === 'voice' || type === 'stage' ? [SECS[0], SECS[2], ['Oda sohbeti', ['send', 'attach', 'react']] as [string, string[]]] : type ? SECS.slice(0, 2) : SECS;

const clone = (o: Ov): Ov => JSON.parse(JSON.stringify(o || {}));
const tidy = (o: Ov) => { for (const k of Object.keys(o)) if (!Object.keys(o[k] || {}).length) delete o[k]; return o; };
// Kolay ayar: bir izni herkese kapat, seçilen rollere aç (ya da herkese geri ver)
export function gateOf(ov: Ov, key: string) { return { closed: ov['@everyone']?.[key] === false, roles: Object.keys(ov).filter(t => t !== '@everyone' && !t.startsWith('u:') && ov[t]?.[key] === true) }; }
export function setGate(ov: Ov, key: string, closed: boolean, roles: string[]): Ov {
  const o = clone(ov);
  const ev = { ...(o['@everyone'] || {}) }; if (closed) ev[key] = false; else delete ev[key]; o['@everyone'] = ev;
  for (const t of Object.keys(o)) if (t !== '@everyone' && !t.startsWith('u:') && o[t]?.[key] === true && !roles.includes(t)) { o[t] = { ...o[t] }; delete o[t][key]; }
  if (closed) for (const r of roles) o[r] = { ...(o[r] || {}), [key]: true, ...(key !== 'view' && o['@everyone']?.view === false ? { view: true } : {}) };
  return tidy(o);
}

function targetLabel(s: Server, t: string, users: Record<string, { displayName?: string | null }>) {
  if (t === '@everyone') return 'Herkes (@everyone)';
  if (t.startsWith('u:')) return users[t.slice(2)]?.displayName || t.slice(2);
  return (s.customRoles || []).find(r => r.id === t)?.name || 'Silinmiş rol';
}

// Kolay ayar satırı: "Herkes" / "Sadece seçtiklerim" + rol çipleri
export function Gate({ s, ov, k, title, onChange }: { s: Server; ov: Ov; k: string; title: string; onChange: (o: Ov) => void }) {
  const g = gateOf(ov, k);
  const roles = (s.customRoles || []).filter(r => !r.bot && !r.managed);
  const chip = (on: boolean, label: string, press: () => void, color?: string) => (
    <Pressable key={label} accessibilityRole="radio" accessibilityState={{ selected: on }} onPress={press}
      style={{ height: 36, paddingHorizontal: 12, borderRadius: 18, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: on ? C.accentSoft : C.field, borderWidth: 1, borderColor: on ? C.accent : 'transparent' }}>
      {!!color && <Dot color={color} size={10} />}<T style={{ fontFamily: F.heavy, fontSize: 13.5, color: on ? C.accent : C.ink2 }}>{label}</T>
    </Pressable>
  );
  return (
    <View style={{ padding: 12, gap: 10 }}>
      <T style={{ fontFamily: F.heavy, fontSize: 15 }}>{title}</T>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {chip(!g.closed, 'Herkes', () => onChange(setGate(ov, k, false, [])))}
        {chip(g.closed, 'Sadece seçtiğim roller', () => onChange(setGate(ov, k, true, g.roles)))}
      </View>
      {g.closed && (roles.length ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {roles.map(r => chip(g.roles.includes(r.id), r.name, () => onChange(setGate(ov, k, true, g.roles.includes(r.id) ? g.roles.filter(x => x !== r.id) : [...g.roles, r.id])), r.color))}
        </View>
      ) : <T style={{ fontSize: 12.5, color: C.faint }}>Henüz rol yok. Şu an sadece yöneticiler erişebilir; Roller bölümünden rol açabilirsin.</T>)}
    </View>
  );
}

function Tri({ v, onChange, label }: { v: boolean | undefined; onChange: (v: boolean | undefined) => void; label: string }) {
  const b = (val: boolean | undefined, ic: string, col: string, a11y: string) => {
    const on = v === val;
    return (
      <Pressable key={a11y} accessibilityRole="radio" accessibilityState={{ selected: on }} accessibilityLabel={`${label}: ${a11y}`} onPress={() => onChange(val)} hitSlop={4}
        style={{ width: 38, height: 32, borderRadius: 9, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? col : 'transparent' }}>
        <T style={{ fontSize: 15, fontFamily: F.black, color: on ? '#fff' : C.faint }}>{ic}</T>
      </Pressable>
    );
  };
  return <View style={{ flexDirection: 'row', backgroundColor: C.field, borderRadius: 11, padding: 2 }}>{b(false, '✕', C.danger, 'kapalı')}{b(undefined, '/', '#52525b', 'varsayılan')}{b(true, '✓', C.online, 'açık')}</View>;
}

// Gelişmiş: hedef listesi + hedef seçilince izin satırları
export function PermEditor({ s, ov, type, onChange }: { s: Server; ov: Ov; type: string | null; onChange: (o: Ov) => void }) {
  const users = useKanka(st => st.users);
  const [sel, setSel] = useState<string | null>(null), [add, setAdd] = useState(false), [q, setQ] = useState('');
  const targets = ['@everyone', ...Object.keys(ov).filter(t => t !== '@everyone')];
  const secs = secsFor(type);
  const setKey = (t: string, k: string, v: boolean | undefined) => { const o = clone(ov); const x = { ...(o[t] || {}) }; if (v === undefined) delete x[k]; else x[k] = v; o[t] = x; onChange(tidy(o)); };
  const roles = (s.customRoles || []).filter(r => !r.bot && !targets.includes(r.id));
  const kq = q.trim().toLocaleLowerCase('tr');
  const tk = targets.join();
  const people = useMemo(() => (kq ? s.members.filter(n => !targets.includes('u:' + n) && (n.toLocaleLowerCase('tr').includes(kq) || (users[n]?.displayName || '').toLocaleLowerCase('tr').includes(kq))).slice(0, 20) : []), // eslint-disable-next-line react-hooks/exhaustive-deps
  [kq, s.members, tk, users]);
  const count = (t: string) => Object.keys(ov[t] || {}).length;
  return (
    <>
      <Section title="İzinler: kime ne" hint="✕ kapalı · / varsayılan (rolün kendi yetkisi) · ✓ açık. Kişiye verilen ayar rolünkünü, rolünki herkesinkini geçer.">
        {targets.map(t => (
          <Row key={t} title={targetLabel(s, t, users)} sub={count(t) ? `${count(t)} izin ayarlı` : 'Ayar yok (varsayılan)'}
            left={t.startsWith('u:') ? <Avatar name={t.slice(2)} size={28} /> : <Dot color={t === '@everyone' ? '#99aab5' : (s.customRoles || []).find(r => r.id === t)?.color} />}
            onPress={() => setSel(t)} />
        ))}
        <Row icon="plus" title="Rol ya da kişi ekle" onPress={() => setAdd(true)} last />
      </Section>
      <Sheet open={!!sel} onClose={() => setSel(null)} title={sel ? targetLabel(s, sel, users) : ''}>
        {!!sel && secs.map(([title, keys]) => (
          <View key={title} style={{ gap: 4 }}>
            <T style={{ fontSize: 12, fontFamily: F.black, color: C.muted, letterSpacing: 0.6 }}>{title.toLocaleUpperCase('tr')}</T>
            <View style={{ borderRadius: 14, backgroundColor: C.card, overflow: 'hidden' }}>
              {keys.map((k, i) => (
                <View key={k} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderBottomWidth: i === keys.length - 1 ? 0 : 1, borderBottomColor: C.line }}>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <T style={{ fontFamily: F.heavy, fontSize: 14.5 }}>{PERM_ROWS[k][0]}</T>
                    <T style={{ fontSize: 12, color: C.muted }}>{PERM_ROWS[k][1]}</T>
                  </View>
                  <Tri v={ov[sel]?.[k]} label={PERM_ROWS[k][0]} onChange={v => setKey(sel, k, v)} />
                </View>
              ))}
            </View>
          </View>
        ))}
        {!!sel && sel !== '@everyone' && (
          <Pressable accessibilityRole="button" onPress={() => { const o = clone(ov); delete o[sel]; onChange(o); setSel(null); }} style={{ alignSelf: 'center', padding: 10 }}>
            <T style={{ color: '#f87171', fontFamily: F.heavy }}>Bu ayarı kaldır</T>
          </Pressable>
        )}
      </Sheet>
      <Sheet open={add} onClose={() => { setAdd(false); setQ(''); }} title="Rol ya da kişi ekle">
        {roles.length > 0 && (
          <View style={{ borderRadius: 14, backgroundColor: C.card, overflow: 'hidden' }}>
            {roles.map((r, i) => <Row key={r.id} left={<Dot color={r.color} />} title={r.name} last={i === roles.length - 1} onPress={() => { onChange({ ...clone(ov), [r.id]: {} }); setAdd(false); setSel(r.id); }} />)}
          </View>
        )}
        <View style={{ height: 44, borderRadius: 12, backgroundColor: C.field, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12 }}>
          <Icon name="search" size={17} color={C.muted} />
          <TextInput value={q} onChangeText={setQ} placeholder="Üye ara" placeholderTextColor={C.faint} accessibilityLabel="Üye ara" autoCapitalize="none" autoCorrect={false} style={{ flex: 1, color: C.ink, fontSize: 15 }} />
        </View>
        {people.length > 0 && (
          <View style={{ borderRadius: 14, backgroundColor: C.card, overflow: 'hidden' }}>
            {people.map((n, i) => <Row key={n} left={<Avatar name={n} size={28} />} title={users[n]?.displayName || n} sub={'@' + n} last={i === people.length - 1} onPress={() => { onChange({ ...clone(ov), ['u:' + n]: {} }); setAdd(false); setQ(''); setSel('u:' + n); }} />)}
          </View>
        )}
      </Sheet>
    </>
  );
}
