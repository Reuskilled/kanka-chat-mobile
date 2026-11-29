// Telefonda enstrüman sesleri: webdeki WebAudio motorunun aynısı, ama notalar önceden hesaplanıp WAV olarak
// önbelleğe yazılır ve expo-audio ile çalınır. WebView'de ses çalmak iPhone'da ses oturumunu değiştirip
// sesli odadaki mikrofonu kesebiliyordu; bu yol uygulamanın kendi ses ayarını kullanır.
const SR = 22050;
const mtof = (n: number) => 440 * 2 ** ((n - 69) / 12);

// RBJ biquad (alçak/yüksek/bant geçiren), frekans çağıran tarafından örnek örnek değiştirilebilir
function biquad(type: 'lowpass' | 'highpass' | 'bandpass', q = 0.707) {
  let b0 = 0, b1 = 0, b2 = 0, a1 = 0, a2 = 0, x1 = 0, x2 = 0, y1 = 0, y2 = 0, lf = -1;
  const set = (f: number) => {
    if (f === lf) return; lf = f;
    const w = 2 * Math.PI * Math.min(f, SR * 0.45) / SR, cs = Math.cos(w), al = Math.sin(w) / (2 * q), a0 = 1 + al;
    if (type === 'lowpass') { b0 = (1 - cs) / 2; b1 = 1 - cs; b2 = b0; } else if (type === 'highpass') { b0 = (1 + cs) / 2; b1 = -(1 + cs); b2 = b0; } else { b0 = al; b1 = 0; b2 = -al; }
    b0 /= a0; b1 /= a0; b2 /= a0; a1 = (-2 * cs) / a0; a2 = (1 - al) / a0;
  };
  return { set, run: (x: number) => { const y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; return y; } };
}
const expRamp = (t: number, v0: number, v1: number, dur: number) => (t >= dur ? v1 : v0 * (v1 / v0) ** (t / dur));

function render(i: string, n: number): Float32Array {
  if (i === 'gitar' || i === 'bas') {
    const bass = i === 'bas', f = mtof(n), len = Math.floor(SR * (bass ? 2.2 : 2.6)), P = Math.max(2, Math.round(SR / f));
    const out = new Float32Array(len), ring = new Float32Array(P);
    for (let k = 0; k < P; k++) ring[k] = (Math.random() * 2 - 1) * (bass ? 0.6 : 0.8);
    if (bass) for (let r = 0; r < 2; r++) for (let k = 1; k < P; k++) ring[k] = (ring[k] + ring[k - 1]) / 2;
    const damp = bass ? 0.996 : 0.9965 - Math.max(0, n - 64) * 0.0004, lp = biquad('lowpass'); lp.set(bass ? 1400 : 5200);
    for (let k = 0, j = 0; k < len; k++) { const a = ring[j], b = ring[(j + 1) % P]; out[k] = lp.run(a) * (bass ? 1.1 : 0.75); ring[j] = (a + b) * 0.5 * damp; j = (j + 1) % P; }
    return out;
  }
  if (i === 'piyano') {
    const f = mtof(n), dur = 2.4 - Math.max(0, n - 60) * 0.02, len = Math.floor(SR * dur), out = new Float32Array(len);
    const H = [[1, 1], [2, 0.42], [3, 0.2], [4, 0.1], [5, 0.05]];
    for (let k = 0; k < len; k++) {
      const t = k / SR, env = t < 0.005 ? (t / 0.005) * 0.5 : t < 0.35 ? expRamp(t - 0.005, 0.5, 0.18, 0.345) : expRamp(t - 0.35, 0.18, 0.0001, dur - 0.35);
      let s = 0;
      for (let h = 0; h < H.length; h++) { const ph = (f * H[h][0] * (1 + h * 0.0006) * t) % 1; s += H[h][1] * (h ? Math.sin(2 * Math.PI * ph) : 1 - 4 * Math.abs(ph - 0.5)); }
      out[k] = s * env;
    }
    return out;
  }
  if (i === 'synth') {
    const f = mtof(n), len = Math.floor(SR * 1.2), out = new Float32Array(len), lp = biquad('lowpass', 6);
    for (let k = 0; k < len; k++) {
      const t = k / SR, cut = t < 0.05 ? expRamp(t, 400, 3800, 0.05) : expRamp(t - 0.05, 3800, 900, 0.55);
      if (k % 32 === 0) lp.set(cut);
      const s = ((f * t) % 1) * 2 - 1 + ((f * 1.006 * t) % 1) * 2 - 1;
      const env = t < 0.01 ? (t / 0.01) * 0.22 : expRamp(t - 0.01, 0.22, 0.0001, 1.09);
      out[k] = lp.run(s) * env;
    }
    return out;
  }
  // davul
  const len = Math.floor(SR * 1.2), out = new Float32Array(len), noise = () => Math.random() * 2 - 1;
  if (n === 36 || n === 45) {
    const f0 = n === 36 ? 150 : 220, f1 = n === 36 ? 45 : 110, dec = n === 36 ? 0.45 : 0.35; let ph = 0;
    for (let k = 0; k < len; k++) { const t = k / SR, fr = expRamp(t, f0, f1, 0.18); ph += fr / SR; out[k] = Math.sin(2 * Math.PI * ph) * expRamp(t, 1.1, 0.0001, dec) * (t < 0.5 ? 1 : 0); }
  } else if (n === 38 || n === 39) {
    const hp = biquad('highpass'); hp.set(n === 39 ? 1200 : 900); const dec = n === 39 ? 0.15 : 0.22;
    for (let k = 0; k < len; k++) { const t = k / SR; let s = t < 0.3 ? hp.run(noise()) * expRamp(t, 0.7, 0.0001, dec) : 0; if (n === 38 && t < 0.2) s += (1 - 4 * Math.abs(((190 * t) % 1) - 0.5)) * expRamp(t, 0.5, 0.0001, 0.12); out[k] = s; }
  } else {
    const f = biquad(n === 51 ? 'bandpass' : 'highpass'); f.set(n === 51 ? 6000 : 7000);
    const a = n === 49 ? 0.5 : 0.35, dec = n === 42 ? 0.06 : n === 46 ? 0.35 : n === 51 ? 0.5 : 1.1;
    for (let k = 0; k < len; k++) { const t = k / SR; out[k] = f.run(noise()) * expRamp(t, a, 0.0001, dec); }
  }
  return out;
}

// 16 bit mono WAV
export function noteWav(i: string, n: number): Uint8Array {
  const d = render(i, n);
  let peak = 0; for (let k = 0; k < d.length; k++) peak = Math.max(peak, Math.abs(d[k]));
  const g = peak > 0.98 ? 0.98 / peak : 1, len = d.length, buf = new ArrayBuffer(44 + len * 2), v = new DataView(buf);
  const w = (o: number, s: string) => { for (let k = 0; k < s.length; k++) v.setUint8(o + k, s.charCodeAt(k)); };
  w(0, 'RIFF'); v.setUint32(4, 36 + len * 2, true); w(8, 'WAVE'); w(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, SR, true); v.setUint32(28, SR * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, len * 2, true);
  for (let k = 0; k < len; k++) v.setInt16(44 + k * 2, Math.max(-1, Math.min(1, d[k] * g)) * 0x7fff, true);
  return new Uint8Array(buf);
}
