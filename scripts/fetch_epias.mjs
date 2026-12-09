// Re-pull the EPIAS inputs for another week through the official API.
// Needs a free EPIAS Transparency account. Usage (Node 18+):
//   EPIAS_USER=you@example.com EPIAS_PASS=... node scripts/fetch_epias.mjs 2026-12-01 2026-12-07
// Gets a TGT from the CAS ticket service, then calls electricity-service v1 with header TGT.
// The data in this repo was pulled with the same endpoints from a signed-in browser session.
import fs from 'node:fs';
const [start,end]=process.argv.slice(2);
if(!start||!end){console.error('usage: node scripts/fetch_epias.mjs YYYY-MM-DD YYYY-MM-DD');process.exit(1)}
const tgtRes=await fetch('https://giris.epias.com.tr/cas/v1/tickets',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded',Accept:'text/plain'},body:new URLSearchParams({username:process.env.EPIAS_USER,password:process.env.EPIAS_PASS})});
const TGT=(await tgtRes.text()).trim();if(!TGT.startsWith('TGT-'))throw new Error('No TGT: check EPIAS_USER/EPIAS_PASS');
const body=extra=>JSON.stringify(Object.assign({startDate:`${start}T00:00:00+03:00`,endDate:`${end}T00:00:00+03:00`},extra||{}));
const call=async(svc,path,extra)=>{const r=await fetch(`https://seffaflik.epias.com.tr/${svc}/v1/${path}`,{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json',TGT},body:body(extra)});if(!r.ok)throw new Error(path+' '+r.status);return (await r.json()).items};
const E='electricity-service';
const out={
 mcp:await call(E,'markets/dam/data/mcp'),
 smf:await call(E,'markets/bpm/data/system-marginal-price'),
 realtime_generation:await call(E,'generation/data/realtime-generation'),
 kgup:await call(E,'generation/data/dpp',{region:'TR1'}),
 eak:await call(E,'generation/data/aic',{region:'TR1'}),
 consumption:await call(E,'consumption/data/realtime-consumption'),
 gas_reference_price:await call('natural-gas-service','markets/sgp/data/daily-reference-price')};
for(const dir of ['BGTR','GRTR','TRBG','TRGR']){out['line_capacities_'+dir]=await call(E,'transmission/data/line-capacities',{direction:dir});out['capacity_auctions_'+dir]=await call(E,'transmission/data/capacity-demand',{direction:dir})}
fs.mkdirSync('data/raw/api',{recursive:true});
fs.writeFileSync(`data/raw/api/epias_${start}_${end}.json`,JSON.stringify(out));
console.log('wrote',`data/raw/api/epias_${start}_${end}.json`);
