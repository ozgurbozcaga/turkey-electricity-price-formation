/* Compare the modelled merit order with EPIAS's published DAM aggregate curves.
   node scripts/compare_dam_curves.js */
const fs=require('fs');const {run,D}=require('./fit.js');
const C=JSON.parse(fs.readFileSync(__dirname+'/../data/raw/epias_dam_supply_demand_curves.json'));
const G=C.grid;
const interp=(xs,ys,x)=>{if(x<=xs[0])return ys[0];for(let j=1;j<xs.length;j++)if(x<=xs[j])return ys[j-1]+(ys[j]-ys[j-1])*(x-xs[j-1])/(xs[j]-xs[j-1]);return ys.at(-1)};
// model: GW offered at or below price p
const modQ=(r,p)=>r.B.reduce((s,b)=>s+(p>=b.c1?b.cap:p<b.c0?0:b.cap*(b.c1===b.c0?1:(p-b.c0)/(b.c1-b.c0))),0);
const r=run({});const out=[];
let sumAbsCross=0,n=0;
for(let i=0;i<168;i++){
 const h=C.hours[i],ptf=D.ptf[i];
 const S=p=>interp(G,h.supply,p)/1000, Dm=p=>interp(G,h.demand,p)/1000; // GW
 // cross from the curves (grid resolution)
 let pc=null;for(let p=0;p<=4500;p+=1){if(S(p)>=Dm(p)){pc=p;break}}
 if(pc!=null){sumAbsCross+=Math.abs(pc-ptf);n++}
 // local slope: GW per 100 TL in +-300 TL window around PTF
 const lo=Math.max(0,ptf-300),hi=Math.min(4500,ptf+300);
 const mkt=(S(hi)-S(lo))/(hi-lo)*100, mod=(modQ(r[i],hi)-modQ(r[i],lo))/(hi-lo)*100;
 const mktD=(Dm(lo)-Dm(hi))/(hi-lo)*100;
 out.push({i,ptf,pc,model:r[i].price,mktSlope:mkt,modSlope:mod,demSlope:mktD,
   piOffer:h.supply[0]/1000,elastS:(h.supply.at(-1)-h.supply[0])/1000,elastD:(h.demand[0]-h.demand.at(-1))/1000,
   off:modQ(r[i],ptf)-S(ptf)});
}
const avg=k=>out.reduce((s,o)=>s+o[k],0)/out.length;
console.log('curve cross vs PTF, mean abs diff TL:',(sumAbsCross/n).toFixed(0),'hours',n);
for(const k of ['mktSlope','modSlope','demSlope','piOffer','elastS','elastD','off'])console.log(k,avg(k).toFixed(2));
// price response to +1 GW demand: market vs model (supply side only)
const resp=out.map(o=>({i:o.i,mkt:100/Math.max(o.mktSlope,1e-3),mod:100/Math.max(o.modSlope,1e-3)}));
const med=a=>{a=a.slice().sort((x,y)=>x-y);return a[a.length>>1]};
console.log('median TL per extra GW: market',med(resp.map(x=>x.mkt)).toFixed(0),'model',med(resp.map(x=>x.mod)).toFixed(0));
console.log('market offers at 0 TL (GW) min/max',Math.min(...out.map(o=>o.piOffer)).toFixed(1),Math.max(...out.map(o=>o.piOffer)).toFixed(1));
console.log('market supply priced above 0 (GW) mean',avg('elastS').toFixed(1),'demand priced (GW)',avg('elastD').toFixed(1));
if(require.main===module&&process.argv[2])out.filter(o=>o.i%24===18||o.i%24===4).forEach(o=>console.log(JSON.stringify(o,(k,v)=>typeof v==='number'?+v.toFixed(2):v)));
module.exports={out};
