/* Shared scoring over any processed dataset. */
const fs=require('fs');const M=require('../model/model.js');
const load=f=>JSON.parse(fs.readFileSync(__dirname+'/../data/processed/'+f));
const NOV=load('hourly_2026-11-03_30.json'),DEC=load('hourly_2026-12-01_07.json');
const mk=o=>Object.assign(JSON.parse(JSON.stringify(M.DEF)),o||{});
const run=(D,o)=>{const A=mk(o),n=D.ptf.length,r=[];for(let i=0;i<n;i++)r.push(M.hour(D,i,A));return r};
const dayErr=(D,o)=>{const A=mk(o),n=D.ptf.length,d=new Array(n/24).fill(0);for(let i=0;i<n;i++)d[Math.floor(i/24)]+=Math.abs(M.hour(D,i,A).price-D.ptf[i])/24;return d};
const st=(D,r)=>{const t=D.ptf,p=r.map(x=>x.price),n=t.length;const mp=p.reduce((a,b)=>a+b)/n,mm=t.reduce((a,b)=>a+b)/n;let c=0,vx=0,vy=0,ae=0,b=0;for(let i=0;i<n;i++){c+=(p[i]-mp)*(t[i]-mm);vx+=(p[i]-mp)**2;vy+=(t[i]-mm)**2;ae+=Math.abs(p[i]-t[i]);b+=p[i]-t[i]}return {mae:Math.round(ae/n),r:+(c/Math.sqrt(vx*vy)).toFixed(3),bias:Math.round(b/n)}};
const mean=a=>a.reduce((s,v)=>s+v,0)/a.length;
module.exports={M,NOV,DEC,mk,run,dayErr,st,mean};
