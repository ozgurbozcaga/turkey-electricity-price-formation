/* Grid search of the fitted parameters against PTF, with leave-one-day-out validation. node scripts/calibrate.js
   Each grid point is scored once per day, then folds reuse those scores. */
const M=require('../model/model.js');const {D}=require('./fit.js');
const base=JSON.parse(JSON.stringify(M.DEF));
const grid=[];
for(const offerGas of [0.4,0.5,0.6,0.7,0.8,1])for(const offerDam of [0,0.5,1])for(const gasBid of [0.9,0.95,1])for(const damWV of [0.6,0.7,0.8])for(const damSpread of [0.15,0.3,0.5])for(const gasMust of [2,3,4])grid.push({offerGas,offerDam,gasBid,damWV,damSpread,gasMust});
const dayErr=o=>{const A=Object.assign({},base,o);const d=new Array(7).fill(0);for(let i=0;i<168;i++)d[Math.floor(i/24)]+=Math.abs(M.hour(D,i,A).price-D.ptf[i])/24;return d};
if(require.main===module){
 const E=grid.map(dayErr),mean=(e,skip)=>e.reduce((s,v,d)=>d===skip?s:s+v,0)/(skip==null?7:6);
 let bi=0;E.forEach((e,j)=>{if(mean(e)<mean(E[bi]))bi=j});console.log('in-sample best',mean(E[bi]).toFixed(0),JSON.stringify(grid[bi]));
 let lo=0;for(let d=0;d<7;d++){let b=0;E.forEach((e,j)=>{if(mean(e,d)<mean(E[b],d))b=j});lo+=E[b][d];console.log('day',d+1,'held out',E[b][d].toFixed(0),JSON.stringify(grid[b]))}
 console.log('leave-one-day-out MAE',(lo/7).toFixed(0));
}
module.exports={grid,dayErr};
