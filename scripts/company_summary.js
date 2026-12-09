/* Run in the console of a signed-in seffaflik.epias.com.tr tab. Pulls, for each listed company,
   the final day-ahead plan (dpp), available capacity (aic) and hourly matched auction volumes
   (clearing-quantity) for 3 Nov to 7 Dec 2026, and prints data/raw/companies/company_summary.txt.
   Companies were picked by scanning dpp for all ~1,650 organisations (clearing-quantity-organization-list) on 2 Dec:
   gas, imported coal, lignite or dam output of 100 MW or more.
   F lines: id|name|fuel|mean EAK MW|mean KGUP MW|p5|p95|slope MW per 1000 TL PTF|share planned (KGUP/EAK, %) by Nov PTF band
   M lines: id|name|mean sold MW|mean bought MW|slope of net sale per 1000 TL|mean net sale MW by Nov PTF band */
(async()=>{
const ids=[195,282,10372,9488,104000,3625,11810,1964,10814,378,11816,17120,603,11033,7639,4831,6999,149,369,6498,8339,11535,104040,10377,8321,9083,8360,11074,8243,12897,3834,15499,577,161];
const D0='2026-11-03T00:00:00+03:00',D1='2026-12-07T00:00:00+03:00';
const call=async(u,b)=>{for(let t=0;t<8;t++){const r=await fetch('/electricity-service/v1/'+u,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)});if(r.status===429){await new Promise(s=>setTimeout(s,8000));continue}return r.json()}};
const orgs=(await call('markets/dam/data/clearing-quantity-organization-list',{period:'2026-12-01T00:00:00+03:00'})).items;
const O=Object.fromEntries(orgs.map(x=>[x.organizationId,x.shortName||x.organizationName]));
const P=(await call('markets/dam/data/mcp',{startDate:D0,endDate:D1})).items.map(x=>x.price),N=P.length;
const E=[0,1500,2000,2500,2800,3000,3200,3400,3600,3800,4000,4501];const bin=p=>{for(let j=0;j<E.length-1;j++)if(p<E[j+1])return j;return E.length-2};
const FU={gas:['dogalgaz'],coal:['ithalKomur'],lig:['linyit','tasKomur'],dam:['barajli']};
const ser=(items,fs)=>items.map(x=>fs.reduce((s,f)=>s+(x[f]||0),0));const q=(a,p)=>{const b=a.slice().sort((x,y)=>x-y);return b[Math.floor(p*(b.length-1))]};
const ols=(x,y)=>{const mx=x.reduce((a,b)=>a+b)/x.length,my=y.reduce((a,b)=>a+b)/y.length;let c=0,v=0;for(let i=0;i<x.length;i++){c+=(x[i]-mx)*(y[i]-my);v+=(x[i]-mx)**2}return c/v};
const nov=[...Array(672).keys()];const cnt=new Array(11).fill(0);nov.forEach(i=>cnt[bin(P[i])]++);
const L=['bins|'+E.join(',')+'|novcount|'+cnt.join(',')];
for(const id of ids.slice().sort((a,b)=>a-b)){
 const di=(await call('generation/data/dpp',{startDate:D0,endDate:D1,region:'TR1',organizationId:id})).items;
 const ai=(await call('generation/data/aic',{startDate:D0,endDate:D1,region:'TR1',organizationId:id})).items;
 const ci=(await call('markets/dam/data/clearing-quantity',{startDate:D0,endDate:D1,organizationId:id})).items;
 for(const f in FU){const d=ser(di,FU[f]),a=ai.length===N?ser(ai,FU[f]):d;const md=d.reduce((s,v)=>s+v,0)/N;if(md<80)continue;const ma=a.reduce((s,v)=>s+v,0)/N;
  const u=new Array(11).fill(0),un=new Array(11).fill(0);nov.forEach(i=>{const b=bin(P[i]);u[b]+=a[i]>0?d[i]/a[i]:0;un[b]++});
  L.push(['F',id,O[id],f,Math.round(ma),Math.round(md),Math.round(q(d,0.05)),Math.round(q(d,0.95)),Math.round(ols(P,d)*1000),u.map((v,j)=>un[j]?Math.round(v/un[j]*100):'').join(',')].join('|'))}
 const off=ci.map(x=>x.matchedOffers||0),bid=ci.map(x=>x.matchedBids||0),net=off.map((v,i)=>v-bid[i]);const nb=new Array(11).fill(0);nov.forEach(i=>nb[bin(P[i])]+=net[i]);
 L.push(['M',id,O[id],Math.round(off.reduce((a,b)=>a+b)/N),Math.round(bid.reduce((a,b)=>a+b)/N),Math.round(ols(P,net)*1000),nb.map((v,j)=>cnt[j]?Math.round(v/cnt[j]):'').join(',')].join('|'))}
console.log(L.join('\n'))})();
