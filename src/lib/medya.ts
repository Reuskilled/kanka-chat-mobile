// Bir mesajdaki kaydedilebilir medya: fotoğraf/GIF, video, diğer dosyalar (uzun basma menüsü için)
import { abs } from './config';
import { encFileOk } from './encfile';
import type { Medya } from './kaydet';
import type { Msg } from './types';

const VID = /\.(mp4|mov|m4v|webm)(\?|$)/i, IMG = /\.(jpe?g|png|gif|webp|heic)(\?|$)/i;

export function mesajMedyasi(m: Msg, inner?: { f?: unknown } | null): { foto: Medya[]; video: Medya[]; dosya: Medya[]; gif: boolean } {
  const foto: Medya[] = [], video: Medya[] = [], dosya: Medya[] = [];
  let gif = false;
  if (m.enc) {
    for (const f of (Array.isArray(inner?.f) ? inner!.f : []).slice(0, 10)) {
      if (!encFileOk(f)) continue;
      const it: Medya = { enc: f, name: f.n, mime: f.m, tur: /^image\//.test(f.m || '') ? 'foto' : /^video\//.test(f.m || '') ? 'video' : 'dosya' };
      (it.tur === 'foto' ? foto : it.tur === 'video' ? video : dosya).push(it);
    }
    return { foto, video, dosya, gif };
  }
  const img = abs(m.image || null);
  if (img) foto.push({ url: img, tur: 'foto' });
  const g = abs(typeof m.gif === 'string' ? m.gif : m.gif?.url || null);
  if (g) { foto.push({ url: g, name: 'kanka.gif', mime: 'image/gif', tur: 'foto' }); gif = true; }
  for (const f of m.files || []) {
    const u = abs(f.url); if (!u) continue;
    const tur = f.kind === 'image' || (!f.kind && IMG.test(f.name || u)) ? 'foto' : f.kind === 'video' || VID.test(f.name || u) ? 'video' : 'dosya';
    (tur === 'foto' ? foto : tur === 'video' ? video : dosya).push({ url: u, name: f.name, tur });
  }
  return { foto, video, dosya, gif };
}
