/* Turkey merit-order model. Quantities GW, prices TRY/MWh. */
const FUELS=[
 {k:'wind',n:'Wind',s:'Wind',c:'#58e2c2'},
 {k:'solar',n:'Solar',s:'Solar',c:'#f7e53b'},
 {k:'river',n:'Run-of-river hydro',s:'River',c:'#7fd3ff'},
 {k:'geo',n:'Geothermal',s:'Geoth.',c:'#ff8a9a'},
 {k:'biomass',n:'Biomass & waste heat',s:'Biomass',c:'#93c360'},
 {k:'nuclear',n:'Nuclear',s:'Nuclear',c:'#b94fd6'},
 {k:'dambase',n:'Dam hydro, base flow',s:'Dam base',c:'#8a8fff'},
 {k:'dam',n:'Dam hydro',s:'Dam',c:'#4b53ff'},
 {k:'lignite',n:'Lignite & local coal',s:'Lignite',c:'#a77b5b'},
 {k:'coal',n:'Imported coal',s:'Imp. coal',c:'#9a98c4'},
 {k:'imports',n:'Imports',s:'Imports',c:'#7d9cf0'},
 {k:'gas',n:'Natural gas',s:'Gas',c:'#ff9a52'},
 {k:'gasx',n:'Gas, held back (offered up to the cap)',s:'Gas held',c:'#c96a2e'},
 {k:'gasmr',n:'Gas, must-run (CHP, take-or-pay)',s:'Gas MR',c:'#ffc49a'},
 {k:'damx',n:'Dam hydro, unused (offered up to the cap)',s:'Dam spare',c:'#2f36b8'},
 {k:'oil',n:'Fuel oil & other',s:'Oil',c:'#d9407f'},
 {k:'exports',n:'Export bids',s:'Export bid',c:'#d9e1ec'},
 {k:'bid',n:'Price-sensitive auction bids',s:'Auction bid',c:'#e3b5ff'},
 {k:'cap',n:'Price cap',s:'Cap',c:'#fa394e'}];
const LINKNAME={BG:'Bulgaria',GR:'Greece',OTH:'Other borders (Georgia, Nakhchivan, Iraq, Syria)'};
/* gas: BOTAS tariff in TL per Sm3 at 9155 kcal/Sm3 gross = 10.64 kWh */
const DEF={gasTl:18,gasKwh:10.64,gasEffBest:55,gasEffWorst:40,gasBid:0.9,gasVom:110,
 api2:134,freight:-30,coalKcal:6000,coalEffBest:41,coalEffWorst:34,coalVom:150,
 lignite:1600,ren:0,nuclear:300,oil:5200,damSpare:1.0,
 co2:0,gasEf:0.202,coalEf:0.341,ligEf:0.40,
 cap:4500,floor:0,
 availAdj:{gas:0,coal:0,lignite:0},
 offerGas:0.6,offerDam:0,coalMust:0.8,ligMust:0.75,minP:400,demand:'rt',sched:'kgup',trade:true,tradeK:1,spread:300,damMode:'water',damWV:0.6,damSpread:0.5,damBase:1,gasMust:3};
