/* Grid search of the fitted parameters against PTF, with leave-one-day-out validation. node scripts/calibrate.js */
const M=require('../model/model.js');const {D}=require('./fit.js');
const base=JSON.parse(JSON.stringify(M.DEF));
const cache=new Map();
const err=(o,days)=>{const A=Object.assign({},base,o);let ae=0,n=0;for(const d of days)for(let h=0;h<24;h++){const i=d*24+h;ae+=Math.abs(M.hour(D,i,A).price-D.ptf[i]);n++}return ae/n};
const grid=[];
for(const gasBid of [0.8,0.85,0.9,0.95,1])for(const gasMust of [2,3,4])for(const freight of [-50,-40,-30,-20,-10,0])for(const damWV of [0.5,0.6,0.7,0.8])grid.push({gasBid,gasMust,freight,damWV});
const all=[0,1,2,3,4,5,6];
const best=days=>grid.map(g=>[err(g,days),g]).sort((a,b)=>a[0]-b[0])[0];
if(require.main===module){
const b=best(all);console.log('in-sample best',b[0].toFixed(0),JSON.stringify(b[1]));
let lo=0;for(const d of all){const g=best(all.filter(x=>x!==d))[1];const e=err(g,[d]);lo+=e;console.log('day',d+1,'held out',e.toFixed(0),JSON.stringify(g))}
console.log('leave-one-day-out MAE',(lo/7).toFixed(0));
}
module.exports={err,grid,best};
