// Sunucu etiketlerinin piksel simgelerini ve çift renk eşlerini webden üretir (elle düzenleme):
//   node scripts/etiket-uret.mjs ../kanka-chat/public/index.html  →  src/lib/etiket.gen.ts
import fs from 'node:fs';
const src = fs.readFileSync(process.argv[2] || '../kanka-chat/public/index.html', 'utf8');
const grab = name => { const i = src.indexOf(`const ${name} = {`); if (i < 0) throw new Error(name + ' bulunamadı'); const j = src.indexOf('\n};', i); return new Function(`return ${src.slice(i + `const ${name} = `.length, j + 2)}`)(); };
const SP = grab('TAG_PX_SPRITES'), DUO = grab('TAG_DUO_PAIR');
// Her satırdaki aynı renkli ardışık pikselleri tek dikdörtgen yap: [x, y, genişlik, renk]
const out = {};
for (const [id, sp] of Object.entries(SP)) {
  const rects = [];
  sp.grid.forEach((row, y) => { for (let x = 0; x < row.length;) { const ch = row[x]; if (ch === '.' || !sp.pal[ch]) { x++; continue; } let w = 1; while (x + w < row.length && row[x + w] === ch) w++; rects.push([x, y, w, sp.pal[ch]]); x += w; } });
  out[id] = { ad: sp.name, r: rects };
}
fs.writeFileSync('src/lib/etiket.gen.ts', `// Otomatik üretildi: node scripts/etiket-uret.mjs ../kanka-chat/public/index.html (elle düzenleme)\n` +
  `export const TAG_PX: Record<string, { ad: string; r: [number, number, number, string][] }> = ${JSON.stringify(out)};\n` +
  `export const TAG_DUO: Record<string, string> = ${JSON.stringify(DUO)};\n`);
console.log(Object.keys(out).length, 'piksel simge');
