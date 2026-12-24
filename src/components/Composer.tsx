import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Modal, Platform, Pressable, ScrollView, TextInput, View } from 'react-native';
import { useAudioRecorder, useAudioRecorderState, RecordingPresets, requestRecordingPermissionsAsync } from 'expo-audio';
import { setRecording } from '../lib/audioMode';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, F } from '@/lib/theme';
import { getState, useKanka, type Att, type Voice } from '@/lib/kanka';
import { fmtDur } from './VoiceNote';
import { T, IconButton } from './ui';
import { Icon } from './Icon';
import { Avatar } from './Avatar';
import type { AppCmd, Server } from '@/lib/types';
import { EmojiSheet } from './EmojiPicker';
import { YB_ALTIN, YbKarTutam } from './Yilbasi';
import { useYbAcik } from '@/lib/yilbasi';

const MAX = 25 * 1024 * 1024;
// Konuşma için yeterli kalite, küçük dosya (5 dakika ≈ 2,4 MB)
const REC = { ...RecordingPresets.HIGH_QUALITY, numberOfChannels: 1, bitRate: 64000 };
const REC_MAX = 300;
const extOf = (mime: string) => (mime.split('/')[1] || 'bin').replace('jpeg', 'jpg');

// Mesaj yazma alanı: metin + fotoğraf/dosya ekleme (en çok 10), gönderirken yükleme göstergesi
// iPhone: seçim penceresi, kapanmakta olan menünün üstüne açılamıyor (hiçbir şey olmuyordu); önce kapanmasını bekle
const sheetGone = () => new Promise<void>(r => setTimeout(r, Platform.OS === 'ios' ? 450 : 0));
// iPhone fotoğrafları sıkıştırılınca JPEG olur ama adı .HEIC kalır
const fixExt = (name?: string | null, mime?: string | null) => (name && mime === 'image/jpeg' ? name.replace(/\.(heic|heif)$/i, '.jpg') : name);

// Taslaklar: sohbetten çıkıp dönünce yazdığın yarım mesaj yerinde durur (uygulama açık kaldıkça)
const taslaklar = new Map<string, string>();

