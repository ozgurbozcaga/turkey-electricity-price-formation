/* Fit statistics for model versions against PTF and SMF. node scripts/fit.js */
const fs=require('fs');const M=require('../model/model.js');
const D=JSON.parse(fs.readFileSync(__dirname+'/../data/processed/hourly_2026-12-01_07.json'));
const run=o=>{const A=Object.assign(JSON.parse(JSON.stringify(M.DEF)),o||{});const r=[];for(let i=0;i<168;i++)r.push(M.hour(D,i,A));return r};
const st=(r,t)=>{const p=r.map(x=>x.price);const n=168;const mp=p.reduce((a,b)=>a+b)/n,mm=t.reduce((a,b)=>a+b)/n;let c=0,vx=0,vy=0,ae=0,b=0;for(let i=0;i<n;i++){c+=(p[i]-mp)*(t[i]-mm);vx+=(p[i]-mp)**2;vy+=(t[i]-mm)**2;ae+=Math.abs(p[i]-t[i]);b+=p[i]-t[i]}return {mae:+(ae/n).toFixed(0),r:+(c/Math.sqrt(vx*vy)).toFixed(3),bias:+(b/n).toFixed(0)}};
const marg=r=>{const c={};r.forEach(x=>c[x.marg]=(c[x.marg]||0)+1);return c};
module.exports={run,st,D,marg};
if(require.main===module){
 const V={'rt, links actual':{sched:'rt',trade:false},'kgup, links actual':{trade:false},'kgup, links trade':{},'rt, links trade':{sched:'rt'}};
 for(const k in V){const r=run(V[k]);console.log(k.padEnd(22),'PTF',st(r,D.ptf),'SMF',st(r,D.smf),JSON.stringify(marg(r)))}
 const m=D.ptf.reduce((a,b)=>a+b)/168;console.log('flat PTF mean',Math.round(m),'MAE',Math.round(D.ptf.reduce((s,v)=>s+Math.abs(v-m),0)/168));
}
