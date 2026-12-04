// Oda ya da kategori ayarları: genel bilgiler, kolay izin ayarı (kim görür / yazar / girer), gelişmiş izinler.
// ?cid=<oda> ya da ?kat=<kategori>
import { useState } from 'react';
import { Alert, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useKanka } from '@/lib/kanka';
import { act, can } from '@/lib/admin';
import type { Ov } from '@/lib/types';
import { C, F } from '@/lib/theme';
import { Screen, Section, Row, Chips, ToggleRow, Empty } from '@/components/AdminUI';
import { T, Field, Button } from '@/components/ui';
import { Gate, PermEditor } from '@/components/PermEditor';

const SLOW: [number, string][] = [[0, 'Kapalı'], [5, '5 sn'], [10, '10 sn'], [30, '30 sn'], [60, '1 dk'], [300, '5 dk'], [900, '15 dk'], [3600, '1 saat']];
const LIMIT: [number, string][] = [[0, 'Sınırsız'], [2, '2'], [4, '4'], [5, '5'], [10, '10'], [25, '25'], [50, '50'], [99, '99']];
const BITRATE: [string, string][] = [['std', 'Normal'], ['high', 'Yüksek'], ['studio', 'Stüdyo']];
const same = (a: unknown, b: unknown) => JSON.stringify(a ?? {}) === JSON.stringify(b ?? {});

