// iOS imzalama hazırlığı (GitHub Actions macOS makinesinde çalışır). Mac'e ve Xcode arayüzüne gerek bırakmaz.
// App Store Connect API anahtarıyla: uygulama kimliğini (bundle ID) ve yetkilerini hazırlar, dağıtım sertifikasını
// (bizim özel anahtarımıza ait olanı) bulur ya da oluşturur, App Store profilini bulur ya da oluşturur ve dosyalara yazar.
// Gerekenler (GitHub sırları): ASC_KEY_ID, ASC_ISSUER_ID, ASC_KEY (.p8 içeriği), IOS_DIST_KEY (dağıtım özel anahtarı, PEM)
// Kullanım: node scripts/ios-imza.mjs <çıktı klasörü>
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const BUNDLE = process.env.IOS_BUNDLE || 'com.kanka.chat';
const PROFILE_NAME = process.env.IOS_PROFILE_NAME || 'Kanka Chat App Store (CI)';
const out = process.argv[2] || 'imza';
const need = k => { const v = process.env[k]; if (!v) { console.error(`Eksik sır: ${k}`); process.exit(2); } return v; };
const KEY_ID = need('ASC_KEY_ID'), ISSUER = need('ASC_ISSUER_ID'), P8 = need('ASC_KEY').replace(/\\n/g, '\n'), DIST = need('IOS_DIST_KEY').replace(/\\n/g, '\n');
fs.mkdirSync(out, { recursive: true });

