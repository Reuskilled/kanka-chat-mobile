// Rozet ya da başarıma dokununca açılan ayrıntı sayfası (webdeki rozet paneliyle aynı içerik):
// büyük madalya, nadirlik, ne için verildiği, ne zaman kazanıldı, kaç kullanıcıda var, kimlerde var.
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { ask, getState, openUser, useKanka } from '@/lib/kanka';
import { C, F } from '@/lib/theme';
import { NADIRLIK, ROZET_NADIR, ROZET_NASIL, ROZET_SINIRLI, BASARIM_AD, BASARIM_NASIL, KADEME } from '@/lib/rozet.gen';
import { Sheet } from './AdminUI';
import { T } from './ui';
import { Avatar } from './Avatar';
import { Medal } from './Medal';

type BStat = { count?: number; total?: number; sample?: string[]; earned?: number | null; by?: string | null; betaGiven?: number; error?: string };
const tarih = (t: number) => new Date(t).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });

export function RozetSayfasi({ k, owner, onClose }: { k: string | null; owner: string; onClose: () => void }) {
  const info = useKanka(s => (k ? s.badgeInfo[k] : undefined));
  const u = useKanka(s => s.users[owner]);
  const isim = (n: string) => getState().users[n]?.displayName || n;
  const [res, setRes] = useState<{ key: string; r: BStat } | null>(null);
  useEffect(() => { if (k) ask<BStat>('badgeStats', { badge: k, owner }).then(r => setRes({ key: k + '|' + owner, r: r || { error: 'Yüklenemedi' } })); }, [k, owner]);
  if (!k) return null;
  const st = res?.key === k + '|' + owner ? res.r : null;
  const ach = u?.ach?.[k], tier = ach ? ach[0] : 0, kd = tier ? KADEME[tier] : null;
  const got = (u?.badges || []).includes(k) || tier > 0;
  const r = ROZET_NADIR[k] ?? 0, [rarAd, rarRenk] = NADIRLIK[r] || NADIRLIK[0];
  const ad = BASARIM_AD[k] || info?.[1] || k;
  const aciklama = got ? info?.[2] || ROZET_NASIL[k] || '' : BASARIM_NASIL[k] || ROZET_NASIL[k] || '';
  const pct = st?.total ? ((st.count || 0) / st.total) * 100 : 0, pctT = pct === 0 ? '0' : pct < 1 ? '<1' : String(Math.round(pct));
  const betaNo = k === 'beta' && got ? (u as { betaNo?: number } | undefined)?.betaNo : undefined;
  const more = st?.sample ? (st.count || 0) - st.sample.length - (got ? 1 : 0) : 0;
  return (
    <Sheet open onClose={onClose}>
      <View style={{ alignItems: 'center', gap: 8, paddingTop: 4 }}>
        <View style={{ width: 150, height: 150, alignItems: 'center', justifyContent: 'center' }}>
          <View style={{ position: 'absolute', width: 140, height: 140, borderRadius: 70, backgroundColor: rarRenk, opacity: got ? 0.16 : 0.06 }} />
          <View style={{ opacity: got ? 1 : 0.35 }}><Medal k={k} size={104} still={!got} /></View>
        </View>
        <T accessibilityRole="header" style={{ fontFamily: F.black, fontSize: 24, textAlign: 'center' }}>{ad}</T>
        <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap', justifyContent: 'center' }}>
          <View style={{ paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, backgroundColor: rarRenk + '26' }}><T style={{ fontFamily: F.black, fontSize: 12, color: rarRenk, letterSpacing: 0.5 }}>{rarAd.toUpperCase()}</T></View>
          {!!kd && <View style={{ paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, backgroundColor: kd[1] + '26' }}><T style={{ fontFamily: F.black, fontSize: 12, color: kd[1] }}>{kd[0].toUpperCase()}</T></View>}
          {!!ROZET_SINIRLI[k] && <View style={{ paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, backgroundColor: 'rgba(255,90,120,0.16)' }}><T style={{ fontFamily: F.black, fontSize: 12, color: '#ff6b8a' }}>SINIRLI</T></View>}
          {!got && <View style={{ paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, backgroundColor: C.card }}><T style={{ fontFamily: F.black, fontSize: 12, color: C.muted }}>🔒 KİLİTLİ</T></View>}
        </View>
        {!!aciklama && <T style={{ textAlign: 'center', color: C.ink2, fontSize: 15, lineHeight: 21, paddingHorizontal: 8 }}>{aciklama}</T>}
      </View>

      {!st ? <T style={{ textAlign: 'center', color: C.faint, fontSize: 13 }}>Yükleniyor…</T> : st.error ? null : <>
        {k === 'beta' && (
          <View style={{ padding: 14, borderRadius: 14, backgroundColor: C.card, gap: 8 }}>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
              <T style={{ fontFamily: F.black, fontSize: 20 }}>{betaNo ? `#${betaNo}` : `${Math.min(300, st.betaGiven || 0)} / 300`}</T>
              <T style={{ flex: 1, color: C.muted, fontSize: 13 }}>{(st.betaGiven || 0) >= 300 ? '300 rozetin hepsi dağıtıldı' : betaNo ? `${st.betaGiven} / 300 dağıtıldı` : 'rozet dağıtıldı'}</T>
            </View>
            <View style={{ height: 6, borderRadius: 3, backgroundColor: C.field, overflow: 'hidden' }}><View style={{ height: 6, width: `${Math.round(((betaNo || Math.min(300, st.betaGiven || 0)) / 300) * 100)}%`, backgroundColor: rarRenk }} /></View>
          </View>
        )}
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {got && !!st.earned && (
            <View style={{ flex: 1, padding: 12, borderRadius: 14, backgroundColor: C.card, gap: 2 }}>
              <T style={{ fontSize: 12, color: C.muted }}>Kazanıldı</T>
              <T style={{ fontFamily: F.black, fontSize: 15 }}>{tarih(st.earned)}</T>
              {!!st.by && <T style={{ fontSize: 12, color: C.muted }}>veren: {isim(st.by)}</T>}
            </View>
          )}
          <View style={{ flex: 1, padding: 12, borderRadius: 14, backgroundColor: C.card, gap: 2 }}>
            <T style={{ fontSize: 12, color: C.muted }}>Kimde var</T>
            <T style={{ fontFamily: F.black, fontSize: 15 }}>{st.count ? `%${pctT} kullanıcıda` : 'Henüz kimsede yok'}</T>
            {!!st.count && <T style={{ fontSize: 12, color: C.muted }}>{st.count.toLocaleString('tr-TR')} kişi</T>}
          </View>
        </View>
        {!!st.sample?.length && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 14, backgroundColor: C.card }}>
            <View style={{ flexDirection: 'row' }}>
              {st.sample.map((n, i) => (
                <Pressable key={n} accessibilityRole="button" accessibilityLabel={`${isim(n)} profilini aç`} onPress={() => { onClose(); openUser(n); }} style={{ marginLeft: i ? -10 : 0, borderRadius: 20, borderWidth: 2, borderColor: C.card }}>
                  <Avatar name={n} size={32} />
                </Pressable>
              ))}
            </View>
            <T style={{ flex: 1, fontSize: 13, color: C.ink2 }} numberOfLines={2}>
              <T style={{ fontFamily: F.black, fontSize: 13 }}>{st.sample.slice(0, 2).map(isim).join(', ')}</T>
              {more > 0 ? ` ve ${more.toLocaleString('tr-TR')} kişi daha bu rozete sahip` : st.sample.length > 2 ? ' ve 1 kişi daha bu rozete sahip' : ' de bu rozete sahip'}
            </T>
          </View>
        )}
      </>}
    </Sheet>
  );
}