export default function OdaAyarlari() {
  const { id, cid, kat } = useLocalSearchParams<{ id: string; cid?: string; kat?: string }>();
  const s = useKanka(st => st.servers.find(x => x.id === id) || null);
  const c = cid ? s?.channels.find(x => x.id === cid) || null : null;
  const k = kat ? s?.categories.find(x => x.id === kat) || null : null;
  const catOf = c?.cat ? s?.categories.find(x => x.id === c.cat) || null : null;
  // Eşitli odada geçerli izinler kategorininkidir
  const baseOv: Ov = (c ? (c.sync && catOf ? catOf.perms : c.perms) : k?.perms) || {};
  const [key, setKey] = useState<string | null>(null);
  const [name, setName] = useState(''), [topic, setTopic] = useState(''), [slow, setSlow] = useState(0), [cat, setCat] = useState(''), [limit, setLimit] = useState(0);
  const [bitrate, setBitrate] = useState('std'), [news, setNews] = useState(false), [ov, setOv] = useState<Ov>({}), [busy, setBusy] = useState(false);
  const cur = c?.id || k?.id || null;
  if (cur && key !== cur) {
    setKey(cur); setOv(JSON.parse(JSON.stringify(baseOv)));
    if (c) { setName(c.name); setTopic(c.topic || ''); setSlow(c.slow || 0); setCat(c.cat || ''); setLimit(c.limit || 0); setBitrate(c.bitrate || 'std'); setNews(!!c.news); }
    else if (k) setName(k.name);
  }
  if (!s || (!c && !k)) return <Screen title="Oda ayarları"><Empty text="Oda bulunamadı. Silinmiş olabilir." /></Screen>;
  if (!can(s, 'manageChannels')) return <Screen title="Oda ayarları"><Empty text="Odaları yönetme yetkin yok." /></Screen>;
  const voice = c?.type === 'voice' || c?.type === 'stage', text = c?.type === 'text' || c?.type === 'forum';
  const permsChanged = !same(ov, baseOv);
  const dirty = c ? (name.trim() !== c.name || topic !== (c.topic || '') || slow !== (c.slow || 0) || cat !== (c.cat || '') || limit !== (c.limit || 0) || bitrate !== (c.bitrate || 'std') || news !== !!c.news || permsChanged)
    : name.trim() !== k!.name || permsChanged;

  const save = async () => {
    setBusy(true);
    let e: string | null;
    if (c) e = await act('channelSave', { serverId: s.id, channelId: c.id,
      ...(name.trim() !== c.name ? { name: name.trim() } : {}), ...(cat !== (c.cat || '') ? { cat: cat || null } : {}),
      ...(text ? { topic: topic.trim(), slow } : {}), ...(c.type === 'text' && news !== !!c.news ? { news } : {}),
      ...(voice ? { limit, bitrate } : {}), ...(permsChanged ? { perms: ov } : {}) });
    else e = await act('catSave', { serverId: s.id, catId: k!.id, name: name.trim(), ...(permsChanged ? { perms: ov } : {}) });
    setBusy(false);
    if (e) Alert.alert('Kaydedilemedi', e); else setKey(null); // sunucudan gelen hali yeniden yükle
  };
  const syncCat = async () => { const e = await act('channelSave', { serverId: s.id, channelId: c!.id, sync: true }); if (e) Alert.alert('Olmadı', e); else setKey(null); };
  const dup = async () => { const e = await act('chDuplicate', { serverId: s.id, channelId: c!.id }); Alert.alert(e ? 'Olmadı' : 'Çoğaltıldı', e || `#${c!.name} odasının bir kopyası açıldı.`); };
  const del = () => Alert.alert(c ? 'Odayı sil' : 'Kategoriyi sil', c ? `#${c.name} ve içindeki tüm mesajlar silinecek. Emin misin?` : 'İçindeki odalar silinmez, kategorisiz kalır.', [
    { text: 'Vazgeç', style: 'cancel' },
    { text: 'Sil', style: 'destructive', onPress: async () => { const e = c ? await act('deleteChannel', { serverId: s.id, channelId: c.id }) : await act('catDelete', { serverId: s.id, catId: k!.id }); if (e) Alert.alert('Silinemedi', e); else router.back(); } },
  ]);

  return (
    <Screen title={c ? (voice ? '🔊 ' : '# ') + c.name : k!.name} sub={c ? 'Oda ayarları' : 'Kategori ayarları'}>
      <Section title="Genel">
        <View style={{ padding: 12, gap: 12 }}>
          <Field label={c ? 'Oda adı' : 'Kategori adı'} value={name} onChangeText={setName} maxLength={30} autoCapitalize="none" />
          {text && <Field label="Konu (odanın başlığında görünür)" value={topic} onChangeText={setTopic} maxLength={160} placeholder="Bu oda ne için?" />}
          {c && s.categories.length > 0 && <View style={{ gap: 8 }}><T style={{ fontSize: 13, fontFamily: F.heavy, color: C.muted }}>Kategori</T><Chips value={cat} options={[['', 'Yok'], ...s.categories.map(x => [x.id, x.name] as [string, string])]} onChange={setCat} /></View>}
          {text && <View style={{ gap: 8 }}><T style={{ fontSize: 13, fontFamily: F.heavy, color: C.muted }}>Yavaş mod (iki mesaj arası bekleme)</T><Chips value={slow} options={SLOW} onChange={setSlow} /></View>}
          {voice && <View style={{ gap: 8 }}><T style={{ fontSize: 13, fontFamily: F.heavy, color: C.muted }}>Kişi sınırı</T><Chips value={limit} options={LIMIT} onChange={setLimit} /></View>}
          {voice && <View style={{ gap: 8 }}><T style={{ fontSize: 13, fontFamily: F.heavy, color: C.muted }}>Ses kalitesi</T><Chips value={bitrate} options={BITRATE} onChange={setBitrate} />{bitrate === 'studio' && <T style={{ fontSize: 12, color: C.faint }}>Stüdyo kalitesi sunucu Energy Level 2 ile açılır.</T>}</View>}
        </View>
        {c?.type === 'text' && <ToggleRow title="Duyuru odası" sub="Başka sunucular bu odayı takip edip duyuruları kendi odalarına alabilir" value={news} onChange={setNews} last />}
      </Section>

      <Section title="Kolay ayar" hint="Yöneticiler ve odaları yönetebilenler bu kısıtlamalardan etkilenmez.">
        <Gate s={s} ov={ov} k="view" title="Kim görebilir?" onChange={setOv} />
        <View style={{ height: 1, backgroundColor: C.line }} />
        {voice ? <Gate s={s} ov={ov} k="connect" title="Kim girebilir?" onChange={setOv} />
          : <Gate s={s} ov={ov} k="send" title="Kim yazabilir?" onChange={setOv} />}
      </Section>

      {c && catOf && (
        <Section hint={c.sync && !permsChanged ? `İzinler "${catOf.name}" kategorisiyle aynı; kategorinin izni değişince bu oda da değişir.` : `Bu odanın kendi izinleri var. Eşitlersen "${catOf.name}" kategorisinin izinlerini kullanır.`}>
          {c.sync && !permsChanged ? <Row icon="check" title="Kategoriyle eşit" sub={catOf.name} last />
            : <Row icon="folder" title="Kategoriyle eşitle" sub={`"${catOf.name}" izinlerini kullan`} onPress={syncCat} last />}
        </Section>
      )}

      <PermEditor s={s} ov={ov} type={c ? c.type : null} onChange={setOv} />

      <Button title={dirty ? 'Değişiklikleri kaydet' : 'Kaydedildi'} busy={busy} disabled={!dirty || !name.trim()} onPress={save} />
      {permsChanged && <Button kind="ghost" title="İzin değişikliklerini geri al" onPress={() => setOv(JSON.parse(JSON.stringify(baseOv)))} />}
      <Section>
        {c && <Row icon="file" title="Odayı çoğalt" sub="Ayarları ve izinleriyle bir kopyası açılır" onPress={dup} />}
        <Row icon="trash" title={c ? 'Odayı sil' : 'Kategoriyi sil'} danger onPress={del} last />
      </Section>
    </Screen>
  );
}