const b64u = b => Buffer.from(b).toString('base64url');
function jwt() {
  const now = Math.floor(Date.now() / 1000);
  const h = b64u(JSON.stringify({ alg: 'ES256', kid: KEY_ID, typ: 'JWT' })), p = b64u(JSON.stringify({ iss: ISSUER, iat: now, exp: now + 15 * 60, aud: 'appstoreconnect-v1' }));
  const s = crypto.sign('sha256', Buffer.from(h + '.' + p), { key: P8, dsaEncoding: 'ieee-p1363' });
  return h + '.' + p + '.' + b64u(s);
}
async function api(method, url, body) {
  const r = await fetch('https://api.appstoreconnect.apple.com' + url, { method, headers: { Authorization: 'Bearer ' + jwt(), 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const t = await r.text(); let j = {}; try { j = t ? JSON.parse(t) : {}; } catch {}
  if (!r.ok) { const e = (j.errors || []).map(x => `${x.title}: ${x.detail}`).join(' | ') || t.slice(0, 300); throw new Error(`${method} ${url.split('?')[0]} → ${r.status} ${e}`); }
  return j;
}

// 1) Uygulama kimlikleri ve yetkileri (In-App Purchase varsayılan olarak açıktır). Ekran paylaşımı eklentisi: <bundle>.broadcast
const EXT = BUNDLE + '.broadcast', GROUP = 'group.com.kanka.chat';
const EXT_PROFILE_NAME = process.env.IOS_EXT_PROFILE_NAME || 'Kanka Chat Yayin App Store (CI)';
async function ensureBundle(identifier, name, want) {
  let b = (await api('GET', `/v1/bundleIds?filter[identifier]=${encodeURIComponent(identifier)}&filter[platform]=IOS&limit=5`)).data?.find(x => x.attributes.identifier === identifier);
  if (!b) { b = (await api('POST', '/v1/bundleIds', { data: { type: 'bundleIds', attributes: { identifier, name, platform: 'IOS' } } })).data; console.log('Uygulama kimliği oluşturuldu:', identifier); }
  else console.log('Uygulama kimliği var:', identifier);
  const caps = (await api('GET', `/v1/bundleIds/${b.id}/bundleIdCapabilities`)).data.map(x => x.attributes.capabilityType);
  for (const c of want) {
    if (caps.includes(c)) continue;
    await api('POST', '/v1/bundleIdCapabilities', { data: { type: 'bundleIdCapabilities', attributes: { capabilityType: c }, relationships: { bundleId: { data: { type: 'bundleIds', id: b.id } } } } });
    console.log('Yetki açıldı:', identifier, c);
  }
  return b;
}
const bid = await ensureBundle(BUNDLE, 'Kanka Chat', ['PUSH_NOTIFICATIONS', 'ASSOCIATED_DOMAINS', 'APP_GROUPS']);
const extBid = await ensureBundle(EXT, 'Kanka Chat Yayin', ['APP_GROUPS']);

// 2) Dağıtım sertifikası: bizim özel anahtarımızın açık anahtarıyla eşleşen
const myPub = crypto.createPublicKey(DIST).export({ type: 'spki', format: 'der' }).toString('base64');
const certs = (await api('GET', '/v1/certificates?filter[certificateType]=DISTRIBUTION,IOS_DISTRIBUTION&limit=200')).data || [];
let cert = certs.find(c => { try { return new crypto.X509Certificate(Buffer.from(c.attributes.certificateContent, 'base64')).publicKey.export({ type: 'spki', format: 'der' }).toString('base64') === myPub; } catch { return false; } });
if (!cert) {
  const keyFile = path.join(out, 'dist.key'); fs.writeFileSync(keyFile, DIST, { mode: 0o600 });
  const csr = execFileSync('openssl', ['req', '-new', '-key', keyFile, '-subj', '/CN=Kanka Chat CI/O=Kanka/C=TR'], { encoding: 'utf8' });
  fs.rmSync(keyFile);
  try { cert = (await api('POST', '/v1/certificates', { data: { type: 'certificates', attributes: { certificateType: 'DISTRIBUTION', csrContent: csr } } })).data; }
  catch (e) { if (/maximum|limit/i.test(e.message)) console.error('Apple dağıtım sertifikası sınırına ulaşılmış. developer.apple.com › Certificates bölümünden kullanılmayan bir "Apple Distribution" sertifikasını iptal et.'); throw e; }
  console.log('Dağıtım sertifikası oluşturuldu, bitiş:', cert.attributes.expirationDate);
} else console.log('Dağıtım sertifikası var, bitiş:', cert.attributes.expirationDate);
fs.writeFileSync(path.join(out, 'dist.cer'), Buffer.from(cert.attributes.certificateContent, 'base64'));

// 3) App Store profilleri: bu sertifikayı içeren, geçerli olan; yoksa yenisi
function profileText(p) {
  const f = path.join(out, 'tmp.mobileprovision'); fs.writeFileSync(f, Buffer.from(p.attributes.profileContent, 'base64'));
  const run = (cmd, args) => { try { return execFileSync(cmd, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); } catch { return ''; } };
  try { return run('security', ['cms', '-D', '-i', f]) || run('openssl', ['smime', '-inform', 'der', '-verify', '-noverify', '-in', f]); } finally { fs.rmSync(f, { force: true }); }
}
const hasGroup = p => profileText(p).includes(GROUP);
async function ensureProfile(b, name, needGroup) {
  const list = await api('GET', `/v1/profiles?filter[name]=${encodeURIComponent(name)}&include=certificates,bundleId&limit=20`);
  let prof = (list.data || []).find(p => p.attributes.profileState === 'ACTIVE' && p.relationships?.certificates?.data?.some(c => c.id === cert.id) && p.relationships?.bundleId?.data?.id === b.id
    && Date.parse(p.attributes.expirationDate) > Date.now() + 7 * 864e5);
  // App Group sonradan atandıysa eski profilde yoktur: yenisini al
  if (prof && needGroup && !hasGroup(prof)) { console.log('Profilde App Group yok, yenileniyor:', name); prof = null; }
  if (!prof) {
    for (const p of list.data || []) { try { await api('DELETE', `/v1/profiles/${p.id}`); console.log('Eski profil silindi:', name); } catch {} }
    prof = (await api('POST', '/v1/profiles', { data: { type: 'profiles', attributes: { name, profileType: 'IOS_APP_STORE' },
      relationships: { bundleId: { data: { type: 'bundleIds', id: b.id } }, certificates: { data: [{ type: 'certificates', id: cert.id }] } } } })).data;
    console.log('App Store profili oluşturuldu:', name);
  } else console.log('App Store profili var:', name);
  return prof;
}
const prof = await ensureProfile(bid, PROFILE_NAME, true);
fs.writeFileSync(path.join(out, 'profil.mobileprovision'), Buffer.from(prof.attributes.profileContent, 'base64'));
fs.writeFileSync(path.join(out, 'profil.json'), JSON.stringify({ name: prof.attributes.name, uuid: prof.attributes.uuid, bundle: BUNDLE }));
console.log('Hazır:', prof.attributes.name, prof.attributes.uuid);

// Ekran paylaşımı eklentisi: iki profilde de App Group varsa eklentiyle derlenir, yoksa eklentisiz (derleme bozulmaz)
let yayin = { ok: false, neden: '' };
try {
  const ep = await ensureProfile(extBid, EXT_PROFILE_NAME, true);
  const a = hasGroup(prof), e = hasGroup(ep);
  if (a && e) {
    fs.writeFileSync(path.join(out, 'eklenti.mobileprovision'), Buffer.from(ep.attributes.profileContent, 'base64'));
    yayin = { ok: true, name: ep.attributes.name, uuid: ep.attributes.uuid, bundle: EXT };
  } else yayin.neden = `App Group (${GROUP}) atanmamış: ${[!a && BUNDLE, !e && EXT].filter(Boolean).join(', ')}`;
} catch (err) { yayin.neden = String(err.message || err); }
fs.writeFileSync(path.join(out, 'yayin.json'), JSON.stringify(yayin));
console.log(yayin.ok ? 'Ekran paylaşımı eklentisi: hazır' : 'Ekran paylaşımı eklentisi: kapalı (' + yayin.neden + ')');
