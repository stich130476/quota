// Zecca: legge il prezzo di VWCE sulla LS Exchange (Onvista) e lo aggiunge a giornata.json.
// Solo prezzi pubblici dell'ETF: nessun dato personale.
import fs from 'node:fs';
const F = 'giornata.json';
let g = { giorni: {} };
try { g = JSON.parse(fs.readFileSync(F, 'utf8')); } catch {}
const r = await fetch('https://api.onvista.de/api/v1/instruments/FUND/156424987/snapshot', { headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' } });
if (!r.ok) { console.log('Onvista ha risposto', r.status); process.exit(0); }
const s = await r.json();
const q = (s?.quoteList?.list || []).find(x => x?.market?.name === 'LS Exchange' && x.isoCurrency === 'EUR' && +x.last > 0);
if (!q) { console.log('Nessun prezzo LS Exchange'); process.exit(0); }
const t = new Date(q.datetimeLast);
if (isNaN(t)) { console.log('Data non valida'); process.exit(0); }
const part = o => new Intl.DateTimeFormat('it-IT', { timeZone: 'Europe/Rome', ...o }).format(t);
const d = `${part({ year: 'numeric' })}-${part({ month: '2-digit' })}-${part({ day: '2-digit' })}`;
const h = part({ hour: '2-digit', minute: '2-digit', hour12: false });
g.giorni ||= {};
const day = (g.giorni[d] ||= []);
if (!day.some(x => x.h === h)) { day.push({ h, p: +(+q.last).toFixed(4) }); day.sort((a, b) => (a.h < b.h ? -1 : 1)); }
const keep = Object.keys(g.giorni).sort().slice(-7);
g.giorni = Object.fromEntries(keep.map(k => [k, g.giorni[k]]));
g.agg = new Date().toISOString();
fs.writeFileSync(F, JSON.stringify(g, null, 1) + '\n');
console.log('Salvato', d, h, q.last);
