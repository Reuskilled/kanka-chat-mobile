// Web önizlemesi: kaydetme tarayıcı indirmesi olarak çalışır
import { encBytes, type EncFile } from './encfile';

export type Medya = { url?: string | null; enc?: EncFile; name?: string; mime?: string; tur: 'foto' | 'video' | 'dosya' };

export async function yereleIndir(m: Medya): Promise<string> {
  if (m.enc) return URL.createObjectURL(new Blob([(await encBytes(m.enc)) as BlobPart], { type: m.mime || 'application/octet-stream' }));
  return m.url || '';
}
function indir(uri: string, ad?: string) { const a = document.createElement('a'); a.href = uri; a.download = ad || 'kanka'; document.body.appendChild(a); a.click(); a.remove(); }
export async function galeriyeKaydet(list: Medya[]): Promise<number> { for (const m of list) indir(await yereleIndir(m), m.name); return list.length; }
export async function paylas(m: Medya): Promise<void> { indir(await yereleIndir(m), m.name); }