export function Composer({ placeholder, onSend, onVoice, onTyping, bottom, secure, cmds, onCmd, extras, initial, server, onGif, people, draftKey }: {
  server?: Server | null; onGif?: () => void; people?: string[]; draftKey?: string; // people: özel sohbet / gruptaki kişiler (@etiket önerisi için)
  initial?: { text: string; atts: Att[] } | null;
  placeholder: string; bottom: number; secure?: boolean; cmds?: AppCmd[]; onCmd?: (c: AppCmd) => void; extras?: { t: string; ic: string; on: (text: string) => void; takesText?: boolean }[];
  onSend: (text: string, atts: Att[]) => Promise<boolean>; onVoice?: (v: Voice) => Promise<boolean>; onTyping: () => void;
}) {
  const yb = useYbAcik();
  const insets = useSafeAreaInsets();
  const [text, setText] = useState(() => initial?.text || (draftKey ? taslaklar.get(draftKey) : '') || '');
  useEffect(() => { if (!draftKey) return; if (text.trim()) taslaklar.set(draftKey, text); else taslaklar.delete(draftKey); }, [text, draftKey]);
  const [atts, setAtts] = useState<Att[]>(initial?.atts || []);
  const [busy, setBusy] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [warn, setWarn] = useState<string | null>(null);
  const [emo, setEmo] = useState(false);
  const sel = useRef({ start: 0, end: 0 });
  const [caret, setCaret] = useState(-1); // @etiket önerisi imlece göre çıkar
  // Emoji imlecin olduğu yere girer
  const insert = (x: string) => setText(t => { const a = Math.min(sel.current.start, t.length), b = Math.min(sel.current.end, t.length); const n = t.slice(0, a) + x + t.slice(b); sel.current = { start: a + x.length, end: a + x.length }; return n; });

  const add = (list: Att[]) => {
    const ok = list.filter(a => !a.size || a.size <= MAX);
    if (ok.length < list.length) setWarn('25 MB\'tan büyük dosyalar gönderilemez.'); else setWarn(null);
    setAtts(a => [...a, ...ok].slice(0, 10));
  };
  const pickPhotos = async () => {
    setSheet(false); await sheetGone();
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images', 'videos'], allowsMultipleSelection: true, selectionLimit: 10, quality: 0.85 });
    if (r.canceled) return;
    add(r.assets.map((a, i) => ({ uri: a.uri, name: fixExt(a.fileName, a.mimeType) || `foto-${Date.now()}-${i}.${extOf(a.mimeType || 'image/jpeg')}`, type: a.mimeType || (a.type === 'video' ? 'video/mp4' : 'image/jpeg'), size: a.fileSize })));
  };
  const takePhoto = async () => {
    setSheet(false); await sheetGone();
    const perm = await ImagePicker.requestCameraPermissionsAsync(); if (!perm.granted) return setWarn('Kamera izni verilmedi.');
    const r = await ImagePicker.launchCameraAsync({ quality: 0.85 });
    if (r.canceled) return;
    const a = r.assets[0]; add([{ uri: a.uri, name: `kamera-${Date.now()}.jpg`, type: a.mimeType || 'image/jpeg', size: a.fileSize }]);
  };
  const pickFile = async () => {
    setSheet(false); await sheetGone();
    const r = await DocumentPicker.getDocumentAsync({ multiple: true, copyToCacheDirectory: true });
    if (r.canceled) return;
    add(r.assets.map(a => ({ uri: a.uri, name: a.name, type: a.mimeType || 'application/octet-stream', size: a.size })));
  };

  // ---- Sesli mesaj: mikrofona dokun, konuş, gönder (ya da iptal) ----
  const rec = useAudioRecorder(REC);
  const rs = useAudioRecorderState(rec, 250);
  const [recOn, setRecOn] = useState(false);
  const cancelRef = useRef(false);
  const startRec = async () => {
    if (busy || recOn) return;
    if (getState().myVoice) return setWarn('Sesli sohbetteyken ses mesajı kaydedemezsin.');
    const p = await requestRecordingPermissionsAsync(); if (!p.granted) return setWarn('Mikrofon izni verilmedi.');
    try {
      await setRecording(true);
      await rec.prepareToRecordAsync(); rec.record(); cancelRef.current = false; setRecOn(true); setWarn(null);
    } catch { setWarn('Kayıt başlatılamadı.'); }
  };
  const stopRec = async (cancel: boolean) => {
    if (!recOn) return;
    cancelRef.current = cancel;
    const dur = (rec.getStatus().durationMillis || rs.durationMillis || 0) / 1000;
    try { await rec.stop(); } catch { /* zaten durmuş */ }
    setRecOn(false);
    setRecording(false);
    const uri = rec.uri;
    if (cancel || !uri || !onVoice) return;
    if (dur < 0.7) return setWarn('Kayıt çok kısa, basılı değil dokunup konuş.');
    setBusy(true);
    const ok = await onVoice({ uri, dur, type: Platform.OS === 'web' ? 'audio/webm' : 'audio/mp4' });
    setBusy(false);
    if (ok) setWarn(null);
  };
  const stopRef = useRef(stopRec);
  useEffect(() => { stopRef.current = stopRec; });
  useEffect(() => { if (!recOn) return; const t = setTimeout(() => stopRef.current(false), REC_MAX * 1000); return () => clearTimeout(t); }, [recOn]); // en çok 5 dakika

  const go = async () => {
    const t = text.trim(); if ((!t && !atts.length) || busy) return;
    const cm = /^\/([\p{L}\p{N}_-]+)(?::\S+)?$/u.exec(t); // tam komut adı yazıp gönderdiyse komutu aç
    const hit = cm && !atts.length ? cmds?.find(c => c.ad === cm[1].toLocaleLowerCase('tr')) : null;
    if (hit && onCmd) { setText(''); onCmd(hit); return; }
    setBusy(true);
    const ok = await onSend(t, atts);
    setBusy(false);
    if (ok) { setText(''); setAtts([]); setWarn(null); }
  };
  const can = !!(text.trim() || atts.length) && !busy;
  // "/" yazınca botların komutları listelenir
  const slash = /^\/[\p{L}\p{N}_-]*$/u.test(text) && !!cmds?.length && !!onCmd ? text.slice(1).toLocaleLowerCase('tr') : null;
  const cmdList = slash === null ? [] : cmds!.filter(c => c.ad.startsWith(slash) || c.ad.includes(slash)).slice(0, 25);
  // ---- @etiket: yazarken kişi / rol / @herkes / @burada önerisi; seçince @kullanıcıadı yazılır (sunucu bildirimi buna göre gönderir) ----
  const users = useKanka(s => s.users), me = useKanka(s => s.me), presence = useKanka(s => s.presence);
  const pos = caret < 0 ? text.length : Math.min(caret, text.length);
  const mm = /(^|\s)@([\p{L}\p{N}_.-]{0,32})$/u.exec(text.slice(0, pos));
  const mq = mm ? mm[2].toLocaleLowerCase('tr') : null;
  const oneriler = useMemo(() => {
    if (mq === null) return [];
    const pool = server ? server.members : people || [];
    const out: { k: string; ins: string; ad: string; alt: string; rol?: { color?: string; icon?: string | null }; herkes?: boolean }[] = [];
    const puan = (a: string, b: string) => { const x = a.toLocaleLowerCase('tr'), y = b.toLocaleLowerCase('tr'); return x.startsWith(mq) || y.startsWith(mq) ? 0 : x.includes(mq) || y.includes(mq) ? 1 : 2; };
    const kisi: [number, string][] = [];
    for (const n of pool) { if (n === me) continue; const u = users[n]; const p = puan(n, u?.displayName || ''); if (p < 2) kisi.push([p * 10 + (presence[n] && presence[n] !== 'offline' ? 0 : 1), n]); if (kisi.length > 400) break; }
    kisi.sort((a, b) => a[0] - b[0] || a[1].localeCompare(b[1], 'tr'));
    for (const [, n] of kisi.slice(0, 8)) out.push({ k: 'u:' + n, ins: n, ad: users[n]?.displayName || n, alt: '@' + n });
    if (server) {
      const yetki = server.owner === me || (server.myPerms || []).some(x => x === 'administrator' || x === 'mentionEveryone');
      for (const r of server.customRoles || []) if (!r.managed && ((r as { mentionable?: boolean }).mentionable !== false || yetki) && puan(r.name, '') < 2) out.push({ k: 'r:' + r.id, ins: r.name, ad: '@' + r.name, alt: 'Rol · bu roldeki herkese bildirim gider', rol: r });
      if (yetki && ('herkes'.startsWith(mq) || (mq && 'everyone'.startsWith(mq)))) out.push({ k: 'herkes', ins: 'herkes', ad: '@herkes', alt: 'Sunucudaki herkese bildirim gider', herkes: true });
      if (yetki && ('burada'.startsWith(mq) || (mq && 'here'.startsWith(mq)))) out.push({ k: 'burada', ins: 'burada', ad: '@burada', alt: 'Sadece şu an çevrimiçi olanlara bildirim gider', herkes: true });
    }
    return out.slice(0, 12);
  }, [mq, server, people, users, me, presence]);
  const etiketle = (ins: string) => {
    const a = pos - (mq?.length ?? 0) - 1; if (a < 0) return;
    const n = text.slice(0, a) + '@' + ins + ' ' + text.slice(pos);
    const c = a + ins.length + 2; setText(n); setCaret(c); sel.current = { start: c, end: c };
  };
  const mic = !!onVoice && !text.trim() && !atts.length;

  return (
    <View>
      {!!warn && <T style={{ paddingHorizontal: 18, paddingBottom: 6, fontSize: 13, color: '#f87171', fontFamily: F.bold }}>{warn}</T>}
      {oneriler.length > 0 && !cmdList.length && (
        <View style={{ marginHorizontal: 10, marginBottom: 4, maxHeight: 280, borderRadius: 14, backgroundColor: C.card, borderWidth: 1, borderColor: C.lineStrong, overflow: 'hidden' }}>
          <T style={{ fontSize: 11.5, fontFamily: F.black, color: C.muted, letterSpacing: 0.6, paddingHorizontal: 12, paddingTop: 10, paddingBottom: 4 }}>ETİKETLE</T>
          <ScrollView keyboardShouldPersistTaps="handled">
            {oneriler.map(o => (
              <Pressable key={o.k} accessibilityRole="button" accessibilityLabel={`${o.ad} etiketle`} onPress={() => etiketle(o.ins)}
                style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, paddingVertical: 8, backgroundColor: pressed ? C.hover : 'transparent' })}>
                {o.k.startsWith('u:') ? <Avatar name={o.ins} size={30} /> : (
                  <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: o.herkes ? C.accentSoft : C.field, alignItems: 'center', justifyContent: 'center' }}>
                    {o.rol?.icon && !o.rol.icon.startsWith('http') && !o.rol.icon.startsWith('/') ? <T style={{ fontSize: 15 }}>{o.rol.icon}</T> : <Icon name={o.herkes ? 'users' : 'tag'} size={16} color={o.herkes ? C.accent : o.rol?.color || C.muted} />}
                  </View>
                )}
                <View style={{ flex: 1, minWidth: 0 }}>
                  <T numberOfLines={1} style={{ fontFamily: F.heavy, fontSize: 14.5, color: o.rol?.color || C.ink }}>{o.ad}</T>
                  <T numberOfLines={1} style={{ fontSize: 12.5, color: C.muted }}>{o.alt}</T>
                </View>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      )}
      {cmdList.length > 0 && (
        <View style={{ marginHorizontal: 10, marginBottom: 4, maxHeight: 260, borderRadius: 14, backgroundColor: C.card, borderWidth: 1, borderColor: C.lineStrong, overflow: 'hidden' }}>
          <T style={{ fontSize: 11.5, fontFamily: F.black, color: C.muted, letterSpacing: 0.6, paddingHorizontal: 12, paddingTop: 10, paddingBottom: 4 }}>BOT KOMUTLARI</T>
          <ScrollView keyboardShouldPersistTaps="handled">
            {cmdList.map(c => (
              <Pressable key={c.app + c.ad} accessibilityRole="button" accessibilityLabel={`/${c.ad} komutu, ${c.bot}`} onPress={() => { setText(''); onCmd!(c); }}
                style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, paddingVertical: 9, backgroundColor: pressed ? C.hover : 'transparent' })}>
                <Avatar name={c.bot} size={28} />
                <View style={{ flex: 1, minWidth: 0 }}>
                  <T numberOfLines={1} style={{ fontFamily: F.heavy, fontSize: 14.5 }}>/{c.ad} {c.secenekler.map(o => <T key={o.ad} style={{ fontSize: 12.5, color: C.faint }}>{o.zorunlu ? `<${o.ad}> ` : `[${o.ad}] `}</T>)}</T>
                  <T numberOfLines={1} style={{ fontSize: 12.5, color: C.muted }}>{c.aciklama || c.bot}</T>
                </View>
                <T style={{ fontSize: 11.5, color: C.faint }}>{c.bot}</T>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      )}
      {atts.length > 0 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 10, paddingTop: 6 }}>
          {atts.map((a, i) => (
            <View key={a.uri + i} style={{ width: 72, height: 72, borderRadius: 12, backgroundColor: C.card, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
              {a.type.startsWith('image/') ? <Image source={{ uri: a.uri }} style={{ width: 72, height: 72 }} contentFit="cover" /> : (
                <View style={{ alignItems: 'center', padding: 6, gap: 4 }}><Icon name="file" size={20} color={C.accent} /><T numberOfLines={2} style={{ fontSize: 10.5, textAlign: 'center', color: C.muted }}>{a.name}</T></View>
              )}
              {!busy && (
                <Pressable accessibilityRole="button" accessibilityLabel={`${a.name} kaldır`} onPress={() => setAtts(x => x.filter((_, j) => j !== i))} hitSlop={8}
                  style={{ position: 'absolute', top: 4, right: 4, width: 22, height: 22, borderRadius: 11, backgroundColor: 'rgba(0,0,0,0.7)', alignItems: 'center', justifyContent: 'center' }}>
                  <T style={{ fontSize: 12, fontFamily: F.black, lineHeight: 14 }}>✕</T>
                </Pressable>
              )}
            </View>
          ))}
        </ScrollView>
      )}
      {recOn ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 10, paddingTop: 8, paddingBottom: bottom }}>
          <IconButton label="Kaydı iptal et" bg={C.field} onPress={() => stopRec(true)}><Icon name="trash" color={C.danger} /></IconButton>
          <View accessibilityLiveRegion="polite" style={{ flex: 1, height: 44, borderRadius: 22, backgroundColor: C.field, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16 }}>
            <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: C.danger }} />
            <T style={{ fontFamily: F.heavy, fontSize: 15 }}>{fmtDur(rs.durationMillis / 1000)}</T>
            <T numberOfLines={1} style={{ flex: 1, fontSize: 13, color: C.muted }}>Kaydediliyor{secure ? ' · şifreli gidecek' : ''}</T>
          </View>
          <IconButton label="Ses mesajını gönder" bg={C.accent} onPress={() => stopRec(false)}><Icon name="send" size={20} color={C.onAccent} stroke={2.6} /></IconButton>
        </View>
      ) : (
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8, paddingHorizontal: 10, paddingTop: 8, paddingBottom: bottom }}>
        <IconButton label="Dosya ya da fotoğraf ekle" bg={C.field} onPress={() => setSheet(true)}><Icon name="plus" color={C.muted} stroke={2.4} /></IconButton>
        <View style={{ flex: 1, minHeight: 44, borderRadius: 22, backgroundColor: yb ? '#152019' : C.field, borderWidth: yb ? 1 : 0, borderColor: YB_ALTIN, flexDirection: 'row', alignItems: 'center', paddingLeft: 16, paddingRight: 4 }}>
          <YbKarTutam w={74} pay={6} />
          <TextInput
            value={text}
            onChangeText={v => { setText(v); if (v) onTyping(); }}
            onSelectionChange={e => { sel.current = e.nativeEvent.selection; setCaret(e.nativeEvent.selection.end); }}
            // Enter'a basınca gönder (klavyedeki tuş da "Gönder" olur)
            returnKeyType="send"
            submitBehavior="submit"
            onSubmitEditing={() => { go(); }}
            // Web önizlemesi / klavyeli tablet: Enter gönderir, Shift+Enter alt satır
            onKeyPress={Platform.OS === 'web' ? (e: any) => { if (e.nativeEvent?.key === 'Enter' && !e.nativeEvent?.shiftKey && !e.nativeEvent?.isComposing) { e.preventDefault?.(); go(); } } : undefined}
            placeholder={placeholder}
            placeholderTextColor={C.faint}
            accessibilityLabel="Mesaj"
            multiline
            maxLength={4000}
            style={{ flex: 1, color: C.ink, fontFamily: F.regular, fontSize: 15, paddingVertical: 10, maxHeight: 140 }}
          />
          {secure && <View accessibilityLabel="Şifreli gönderilecek" style={{ paddingHorizontal: 4 }}><Icon name="lock" size={15} color={C.online} /></View>}
          <Pressable accessibilityRole="button" accessibilityLabel="Emoji ve GIF" hitSlop={6} onPress={() => setEmo(true)} style={{ width: 36, height: 36, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="smile" size={22} color={C.muted} />
          </Pressable>
        </View>
        {mic && !busy ? (
          <IconButton label="Sesli mesaj kaydet" bg={C.field} onPress={startRec}><Icon name="mic" size={21} color={C.ink} /></IconButton>
        ) : (
          <IconButton label="Gönder" bg={can ? C.accent : C.field} onPress={go}>
            {busy ? <ActivityIndicator color={can ? C.onAccent : C.accent} /> : <Icon name="send" size={20} color={can ? C.onAccent : C.faint} stroke={2.6} />}
          </IconButton>
        )}
      </View>
      )}

      <EmojiSheet open={emo} onClose={() => setEmo(false)} server={server} onPick={x => insert(x)}
        onGif={onGif && !secure ? () => { setEmo(false); setTimeout(onGif, Platform.OS === 'ios' ? 450 : 0); } : undefined} />
      <Modal visible={sheet} transparent animationType="fade" onRequestClose={() => setSheet(false)}>
        <Pressable accessibilityLabel="Kapat" onPress={() => setSheet(false)} style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'flex-end' }}>
          <Pressable style={{ backgroundColor: C.panel, borderTopLeftRadius: 22, borderTopRightRadius: 22, padding: 16, paddingBottom: insets.bottom + 16, gap: 8 }}>
            {[
              { t: 'Galeriden fotoğraf / video', ic: 'screen', on: pickPhotos },
              { t: 'Fotoğraf çek', ic: 'plus', on: takePhoto },
              { t: 'Dosya seç', ic: 'file', on: pickFile },
            ].map(a => (
              <Pressable key={a.t} accessibilityRole="button" onPress={a.on} style={({ pressed }) => ({ height: 52, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, borderRadius: 12, backgroundColor: pressed ? C.hover : C.card })}>
                <Icon name={a.ic} size={20} color={C.accent} /><T style={{ fontFamily: F.heavy, fontSize: 15.5 }}>{a.t}</T>
              </Pressable>
            ))}
            {!!extras?.length && (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 }}>
                {extras.map(a => (
                  <Pressable key={a.t} accessibilityRole="button" onPress={() => { setSheet(false); const t0 = text; if (a.takesText) setText(''); setTimeout(() => a.on(t0), Platform.OS === 'ios' ? 400 : 0); }}
                    style={({ pressed }) => ({ width: '31.5%', paddingVertical: 12, borderRadius: 12, alignItems: 'center', gap: 6, backgroundColor: pressed ? C.hover : C.card })}>
                    <T style={{ fontSize: 20 }}>{a.ic}</T><T style={{ fontFamily: F.heavy, fontSize: 12.5 }}>{a.t}</T>
                  </Pressable>
                ))}
              </View>
            )}
            {secure && <T style={{ fontSize: 12.5, color: C.muted, textAlign: 'center', marginTop: 4 }}>Bu sohbette dosyalar da cihazında şifrelenip gönderilir.</T>}
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}
