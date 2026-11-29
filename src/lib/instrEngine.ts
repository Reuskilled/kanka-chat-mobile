// Enstrüman ses motoru: webdeki ile aynı (Karplus-Strong gitar/bas, piyano, synth, davul). WebAudio ister:
// telefonda görünmez bir WebView'in içinde, web önizlemesinde doğrudan tarayıcıda çalışır.
export const INSTR_JS = String.raw`
var insCtx=null,insOut=null,insBufs=new Map();
function insAc(){if(!insCtx){insCtx=new(window.AudioContext||window.webkitAudioContext)();insOut=insCtx.createDynamicsCompressor();insOut.threshold.value=-14;insOut.ratio.value=4;insOut.connect(insCtx.destination);}if(insCtx.state==='suspended')insCtx.resume().catch(function(){});return insCtx;}
function mtof(n){return 440*Math.pow(2,(n-69)/12);}
function ksBuf(n,bass){var k=(bass?'b':'g')+n;if(insBufs.has(k))return insBufs.get(k);var ac=insAc(),sr=ac.sampleRate,f=mtof(n),len=Math.floor(sr*(bass?2.2:2.6)),P=Math.max(2,Math.round(sr/f));var buf=ac.createBuffer(1,len,sr),d=buf.getChannelData(0),ring=new Float32Array(P);for(var i=0;i<P;i++)ring[i]=(Math.random()*2-1)*(bass?0.6:0.8);if(bass)for(var r=0;r<2;r++)for(var i2=1;i2<P;i2++)ring[i2]=(ring[i2]+ring[i2-1])/2;var damp=bass?0.996:0.9965-Math.max(0,n-64)*0.0004;for(var i3=0,j=0;i3<len;i3++){var a=ring[j],b=ring[(j+1)%P];d[i3]=a;ring[j]=(a+b)*0.5*damp;j=(j+1)%P;}insBufs.set(k,buf);if(insBufs.size>160)insBufs.delete(insBufs.keys().next().value);return buf;}
function noiseSrc(ac,dur){var b=ac.createBuffer(1,Math.floor(ac.sampleRate*dur),ac.sampleRate),d=b.getChannelData(0);for(var i=0;i<d.length;i++)d[i]=Math.random()*2-1;var s=ac.createBufferSource();s.buffer=b;return s;}
function drumHit(ac,out,n,amp,t){function env(node,a,dec){var g=ac.createGain();g.gain.setValueAtTime(amp*a,t);g.gain.exponentialRampToValueAtTime(0.0001,t+dec);node.connect(g);g.connect(out);return g;}
if(n===36||n===45){var o=ac.createOscillator();o.type='sine';var f0=n===36?150:220,f1=n===36?45:110;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+0.18);env(o,1.1,n===36?0.45:0.35);o.start(t);o.stop(t+0.5);}
else if(n===38||n===39){var ns=noiseSrc(ac,0.3),hp=ac.createBiquadFilter();hp.type='highpass';hp.frequency.value=n===39?1200:900;ns.connect(hp);env(hp,0.7,n===39?0.15:0.22);ns.start(t);if(n===38){var o2=ac.createOscillator();o2.type='triangle';o2.frequency.value=190;env(o2,0.5,0.12);o2.start(t);o2.stop(t+0.2);}}
else{var ns2=noiseSrc(ac,1.2),hp2=ac.createBiquadFilter();hp2.type=n===51?'bandpass':'highpass';hp2.frequency.value=n===51?6000:7000;ns2.connect(hp2);env(hp2,n===49?0.5:0.35,n===42?0.06:n===46?0.35:n===51?0.5:1.1);ns2.start(t);}}
function insPlay(i,n,v){var ac=insAc(),t=ac.currentTime,g=ac.createGain();g.connect(insOut);var amp=Math.max(0,Math.min(1,v));
if(i==='gitar'||i==='bas'){var src=ac.createBufferSource();src.buffer=ksBuf(n,i==='bas');var lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=i==='bas'?1400:5200;src.connect(lp);lp.connect(g);g.gain.value=amp*(i==='bas'?1.1:0.75);src.start(t);src.stop(t+3);}
else if(i==='piyano'){var f=mtof(n),dur=2.4-Math.max(0,n-60)*0.02;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(amp*0.5,t+0.005);g.gain.exponentialRampToValueAtTime(amp*0.18,t+0.35);g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
[[1,1],[2,0.42],[3,0.2],[4,0.1],[5,0.05]].forEach(function(x,idx){var o=ac.createOscillator(),og=ac.createGain();o.type=idx?'sine':'triangle';o.frequency.value=f*x[0]*(1+idx*0.0006);og.gain.value=x[1];o.connect(og);og.connect(g);o.start(t);o.stop(t+dur);});}
else if(i==='synth'){var f2=mtof(n),o1=ac.createOscillator(),o3=ac.createOscillator(),lp2=ac.createBiquadFilter();o1.type='sawtooth';o3.type='sawtooth';o1.frequency.value=f2;o3.frequency.value=f2*1.006;lp2.type='lowpass';lp2.Q.value=6;lp2.frequency.setValueAtTime(400,t);lp2.frequency.exponentialRampToValueAtTime(3800,t+0.05);lp2.frequency.exponentialRampToValueAtTime(900,t+0.6);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(amp*0.22,t+0.01);g.gain.exponentialRampToValueAtTime(0.0001,t+1.1);o1.connect(lp2);o3.connect(lp2);lp2.connect(g);o1.start(t);o3.start(t);o1.stop(t+1.2);o3.stop(t+1.2);}
else if(i==='davul')drumHit(ac,g,n,amp,t);
setTimeout(function(){try{g.disconnect();}catch(e){}},3500);}
`;
export const INSTR_HTML = `<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width"></head><body><script>${INSTR_JS}
function onMsg(e){try{var d=JSON.parse(e.data);if(d&&d.i)insPlay(d.i,d.n,d.v);}catch(x){}}
window.addEventListener('message',onMsg);document.addEventListener('message',onMsg);</script></body></html>`;

export const INSTRS: [string, string, string][] = [['gitar', 'Gitar', '🎸'], ['piyano', 'Piyano', '🎹'], ['bas', 'Bas', '🎻'], ['davul', 'Davul', '🥁'], ['synth', 'Synth', '🎛️']];
export const DRUMS: [number, string][] = [[36, 'Kick'], [38, 'Snare'], [42, 'Hi-hat'], [46, 'Açık hat'], [45, 'Tom'], [49, 'Zil'], [39, 'Alkış'], [51, 'Ride']];

// Motorun çalacağı yer (InstrHost bağlanınca dolar)
let sink: ((i: string, n: number, v: number) => void) | null = null;
export const setInstrSink = (f: typeof sink) => { sink = f; };
export const playNote = (i: string, n: number, v: number) => { try { sink?.(i, n, v); } catch {} };
// Panel açılınca o enstrümanın notaları boşta hazırlanır (ilk basışta gecikme olmasın)
let warmer: ((i: string, ns: number[]) => void) | null = null;
export const setInstrWarmer = (f: typeof warmer) => { warmer = f; };
export const warmNotes = (i: string, ns: number[]) => { try { warmer?.(i, ns); } catch {} };
