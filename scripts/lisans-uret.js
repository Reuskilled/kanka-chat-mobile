// Açık kaynak lisansları: package.json'daki bağımlılıklar ve onların bağımlılıkları (geliştirme araçları hariç).
// Her paketin adı, sürümü, lisansı, telif satırı; lisans metinleri türüne göre bir kez.
// Çıktı: src/lib/lisanslar.gen.json. Kullanım: node scripts/lisans-uret.js (npm ci sonrası)
const fs = require('fs'), path = require('path');
const kok = path.join(__dirname, '..'), nm = path.join(kok, 'node_modules');
const pkgOku = d => { try { return JSON.parse(fs.readFileSync(path.join(d, 'package.json'), 'utf8')); } catch { return null; } };
function bul(ad, from) { // node çözümleme: yukarı doğru node_modules
  let d = from;
  while (true) { const c = path.join(d, 'node_modules', ad); if (fs.existsSync(path.join(c, 'package.json'))) return c; const u = path.dirname(d); if (u === d) return null; d = u; }
}
const gorulen = new Map(), kuyruk = [];
const ana = pkgOku(kok);
for (const ad of Object.keys(ana.dependencies || {})) kuyruk.push([ad, kok]);
while (kuyruk.length) {
  const [ad, from] = kuyruk.shift(); const d = bul(ad, from); if (!d || gorulen.has(d)) continue;
  const p = pkgOku(d); if (!p) continue; gorulen.set(d, p);
  for (const x of Object.keys({ ...(p.dependencies || {}), ...(p.optionalDependencies || {}) })) kuyruk.push([x, d]);
}
const LIS_DOSYA = /^(licen[cs]e|copying)(\.(md|txt))?$/i;
const metinler = {}, paketler = [];
for (const [d, p] of gorulen) {
  let lis = typeof p.license === 'string' ? p.license : p.license?.type || (Array.isArray(p.licenses) ? p.licenses.map(l => l.type || l).join(' OR ') : 'Bilinmiyor');
  const f = fs.readdirSync(d).find(x => LIS_DOSYA.test(x));
  const metin = f ? fs.readFileSync(path.join(d, f), 'utf8').replace(/\r/g, '').trim() : '';
  const telif = (metin.match(/^\s*(?:\(c\)|©)?\s*Copyright[^\n]*$/gim) || []).map(x => x.trim()).slice(0, 4);
  // Lisans metni türüne göre bir kez: telif satırları çıkarılmış hali anahtar
  const govde = metin.replace(/^\s*(?:\(c\)|©)?\s*Copyright[^\n]*$/gim, '').replace(/\n{3,}/g, '\n\n').trim();
  let mk = null;
  if (govde) { mk = Object.keys(metinler).find(k => metinler[k] === govde) || `${lis}#${Object.keys(metinler).length}`; metinler[mk] = govde; }
  paketler.push({ ad: p.name, s: p.version, l: lis, t: telif, m: mk, u: typeof p.repository === 'string' ? p.repository : p.repository?.url || p.homepage || null });
}
paketler.sort((a, b) => a.ad.localeCompare(b.ad));
fs.writeFileSync(path.join(kok, 'src', 'lib', 'lisanslar.gen.json'), JSON.stringify({ paketler, metinler }));
console.log(paketler.length, 'paket,', Object.keys(metinler).length, 'farklı lisans metni,', Math.round(fs.statSync(path.join(kok, 'src/lib/lisanslar.gen.json')).size / 1024), 'KB');
const tur = {}; for (const p of paketler) tur[p.l] = (tur[p.l] || 0) + 1; console.log(tur);
