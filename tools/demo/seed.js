// Tanıtım videosu için boş yerel sunucuda demo hesap açar (sadece CI'da, yerel test verisi)
const { io } = require(process.argv[2]);
const s = io('http://localhost:3313', { transports: ['websocket'] });
const em = (ev, d) => new Promise(r => s.emit(ev, d, r));
s.on('connect', async () => {
  const r = await em('register', { name: 'Deniz', password: process.env.DEMO_PW, email: 'deniz@example.com', terms: true, dob: '1998-05-05' });
  console.log('kayıt:', r.error || 'tamam');
  process.exit(r.error ? 1 : 0);
});
