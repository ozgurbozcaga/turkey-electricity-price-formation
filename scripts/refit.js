/* Fit on 3-30 Nov 2026 (28 days), test on 1-7 Dec, which the fit never sees.
   Coordinate descent over the model's behavioural parameters, minimising November PTF MAE.
   node scripts/refit.js [names of params to fit, comma separated] */
const E=require('./evalset.js');
const SPACE={
 coalMust:[0,0.2,0.3,0.4,0.5,0.6,0.7,0.8,0.9],ligMust:[0,0.25,0.5,0.75,0.9,1],minP:[0,100,250,400,500,650,800,1000,1300],
 offerGas:[0.4,0.5,0.6,0.7,0.8,0.9,1],offerDam:[0,0.25,0.5,1],gasBid:[0.8,0.85,0.9,0.95,1,1.05],gasMust:[1,2,3,4,5],
 damWV:[0.4,0.5,0.6,0.7,0.8,0.9],damSpread:[0.15,0.3,0.5,0.7,0.9],damBase:[0.5,0.75,1],damSpare:[0.8,1,1.2,1.5],
 gasRes:[0,0.5,1,1.5],damEl:[0,0.5,1,2,3],freight:[-60,-45,-30,-15,0]};
const keys=(process.argv[2]||Object.keys(SPACE).join(',')).split(',');
const nov=o=>E.mean(E.dayErr(E.NOV,o)),dec=o=>E.mean(E.dayErr(E.DEC,o));
let cur={},best=nov(cur);console.log('start nov',best.toFixed(0),'dec',dec(cur).toFixed(0));
for(let pass=0;pass<4;pass++){let moved=false;
 for(const k of keys){let bv=cur[k]!==undefined?cur[k]:E.M.DEF[k];
  for(const v of SPACE[k]){if(v===bv)continue;const o=Object.assign({},cur,{[k]:v});const e=nov(o);if(e<best-0.5){best=e;bv=v;moved=true}}
  cur[k]=bv}
 console.log('pass',pass+1,'nov',best.toFixed(0),'dec',dec(cur).toFixed(0),JSON.stringify(cur));if(!moved)break}
const r=E.run(E.NOV,cur),rd=E.run(E.DEC,cur);console.log('NOV',E.st(E.NOV,r),'DEC',E.st(E.DEC,rd));