/* revealed offer curves: average share of available capacity scheduled (KGUP/EAK) when PTF fell in each price band, 3-30 Nov 2026 */
const REV={mid:[750,1750,2250,2650,2900,3100,3300,3500,3700,3900,4250],coal:[47,56,66,78,85,89,92,93,93,95,96],gas:[11,13,13,16,19,25,29,36,37,43,53]};
const PRESETS={base:{}};
function fx(D,day){return {eur:D.fx.EURTRY[day],usd:D.fx.USDTRY[day]}}
function gasCost(D,A,day,eff){const th=A.gasTl/(A.gasKwh/1000);return ((th+A.co2*fx(D,day).eur*A.gasEf)/(eff/100)+A.gasVom)*A.gasBid}
function coalCost(D,A,day,eff){const mwhPerT=A.coalKcal*4.1868/3600;const th=(A.api2+A.freight)*fx(D,day).usd/mwhPerT;return (th+A.co2*fx(D,day).eur*A.coalEf)/(eff/100)+A.coalVom}
function ligCost(D,A,day){return A.lignite+A.co2*fx(D,day).eur*A.ligEf/0.34}
const f3=x=>(x||0)/1000;
function hour(D,i,A){
 const day=Math.floor(i/24),src=(A.sched==='kgup'&&D.kgup)?D.kgup:D.gen,h={},rt={};
 for(const k in D.gen)rt[k]=f3(D.gen[k][i]);
 for(const k in src)h[k]=f3(src[k][i]);
 const av=k=>D.eak&&D.eak[k]?f3(D.eak[k][i]):0;
 const B=[];const add=(k,cap,c0,c1,extra)=>{if(cap>0.0005)B.push(Object.assign({k,cap,c0,c1:c1==null?c0:c1},extra||{}))};
 add('wind',h.wind,A.ren);add('solar',h.solar,A.ren);add('river',h.river,A.ren);add('geo',h.geo,A.ren);add('biomass',h.biomass,A.ren);add('nuclear',h.nuclear,A.nuclear);
 /* dam: scheduled output is price-taking (hydro operators place it in the peak); unused available dam capacity offers at a water value tied to gas */
 const gmid=gasCost(D,A,day,(A.gasEffBest+A.gasEffWorst)/2);
 if(A.damMode==='water'){
  /* base flow: the day's lowest scheduled dam output runs whatever the price (irrigation, minimum flows); output above it bids a water value tied to gas */
  let mn=Infinity;for(let k=day*24;k<day*24+24;k++)mn=Math.min(mn,f3(src.dam[k]));const base=Math.min(h.dam,mn*A.damBase),peak=h.dam-base;
  add('dambase',base,A.ren);const n=3,wv=gmid*A.damWV;for(let j=0;j<n;j++)add('dam',peak/n,Math.max(0,wv*(1+A.damSpread*(2*j/n-1))),Math.min(A.cap,wv*(1+A.damSpread*(2*(j+1)/n-1))),{seg:j})}
 else add('dam',h.dam,A.ren);
 /* minimum stable output: coal and lignite plants offer part of their capacity (coalMust, ligMust) at a low price (minP) rather than shut down overnight or at weekends; fitted on 3-30 Nov */
 const lcap=Math.max(av('lignite')+A.availAdj.lignite,h.lignite);add('lignite',lcap*A.ligMust,A.minP,null,{min:1});add('lignite',lcap*(1-A.ligMust),ligCost(D,A,day));
 const ccap=Math.max(av('coal')+A.availAdj.coal,h.coal);
 const revBlocks=(k,cap,u)=>{add(k,cap*u[0]/100,A.minP,null,{min:1});for(let j=0;j+1<u.length;j++)add(k,cap*Math.max(0,u[j+1]-u[j])/100,REV.mid[j],REV.mid[j+1],{seg:j});add(k==='gas'?'gasx':k,cap*(100-u.at(-1))/100,REV.mid.at(-1),A.cap)};
 if(A.coalMode==='revealed')revBlocks('coal',ccap,REV.coal);else{
 const cmin=ccap*A.coalMust;add('coal',cmin,A.minP,null,{min:1});for(let j=0;j<3;j++){const e0=A.coalEffBest-(A.coalEffBest-A.coalEffWorst)*j/3,e1=A.coalEffBest-(A.coalEffBest-A.coalEffWorst)*(j+1)/3;add('coal',(ccap-cmin)/3,coalCost(D,A,day,e0),coalCost(D,A,day,e1),{seg:j})}}
 const gcap0=Math.max(av('gas')+A.availAdj.gas,h.gas);
 if(A.gasMode==='revealed')revBlocks('gas',gcap0,REV.gas);else{
 const must=Math.min(gcap0,A.gasMust);
 add('gasmr',must,A.ren);const gcap=gcap0-must;
 /* auction behaviour: a share offerGas of gas capacity offers at cost; the rest offers on a ramp from the worst plant's cost up to the cap (start-up costs, withholding, plants kept for balancing) */
 const gc=gcap*A.offerGas,gw=gcap-gc;
 for(let j=0;j<4;j++){const e0=A.gasEffBest-(A.gasEffBest-A.gasEffWorst)*j/4,e1=A.gasEffBest-(A.gasEffBest-A.gasEffWorst)*(j+1)/4;add('gas',gc/4,gasCost(D,A,day,e0),gasCost(D,A,day,e1),{seg:j})}
 add('gasx',gw,gasCost(D,A,day,A.gasEffWorst),A.cap);}
 const damSpare=Math.max(0,av('dam')-h.dam);
 add('damx',damSpare*A.offerDam,Math.min(A.cap,gmid*A.damSpare));add('damx',damSpare*(1-A.offerDam),Math.min(A.cap,gmid*A.damSpare),A.cap,{ramp:1});
 add('oil',Math.max(av('oil'),h.oil,0.05),A.oil);
 /* links: Bulgaria and Greece can trade on price; other borders (Georgia, Nakhchivan, Iraq, Syria islands) stay at actual flows */
 const L=D.links,net=f3(L.net[i]),ex=D.fx.EURTRY[day];
 const lk=['BG','GR'].map(l=>({l,p:D.nb[l][i]==null?null:D.nb[l][i]*ex,ntcI:f3(L.ntcImp[l])*A.tradeK,ntcE:f3(L.ntcExp[l])*A.tradeK,alloc:f3((L.allocExp[l]||[])[i]||0)}));
 const bgGrAct=A.trade?lk.reduce((s,x)=>s+x.alloc,0):0;
 const other=net+bgGrAct; /* net flow on all other borders (+ = import) */
 if(A.trade)lk.forEach(x=>{if(x.p!=null)add('imports',x.ntcI,Math.max(A.floor,x.p+A.spread),null,{link:x.l})});
 if(other>0)add('imports',other,A.ren,null,{link:'OTH',fixed:true});
 B.sort((a,b)=>a.c0-b.c0||a.c1-b.c1);
 let x=0;B.forEach(b=>{b.x0=x;x+=b.cap;b.x1=x});
 /* demand: domestic consumption inelastic; fixed exports added; priced links bid for exports */
 const cons=f3(A.demand==='lep'&&D.lep?D.lep[i]:D.cons[i]);
 const fixedExp=Math.max(0,-other);
 const Qd=cons+fixedExp;
 const ex2=A.trade?lk.filter(x=>x.p!=null&&x.ntcE>0).map(x=>({k:'export',l:x.l,q:x.ntcE,p:Math.min(A.cap,Math.max(A.floor,x.p-A.spread))})).sort((a,b)=>b.p-a.p):[];
 let Dm=[{k:'domestic',q:Qd,p:Infinity}].concat(ex2);
 /* demand:'bids': the price-sensitive part of EPIAS's published auction bids (bids between 0 and the cap) becomes elastic demand, scaled by bidK; the rest of consumption stays inelastic */
 if(A.demand==='bids'&&D.dam){
  if(!D._db){const dec=t=>{let a=0;return t.split(',').map(v=>(a+=+v)/100)};D._db=D.dam.d.map(dec)}
  const db=D._db[i],G=D.dam.grid,el=[];let E=0;
  for(let j=0;j+1<G.length&&G[j]<A.cap;j++){const q=(db[j]-db[j+1])*(A.bidK==null?1:A.bidK);if(q>0){el.push({k:'bid',q,p:Math.min(A.cap,G[j+1])});E+=q}}
  E=Math.min(E,Qd*0.9);
  Dm=[{k:'domestic',q:Qd-E,p:Infinity}].concat(el,ex2).sort((x,y)=>y.p-x.p)}
 let y=0;Dm.forEach(d=>{d.x0=y;y+=d.q;d.x1=y});
 const top=B.length?B.at(-1).x1:0;
 const S=q=>{for(const b of B)if(q<=b.x1+1e-9)return b.c0+(b.c1-b.c0)*Math.max(0,q-b.x0)/b.cap;return Infinity};
 const Dp=q=>{for(const d of Dm)if(q<d.x1-1e-9)return d.p;return -Infinity};
 let q=0;const step=0.01,tot=Math.min(top,y);
 while(q<tot&&S(q+step)<Dp(q+step))q+=step;
 let Q=Math.min(q,tot),price,marg=null;
 if(Qd>top+1e-6){Q=top;price=A.cap;marg='cap'}
 else{const sp=S(Math.min(Q+step,top)),dp=Dp(Q+step);
  price=isFinite(dp)?Math.min(sp,Math.max(dp,S(Q))):sp;if(Q>=y-1e-6){price=S(y);Q=y}
  for(const b of B)if(Q<=b.x1+1e-9){marg=b.k;break}
  if(isFinite(dp)&&Math.abs(price-dp)<1e-9&&dp<sp-1e-9&&Q<y-1e-6){const d=Dm.find(d=>Q>=d.x0-1e-9&&Q<d.x1-1e-9);marg=d&&d.k==='bid'?'bid':'exports'}
  if(price>A.cap){price=A.cap;marg='cap'}}
 price=Math.max(A.floor,price);
 let setLink=null;if(marg==='exports'){const d=Dm.find(d=>d.l&&Q>=d.x0-1e-9&&Q<d.x1+1e-9);setLink=d?d.l:null}else if(marg==='imports'){const b=B.find(b=>b.link&&Q>=b.x0-1e-9&&Q<=b.x1+1e-9);setLink=b?b.link:null}
 const mflow={};B.filter(b=>b.link&&!b.fixed).forEach(b=>mflow[b.link]=(mflow[b.link]||0)+Math.max(0,Math.min(b.cap,Q-b.x0)));
 Dm.filter(d=>d.l).forEach(d=>mflow[d.l]=(mflow[d.l]||0)-Math.max(0,Math.min(d.q,Q-d.x0)));
 const expC=ex2.reduce((s,e)=>s+e.q,0),expCleared=Math.max(0,Q-Qd);
 return {B,Dm,Q,Qd,cons,price,marg,h,rt,lk,net,other,day,expC,expCleared,fixedExp,mflow,setLink,damSpare};
}
if(typeof module!=='undefined')module.exports={REV,FUELS,DEF,PRESETS,hour,LINKNAME,gasCost,coalCost,ligCost};
