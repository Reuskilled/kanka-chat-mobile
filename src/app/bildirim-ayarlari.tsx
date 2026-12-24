// Bildirim ayarları: hepsini aç/kapat, her sunucu için seviye (tüm mesajlar / etiketler / hiçbiri) ve susturma
import { useState } from 'react';
import { Alert, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { savePrefs, setBotDm, useKanka } from '@/lib/kanka';
import type { Prefs, Server } from '@/lib/types';
import { C, F } from '@/lib/theme';
import { abs } from '@/lib/config';
import { Image } from 'expo-image';
import { Screen, Section, Row, Sheet, ToggleRow, Chips } from '@/components/AdminUI';
import { T, Button } from '@/components/ui';
import { getZil, preview, setZil, ZIL, zilListe, type ZilId, BILDIRIM, BSES, getBildirim, getBSes, playNotif, setBildirim, setBSes, type BildirimId } from '@/lib/sounds';
import { useYbAcik } from '@/lib/yilbasi';
import { diagnosePush, type PushAdim } from '@/lib/push';

type Lvl = 'all' | 'mentions' | 'none';
const LVL: [Lvl, string][] = [['all', 'Tüm mesajlar'], ['mentions', 'Sadece etiketler'], ['none', 'Hiçbiri']];
const MUTE: [number, string][] = [[0, 'Kapalı'], [1, '1 saat'], [8, '8 saat'], [24, '24 saat'], [-1, 'Ben açana kadar']];

const isMuted = (p: Prefs | null, id: string) => !!p?.muted?.includes(id);
const until = (p: Prefs | null, id: string) => p?.muteUntil?.[id] || 0;
const nearest = (u: number) => { const left = u - Date.now(); return [1, 8, 24].reduce((b, h) => (Math.abs(left - h * 3600e3) < Math.abs(left - b * 3600e3) ? h : b), 1); };
function muteText(p: Prefs | null, id: string) {
  if (!isMuted(p, id)) return null;
  const u = until(p, id); if (!u) return 'Susturuldu';
  const h = Math.max(1, Math.round((u - Date.now()) / 3600e3));
  return `${h} saat susturuldu`;
}

export default function BildirimAyarlari() {
  const { sid } = useLocalSearchParams<{ sid?: string }>();
  const prefs = useKanka(s => s.prefs), servers = useKanka(s => s.servers), botDmOff = useKanka(s => !!s.acct.botDmOff);
  const [open, setOpen] = useState<string | null>(sid || null);
  const [, tazele] = useState(0); useYbAcik(); // yılbaşı teması açılınca varsayılan zil değişir
  const zil = getZil();
  const [bil, setBilS] = useState<BildirimId>(getBildirim()), [bses, setBSesS] = useState<number>(getBSes());
  const save = async (f: (p: Prefs) => Prefs) => { const e = await savePrefs(f); if (e) Alert.alert('Kaydedilemedi', e); };
  const on = prefs?.notif !== false;
  const list = servers;
  const cur = open ? servers.find(s => s.id === open) : null;
  return (
    <Screen title="Bildirimler">
      <Section hint="Kapatırsan telefonuna hiçbir mesaj bildirimi gelmez (aramalar yine çalar).">
        <ToggleRow title="Mesaj bildirimleri" value={on} onChange={v => save(p => ({ ...p, notif: v }))} last />
      </Section>
      <Section hint="Kapatırsan sunuculardaki botlar (Kanka Bot dahil) sana özel mesaj atamaz.">
        <ToggleRow title="Botlardan özel mesaj al" value={!botDmOff} onChange={async v => { if (!(await setBotDm(v))) Alert.alert('Kaydedilemedi', 'Bağlantını kontrol et.'); }} last />
      </Section>
      <Section title="Mesaj bildirim sesi" hint="Seçince çalar. Uygulama açıkken özel mesaj, etiket ya da arkadaşlık isteği gelince bu ses çalar. Uygulama kapalıyken telefonun kendi bildirim sesi çalar (seviyesi telefonun bildirim sesinden ayarlanır).">
        <View style={{ padding: 12, gap: 10 }}>
          <Chips value={bil} options={(Object.keys(BILDIRIM) as BildirimId[]).map(k => [k, BILDIRIM[k]] as [BildirimId, string])} onChange={b => { setBilS(b); setBildirim(b); playNotif('mention', b); }} />
          {bil !== 'kapali' && <T style={{ fontSize: 12.5, color: C.muted, marginTop: 2 }}>Ses seviyesi</T>}
          {bil !== 'kapali' && <Chips value={bses} options={(Object.keys(BSES).map(Number) as (keyof typeof BSES)[]).map(k => [k, BSES[k]] as [number, string])} onChange={v => { setBSesS(v); setBSes(v); playNotif('mention'); }} />}
        </View>
      </Section>
      <Section title="Zil sesi" hint="Seçince çalar. Gelen aramada bu melodi çalar, ararken de karşı taraf açana kadar buna uygun bekleme sesi duyarsın. Rahatsız etmeyin modundayken sadece titrer.">
        <View style={{ padding: 12, gap: 10 }}>
          <Chips value={zil} options={zilListe().map(k => [k, ZIL[k].ad] as [ZilId, string])} onChange={z => { setZil(z); tazele(n => n + 1); preview('ring', z); }} />
          <Button title="Bekleme sesini dinle" kind="ghost" onPress={() => preview('out', zil)} style={{ height: 40 }} />
        </View>
      </Section>
      <Section title="Sunucular" hint="Varsayılan: sadece seni etiketleyen ya da yanıtlayan mesajlar.">
        {list.map((s, i) => (
          <Row key={s.id} left={<SrvIcon s={s} />} title={s.name} sub={muteText(prefs, s.id) || LVL.find(l => l[0] === (prefs?.srv?.[s.id]?.lvl || 'mentions'))?.[1]}
            onPress={() => setOpen(s.id)} last={i === list.length - 1} />
        ))}
      </Section>
      <Sheet open={!!cur} onClose={() => setOpen(null)} title={cur?.name}>
        {cur && <SrvSettings s={cur} prefs={prefs} save={save} />}
      </Sheet>
      <PushTest />
    </Screen>
  );
}

function SrvIcon({ s }: { s: Server }) {
  const img = abs((s as any).iconImg);
  return img ? <Image source={{ uri: img }} style={{ width: 36, height: 36, borderRadius: 12 }} />
    : <View style={{ width: 36, height: 36, borderRadius: 12, backgroundColor: C.field, alignItems: 'center', justifyContent: 'center' }}><T style={{ fontSize: 16 }}>{(s as any).icon || s.name[0]}</T></View>;
}

function SrvSettings({ s, prefs, save }: { s: Server; prefs: Prefs | null; save: (f: (p: Prefs) => Prefs) => void }) {
  const lvl = (prefs?.srv?.[s.id]?.lvl as Lvl) || 'mentions';
  const m = isMuted(prefs, s.id), u = until(prefs, s.id);
  const muteVal = !m ? 0 : !u ? -1 : nearest(u);
  const setLvl = (v: Lvl) => save(p => { const srv = { ...(p.srv || {}) }; const o = { ...(srv[s.id] || {}) }; if (v === 'mentions') delete o.lvl; else o.lvl = v; if (Object.keys(o).length) srv[s.id] = o; else delete srv[s.id]; return { ...p, srv }; });
  const setMute = (h: number) => save(p => {
    const muted = (p.muted || []).filter(x => x !== s.id), mu = { ...(p.muteUntil || {}) }; delete mu[s.id];
    if (h !== 0) { muted.push(s.id); if (h > 0) mu[s.id] = Date.now() + h * 3600e3; }
    return { ...p, muted, muteUntil: mu };
  });
  return (
    <>
      <T style={{ fontFamily: F.heavy }}>Ne zaman bildirim gelsin?</T>
      <Chips value={lvl} options={LVL} onChange={setLvl} />
      <T style={{ fontFamily: F.heavy, marginTop: 6 }}>Sustur</T>
      <Chips value={muteVal} options={MUTE} onChange={setMute} />
      <T style={{ fontSize: 12.5, color: C.muted }}>Susturulan sunucudan hiçbir bildirim gelmez. Tek tek odaların ayarı için odayı basılı tut.</T>
    </>
  );
}

// Bildirim gelmiyorsa: izin → cihaz kodu → sunucuya kayıt → sunucunun anahtarı → test gönderimi; ilk kopan halkayı gösterir
function PushTest() {
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<PushAdim[] | null>(null);
  return (
    <Section title="Sorun giderme" hint="Telefona bildirim gelmiyorsa buradan nerede takıldığını görebilirsin.">
      <View style={{ padding: 12, gap: 10 }}>
        <Button title={busy ? 'Kontrol ediliyor…' : 'Bildirimleri test et'} kind="ghost" busy={busy} onPress={async () => { setBusy(true); setRes(null); try { setRes(await diagnosePush()); } finally { setBusy(false); } }} />
        {res?.map((a, i) => (
          <View key={i} accessible accessibilityLabel={`${a.ad}: ${a.ok ? 'tamam' : 'sorun'}. ${a.not}`} style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
            <T style={{ fontSize: 16, color: a.ok ? C.online : C.danger, width: 20 }}>{a.ok ? '✓' : '✕'}</T>
            <View style={{ flex: 1 }}><T style={{ fontFamily: F.heavy, fontSize: 14 }}>{a.ad}</T><T selectable style={{ fontSize: 13, color: a.ok ? C.muted : C.ink2 }}>{a.not}</T></View>
          </View>
        ))}
      </View>
    </Section>
  );
}
