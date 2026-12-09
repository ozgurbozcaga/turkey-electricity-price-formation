{
const N=168,DAYS=['Tue 1','Wed 2','Thu 3','Fri 4','Sat 5','Sun 6','Mon 7'];
const FM=Object.fromEntries(FUELS.map(f=>[f.k,f]));
const clone=o=>JSON.parse(JSON.stringify(o));
let TGT='ptf',CUR='TRY';let A=clone(DEF);let cur=19,timer=null,res=[];
const TN={ptf:'PTF',smf:'SMF'};const obs=()=>TGT==='ptf'?D.ptf:D.smf;const oth=()=>TGT==='ptf'?D.smf:D.ptf;
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const f0=v=>(Math.round(v)||0).toLocaleString('en-GB'),f1=v=>(Math.round(v*10)/10).toFixed(1);
const SYM={TRY:'₺',EUR:'€',USD:'$'};
const rate=i=>CUR==='TRY'?1:CUR==='EUR'?D.fx.EURTRY[Math.floor(i/24)]:D.fx.USDTRY[Math.floor(i/24)];
const cv=(v,i)=>v==null?null:v/rate(i);
const money=(v,i)=>{const x=cv(v,i);return `${x<0?'−':''}${SYM[CUR]}${f0(Math.abs(x))}`};
const hl=i=>`${DAYS[Math.floor(i/24)]} Dec, ${String(i%24).padStart(2,'0')}:00`;
const nm=k=>FM[k]?FM[k].n:k;
const ALL=o=>{const r=[];for(let i=0;i<N;i++)r.push(hour(D,i,o));return r};
function stats(r,t){const p=r.map(x=>x.price),ix=[];for(let i=0;i<N;i++)if(t[i]!=null)ix.push(i);const n=ix.length;let mp=0,mm=0;ix.forEach(i=>{mp+=cv(p[i],i);mm+=cv(t[i],i)});mp/=n;mm/=n;let c=0,vx=0,vy=0,ae=0;
 ix.forEach(i=>{const a=cv(p[i],i),b=cv(t[i],i);c+=(a-mp)*(b-mm);vx+=(a-mp)**2;vy+=(b-mm)**2;ae+=Math.abs(a-b)});return {mp,mm,mae:ae/n,corr:c/Math.sqrt(vx*vy||1)}}
$('days').innerHTML=DAYS.map((d,j)=>`<button data-d="${j}">${d}</button>`).join('');
$('days').addEventListener('click',e=>{const b=e.target.closest('button');if(b)go(+b.dataset.d*24+(cur%24))});
function leg1(){$('leg1').innerHTML=`<span><span class="lk" style="border-color:var(--dem)"></span>Demand (steps are export bids, or auction bids when switched on)</span><span><span class="lk" style="border-color:var(--obs)"></span><b>Observed ${TN[TGT]}</b></span><span><span class="lk" style="border-color:var(--ssp);border-top-style:dotted"></span>${TN[TGT==='ptf'?'smf':'ptf']}</span><span><span class="lk" style="border-color:var(--yellow);border-top-style:dashed"></span>Price cap</span><span><span class="sw" style="background:#fff;border-radius:50%"></span>Modelled clearing point</span>`}
const WK=['geo','biomass','river','lignite','coal','dam','wind','solar','gas','oil','imports'];
function leg2(){$('leg2').innerHTML=WK.map(k=>`<span><span class="sw" style="background:${FM[k].c}"></span>${FM[k].s}</span>`).join('')+`<span><span class="lk" style="border-color:var(--obs)"></span><b>Observed</b></span><span><span class="lk" style="border-color:#fff;border-top-style:dashed"></span>Modelled</span><span><span class="lk" style="border-color:var(--ssp);border-top-style:dotted"></span>${TN[TGT==='ptf'?'smf':'ptf']}</span>`}
const resShare=r=>{const h=r.rt,t=Object.keys(h).filter(k=>k!=='imports'&&k!=='exports').reduce((s,k)=>s+h[k],0);return (h.wind+h.solar+h.river+h.dam+h.geo+h.biomass)/t*100};
function kpis(){
 const r=res[cur],m=obs()[cur],has=m!=null,gap=has?cv(m,cur)-cv(r.price,cur):0;
 const tol=CUR==='TRY'?150:3;
 const gm=gasCost(D,A,r.day,(A.gasEffBest+A.gasEffWorst)/2);
 const t=[[`Observed ${TN[TGT]}`,has?money(m,cur):'n/a',has?`per MWh, ${TGT==='ptf'?'day-ahead market':'balancing market'}`:'not published'],['Modelled price',money(r.price,cur),`set by ${nm(r.marg).toLowerCase()}`],
 ['Market vs model',has?`${gap>=0?'+':'−'}${SYM[CUR]}${f0(Math.abs(gap))}`:'n/a',!has?'':Math.abs(gap)<tol?'model explains this hour':gap>0?'market above model':'market below model'],
 ['Demand',`${f1(r.cons)} GW`,`${A.demand==='lep'?'day-ahead forecast':A.demand==='bids'?'consumption, part bid-sensitive':'consumption'}, plus ${f1(r.fixedExp+r.expCleared)} GW exports`],
 ['Renewables share',`${f0(resShare(r))}%`,'of real-time output, incl. hydro'],['Gas plant cost',money(gm,cur),`mid-fleet, at ${f0((A.gasEffBest+A.gasEffWorst)/2)}% eff.`]];
 $('kpis').innerHTML=t.map(([l,n,s],j)=>{let v=n;if(j===2&&has&&Math.abs(gap)>=0.5)v=`<span class="${gap>0?'up':'dn'}"><span class="tri">${gap>0?'&#9650;':'&#9660;'}</span>${SYM[CUR]}${f0(Math.abs(gap))}</span>`;return `<div class="kpi"><div class="l">${l}</div><div class="num">${v}</div><div class="s">${esc(s)}</div></div>`}).join('');
}
const nice=m=>{const c=[1,2,2.5,5,10];const e=Math.pow(10,Math.floor(Math.log10(m)));for(const k of c)if(k*e>=m)return k*e;return 10*e};
const cs=$('cs');
function drawCurve(){
 const W=cs.clientWidth,H=cs.clientHeight;if(!W||!H)return;
 const r=res[cur],small=W<520,ml=small?46:60,mr=14,mt=16,mb=36,K=rate(cur);
 const last=r.B.at(-1).x1,dx=r.Dm.at(-1).x1;
 const xmax=Math.ceil((Math.max(last,dx)+1)/5)*5;
 const ytop=Math.max(A.cap,r.price,obs()[cur]||0)*1.12/K,ystep=nice(ytop/6),ymax=Math.ceil(ytop/ystep)*ystep;
 const X=v=>ml+v/xmax*(W-ml-mr),Y=v=>H-mb-Math.max(-ymax*0.03,Math.min(v/K,ymax))/ymax*(H-mt-mb);
 let s='';
 for(let p=0;p<=ymax+1e-9;p+=ystep){s+=`<line x1="${ml}" x2="${W-mr}" y1="${Y(p*K)}" y2="${Y(p*K)}" stroke="rgba(255,255,255,.13)" stroke-dasharray="3 4"/><text x="${ml-6}" y="${Y(p*K)+4}" text-anchor="end">${SYM[CUR]}${f0(p)}</text>`}
 for(let g=0;g<=xmax;g+=small?20:10)s+=`<text x="${X(g)}" y="${H-mb+18}" text-anchor="middle">${g}</text>`;
 s+=`<text x="${W-mr}" y="${H-4}" text-anchor="end">GW</text>`;
 const minh=6,base=H-mb,Q=r.Q;
 r.B.forEach(b=>{const col=FM[b.k]?FM[b.k].c:'#888';
  const parts=b.x0<Q&&b.x1>Q?[[b.x0,Q,1],[Q,b.x1,.25]]:[[b.x0,b.x1,b.x1<=Q+1e-9?1:.25]];
  parts.forEach(([a,z,op])=>{const ya=b.c0+(b.c1-b.c0)*(a-b.x0)/b.cap,yz=b.c0+(b.c1-b.c0)*(z-b.x0)/b.cap;
   const y0=Math.min(Y(ya),base-minh),y1=Math.min(Y(yz),base-minh);
   s+=`<path d="M${X(a)},${base} L${X(a)},${y0} L${X(z)},${y1} L${X(z)},${base}Z" fill="${col}" fill-opacity="${op}" stroke="#1f2150" stroke-width=".8"/>`})});
 const grp=[];r.B.forEach(b=>{const g=grp.at(-1);if(g&&g.k===b.k)g.x1=b.x1;else grp.push({k:b.k,x0:b.x0,x1:b.x1,c:b.c0})});
 grp.forEach(g=>{const w=X(g.x1)-X(g.x0),t=FM[g.k]?FM[g.k].s:g.k;if(w>t.length*7+8){const yy=Math.min(Y(g.c),base-minh);s+=`<text class="hl" x="${(X(g.x0)+X(g.x1))/2}" y="${Math.max(mt+12,yy-6)}" text-anchor="middle">${t}</text>`}});
 s+=`<line x1="${ml}" x2="${W-mr}" y1="${Y(A.cap)}" y2="${Y(A.cap)}" stroke="var(--yellow)" stroke-width="1.2" stroke-dasharray="6 5"/><text x="${W-mr-4}" y="${Y(A.cap)-6}" text-anchor="end" style="fill:var(--yellow)">price cap ${money(A.cap,cur)}</text>`;
 let d=`M${X(r.Dm[0].x1)},${mt}`;let px=r.Dm[0].x1;r.Dm.slice(1).forEach(e=>{d+=` L${X(px)},${Y(e.p)} L${X(e.x1)},${Y(e.p)}`;px=e.x1});d+=` L${X(px)},${base}`;
 s+=`<path d="${d}" fill="none" stroke="var(--dem)" stroke-width="2.2"/>`;
 const o2=oth()[cur],mo=obs()[cur],mid=mo==null?r.price:mo;
 if(o2!=null)s+=`<line x1="${ml}" x2="${W-mr}" y1="${Y(o2)}" y2="${Y(o2)}" stroke="var(--ssp)" stroke-width="1.5" stroke-dasharray="2 4"/>`;
 if(mo!=null)s+=`<line x1="${ml}" x2="${W-mr}" y1="${Y(mid)}" y2="${Y(mid)}" stroke="var(--obs)" stroke-width="2.5"/>`;
 s+=`<line x1="${ml}" x2="${X(Q)}" y1="${Y(r.price)}" y2="${Y(r.price)}" stroke="#fff" stroke-width="1.1" stroke-dasharray="5 4"/>`;
 s+=`<circle cx="${X(Q)}" cy="${Y(r.price)}" r="6" fill="#fff" stroke="#1f2150" stroke-width="2"/>`;
 s+=`<text class="hl" x="${X(r.Qd)-8}" y="${mt+12}" text-anchor="end">Demand ${f1(r.Qd)} GW</text>`;
 const midY=Y(mid),modY=Y(r.price),apart=Math.abs(midY-modY)>18;
 if(mo!=null)s+=`<text class="hl" x="${ml+8}" y="${midY-7}" style="fill:var(--obs)">${TN[TGT]} ${money(mid,cur)}</text>`;
 s+=`<text class="hl" x="${ml+8}" y="${apart?(modY>midY?modY+17:modY-7):midY+17}">Model ${money(r.price,cur)}</text>`;
 cs.innerHTML=s;
}
new ResizeObserver(drawCurve).observe(cs);
function bars(){
 const r=res[cur],h=r.rt;
 const list=['gas','coal','lignite','dam','river','wind','solar','geo','biomass','nuclear','oil'].filter(k=>(D.gen[k]||[]).some(v=>v>0)).map(k=>[k,h[k]||0]);
 list.push(['imports',h.imports||0]);
 const mx=Math.max(...list.map(x=>x[1]),1);
 const row=(lab,v,c,cls)=>`<div class="bar"${cls?` style="color:var(--mute)"`:''}><span><span class="sw" style="background:${c}"></span>${lab}</span><span class="t"><i style="width:${v/mx*100}%;background:${c}"></i></span><span class="v">${f1(v)}</span></div>`;
 $('bars').innerHTML=list.map(([k,v])=>row(FM[k].n,v,FM[k].c)).join('')+row('Exports',h.exports||0,'#77769f',1);
 const mo=obs()[cur],gap=mo==null?0:mo-r.price,tol=150;let t;
 if(mo==null)t='No observed price for this hour.';
 else if(r.marg==='cap'&&Math.abs(gap)<tol)t=`The market hit the ${money(A.cap,cur)} price cap, and so does the model: demand exceeds every offer below the cap.`;
 else if(Math.abs(gap)<tol)t=`The modelled ${nm(r.marg).toLowerCase()} price explains this hour within ${money(Math.abs(gap),cur)}.`;
 else if(r.setLink)t=`${r.marg==='exports'?'An export bid to':'An import offer from'} ${LINKNAME[r.setLink]} sets the modelled price. The observed price sits ${money(Math.abs(gap),cur)} ${gap>0?'above':'below'} it.`;
 else if(gap>0)t=`Observed price is ${money(gap,cur)} above the model. ${mo>=A.cap-1?'The market cleared at the cap: bids for more power than was offered below it.':'Dam hydro operators price their water close to the cap in tight hours, and plant start-up costs and ramp limits are not in the model.'}`;
 else t=`Observed price is ${money(-gap,cur)} below the model: plants bid below their full fuel cost (contracts, take-or-pay gas, avoiding a shutdown), or dam hydro released more water than planned.`;
 $('gapnote').textContent=t;
}
function links(){
 const r=res[cur],m=obs()[cur]==null?r.price:obs()[cur],day=r.day;
 $('lnbh').textContent=`Neighbour ${SYM[CUR]}/MWh`;
 $('lnote').textContent=A.trade?`Bulgaria and Greece can import at their day-ahead price plus ${money(A.spread,cur)}, or export at it less the spread, up to ${f0(A.tradeK*100)}% of the published line capacity. The other borders stay at their actual net flow. For Bulgaria and Greece EPİAŞ publishes allocated capacity rather than physical flow, so that is what the flow column shows (negative = export).`:'All borders are fixed at the actual net flow: exports add to demand, imports enter supply at zero cost.';
 const rows=r.lk.map(x=>({n:LINKNAME[x.l],act:-(D.links.allocExp[x.l][cur]||0),cap:f0(D.links.ntcImp[x.l]*A.tradeK)+' / '+f0(D.links.ntcExp[x.l]*A.tradeK),mf:A.trade?f0((r.mflow[x.l]||0)*1000):'n/a',p:x.p}));
 rows.push({n:LINKNAME.OTH,act:r.other*1000,cap:'n/a',mf:'as actual',p:null});
 $('ltab').tBodies[0].innerHTML=rows.map(x=>{const sp=x.p==null?null:x.p-m;
  return `<tr><td>${esc(x.n)}</td><td class="n">${f0(x.act)}</td><td class="n">${x.cap}</td><td class="n">${x.mf}</td><td class="n">${x.p==null?'n/a':money(x.p,cur)}</td><td class="n ${sp==null?'':sp>0?'pos':'negc'}">${sp==null?'':(sp>0?'+':'−')+SYM[CUR]+f0(Math.abs(cv(sp,cur)))}</td></tr>`}).join('')+`<tr><td><b>Net, all borders</b></td><td class="n"><b>${f0(r.net*1000)}</b></td><td class="n"></td><td class="n"></td><td class="n"></td><td class="n"></td></tr>`;
}
const VERS=()=>{const b=clone(DEF);return [
 ['Real-time output, links at actual flows',Object.assign(clone(b),{sched:'rt',trade:false})],
 ['Day-ahead plan (KGÜP), links at actual flows',Object.assign(clone(b),{trade:false})],
 ['Day-ahead plan, links trade on neighbour prices (default)',clone(b)],
 ['Demand from EPİAŞ’s day-ahead load forecast',Object.assign(clone(b),{demand:'lep'})],
 ['Demand with the auction’s price-sensitive bids',Object.assign(clone(b),{demand:'bids'})],
 ['Coal offers revealed from November plans (hydro refitted)',Object.assign(clone(b),{coalMode:'revealed',gasMust:4,damWV:0.4,damSpread:0.3,ligMust:1})],
 ['Version 3: no minimum output for coal and lignite',Object.assign(clone(b),{coalMust:0,ligMust:0,minP:0})],
 ['Version 2: every available plant offers at cost',Object.assign(clone(b),{offerGas:1,offerDam:1,gasBid:0.95,damWV:0.7,damSpread:0.15,coalMust:0,ligMust:0,minP:0})],
 ['What-if: Bulgaria and Greece links 10× larger',Object.assign(clone(b),{tradeK:10})],
 ['Dam hydro as a price-taker (no water value)',Object.assign(clone(b),{damMode:'fixed'})],
 ['Your current settings',null]]};
function fits(){
 const cell=s=>`<td class="n">${SYM[CUR]}${f0(s.mae)}</td><td class="n">${s.corr.toFixed(2)}</td>`;
 $('fitnote').textContent=`Mean absolute error in ${SYM[CUR]}/MWh and correlation over all 168 hours. Lower error is better. A flat line at the weekly average PTF scores ${SYM[CUR]}${f0(flat())}.`;
 $('ftab').tBodies[0].innerHTML=VERS().map(([l,o])=>{const rr=o?ALL(o):res;const a=stats(rr,D.ptf),b=stats(rr,D.smf);return `<tr${o?'':' style="background:rgba(88,226,194,.12)"'}><td>${l}</td>${cell(a)}${cell(b)}</tr>`}).join('');
 const cnt={};res.forEach(r=>cnt[r.marg]=(cnt[r.marg]||0)+1);
 $('mgnote').textContent='What sets the modelled price under your current settings, hours out of 168:';
 $('mgbars').innerHTML=Object.entries(cnt).sort((a,b)=>b[1]-a[1]).map(([k,v])=>`<div class="bar"><span><span class="sw" style="background:${FM[k]?FM[k].c:'#888'}"></span>${esc(nm(k))}</span><span class="t"><i style="width:${v/N*100}%;background:${FM[k]?FM[k].c:'#888'}"></i></span><span class="v">${v}</span></div>`).join('');
}
function flat(){const p=D.ptf.map((v,i)=>cv(v,i));const m=p.reduce((a,b)=>a+b,0)/N;return p.reduce((s,v)=>s+Math.abs(v-m),0)/N}

/* EPİAŞ day-ahead auction: published aggregate offer and bid curves (not plant level) */
const DG=D.dam.grid,decG=t=>{let a=0;return t.split(',').map(v=>(a+=+v)/100)};/* 10 MW units -> GW */
const DS=D.dam.s.map(decG),DB=D.dam.d.map(decG);
const ipg=(ys,p)=>{if(p<=DG[0])return ys[0];for(let j=1;j<DG.length;j++)if(p<=DG[j])return ys[j-1]+(ys[j]-ys[j-1])*(p-DG[j-1])/(DG[j]-DG[j-1]);return ys.at(-1)};
const modQ=(r,p)=>r.B.reduce((s,b)=>s+(p>=b.c1?b.cap:p<b.c0?0:b.cap*(b.c1===b.c0?1:(p-b.c0)/(b.c1-b.c0))),0);
function damH(i){
 const r=res[i],s=DS[i],d=DB[i],cr=D.dam.cross[i],ptf=D.ptf[i];
 let pc=null;for(let p=0;p<=A.cap;p+=5)if(ipg(s,p)>=ipg(d,p)){pc=p;break}
 let pm=null;for(let p=0;p<=A.cap;p+=5)if(ipg(s,p)>=ipg(d,p)+1){pm=p;break}
 let pmod=null;for(let p=0;p<=A.cap;p+=5)if(modQ(r,p)>=r.Qd+1){pmod=p;break}
 return {s,d,cr,ptf,vol:D.dam.vol[i]/1000,bil:(D.cons[i]-D.dam.vol[i])/1000,pio:D.dam.pio[i]/1000,blk:D.dam.blk[i]/1000,
  s0:s[0],sPriced:s.at(-1)-s[0],dPriced:d[0]-d.at(-1),
  upM:pm==null||pc==null?null:pm-pc,upMod:pmod==null?null:Math.max(0,pmod-r.price)}}
const ds=$('ds');
function drawDam(){
 const W=ds.clientWidth,H=ds.clientHeight;if(!W||!H)return;
 const r=res[cur],h=damH(cur),small=W<520,ml=small?46:60,mr=14,mt=16,mb=36,K=rate(cur);
 const xmax=Math.ceil(Math.max(h.s.at(-1),h.d[0])*1.04/5)*5;
 const ytop=A.cap*1.12/K,ystep=nice(ytop/6),ymax=Math.ceil(ytop/ystep)*ystep;
 const X=v=>ml+Math.max(0,Math.min(v,xmax))/xmax*(W-ml-mr),Y=v=>H-mb-Math.max(0,Math.min(v/K,ymax))/ymax*(H-mt-mb),base=H-mb;
 let s='';
 for(let p=0;p<=ymax+1e-9;p+=ystep)s+=`<line x1="${ml}" x2="${W-mr}" y1="${Y(p*K)}" y2="${Y(p*K)}" stroke="rgba(255,255,255,.13)" stroke-dasharray="3 4"/><text x="${ml-6}" y="${Y(p*K)+4}" text-anchor="end">${SYM[CUR]}${f0(p)}</text>`;
 for(let g=0;g<=xmax;g+=small?10:5)s+=`<text x="${X(g)}" y="${H-mb+18}" text-anchor="middle">${g}</text>`;
 s+=`<text x="${W-mr}" y="${H-4}" text-anchor="end">GW</text>`;
 /* what the 0 TL step is made of */
 const bands=[[0,h.pio,'var(--mint)'],[h.pio,h.pio+h.blk,'var(--yellow)'],[h.pio+h.blk,h.s0,'#8fb7ff']];
 bands.forEach(([a,z,c])=>{if(z-a>0.02)s+=`<rect x="${X(a)}" y="${base-9}" width="${Math.max(0,X(z)-X(a))}" height="9" fill="${c}" fill-opacity=".85"/>`});
 /* model merit order moved left by the volume settled outside the auction */
 const mp=[];for(let p=0;p<=A.cap;p+=25){const q=modQ(r,p)-h.bil;mp.push(`${X(q).toFixed(1)},${Y(p).toFixed(1)}`)}
 s+=`<path d="M${mp.join('L')}" fill="none" stroke="#8fb7ff" stroke-width="1.6" stroke-dasharray="5 4"/>`;
 const line=(ys,st,w)=>`<path d="M${ys.map((q,j)=>`${X(q).toFixed(1)},${Y(DG[j]).toFixed(1)}`).join('L')}" fill="none" stroke="${st}" stroke-width="${w}" stroke-linejoin="round"/>`;
 s+=`<path d="M${X(0)},${Y(0)}L${X(h.s0)},${Y(0)}" stroke="var(--mint)" stroke-width="2.6"/>`+line(h.s,'var(--mint)',2.6)+line(h.d,'var(--dem)',2.2);
 s+=`<line x1="${ml}" x2="${W-mr}" y1="${Y(A.cap)}" y2="${Y(A.cap)}" stroke="var(--yellow)" stroke-width="1.2" stroke-dasharray="6 5"/>`;
 if(h.ptf!=null)s+=`<line x1="${ml}" x2="${W-mr}" y1="${Y(h.ptf)}" y2="${Y(h.ptf)}" stroke="var(--obs)" stroke-width="2.2"/><text class="hl" x="${ml+8}" y="${Y(h.ptf)-7}" style="fill:var(--obs)">PTF ${money(h.ptf,cur)}</text>`;
 const cq=h.cr?h.cr[1]/1000:h.vol;s+=`<circle cx="${X(cq)}" cy="${Y(h.ptf)}" r="6" fill="var(--obs)" stroke="#1f2150" stroke-width="2"/>`;
 const rt=X(cq)>W-mr-110;s+=`<text class="hl" x="${rt?X(cq)-10:X(cq)+10}" y="${Math.min(base-16,Y(h.ptf)+18)}" text-anchor="${rt?'end':'start'}">cleared ${f1(cq)} GW</text>`;
 ds.innerHTML=s;
}
new ResizeObserver(drawDam).observe(ds);
function damPanel(){
 const h=damH(cur),up=v=>v==null?'beyond the cap':`+${money(v,cur)}`;
 $('dtitle').textContent=`What the market actually bid, ${hl(cur)}`;
 $('dnote').textContent='EPİAŞ publishes the auction’s offers and bids as one aggregate curve each. It does not publish anyone’s individual bids, only each company’s matched volumes. The coloured strip shows what the zero-price step is made of. The dashed line is the model’s merit order, moved left by the consumption settled outside the auction, so the two can be compared.';
 $('leg3').innerHTML=`<span><span class="lk" style="border-color:var(--mint)"></span>Offers (supply)</span><span><span class="lk" style="border-color:var(--dem)"></span>Bids (demand)</span><span><span class="lk" style="border-color:#8fb7ff;border-top-style:dashed"></span>Model merit order, shifted</span><span><span class="sw" style="background:var(--mint)"></span>Offered at any price</span><span><span class="sw" style="background:var(--yellow)"></span>Accepted block offers</span><span><span class="lk" style="border-color:var(--obs)"></span><b>PTF</b></span>`;
 const rows=[['Cleared in the auction',`${f1(h.vol)} GW`],['Consumption settled outside it (bilateral contracts)',`${f1(h.bil)} GW`],['Offered at any price',`${f1(h.pio)} GW`],['Accepted block offers, shown at 0',`${f1(h.blk)} GW`],['Offers with a price, 0 to cap',`${f1(h.sPriced)} GW`],['Bids with a price, 0 to cap',`${f1(h.dPriced)} GW`],['Price rise for 1 GW more demand: market',up(h.upM)],['Same, in the model',up(h.upMod)]];
 $('dmtab').tBodies[0].innerHTML=rows.map(([a,b])=>`<tr><td>${a}</td><td class="n">${b}</td></tr>`).join('');
 const ok=h.cr!=null;
 $('dfind').textContent=(ok?`The published curves cross at ${money(h.cr[0],cur)}, against a PTF of ${money(h.ptf,cur)}. `:`Bids at the cap exceeded every offer, so the curves never cross and PTF settled at the cap. `)+`Only ${f1(h.sPriced)} GW of offers carried a price this hour, so the auction is steep at the margin. Across the week, 1 GW more demand would have lifted PTF by a median ${money(DAMW.m,cur)} in the real curves, against ${money(DAMW.mod,cur)} in the model. The published figure overstates it, because more block orders would be accepted if demand rose.`;
}
let DAMW={m:0,mod:0};
function damWeek(){const a=[],b=[];for(let i=0;i<N;i++){const h=damH(i);if(h.upM!=null)a.push(h.upM);if(h.upMod!=null)b.push(h.upMod)}const md=x=>{x.sort((p,q)=>p-q);return x[x.length>>1]||0};DAMW={m:md(a),mod:md(b)}}
const ws=$('ws');let wsGeo=null;
function drawWeek(){
 const W=ws.clientWidth,H=ws.clientHeight;if(!W||!H)return;
 const small=W<520,ml=small?46:60,mr=10,mt=8,gp=26,mb=24,h1=(H-mt-gp-mb)*0.5,h2=H-mt-gp-mb-h1;
 const X=i=>ml+i/(N-1)*(W-ml-mr);
 const val=(k,i)=>res[i].rt[k]||0;
 let mxg=0;for(let i=0;i<N;i++)mxg=Math.max(mxg,WK.reduce((s,k)=>s+val(k,i),0));
 const gmax=Math.ceil(mxg/10)*10,Yg=v=>mt+h1-v/gmax*h1;let s='',base=new Array(N).fill(0);
 for(let g=0;g<=gmax;g+=small?gmax/2:gmax/4)s+=`<line x1="${ml}" x2="${W-mr}" y1="${Yg(g)}" y2="${Yg(g)}" stroke="rgba(255,255,255,.13)" stroke-dasharray="3 4"/><text x="${ml-6}" y="${Yg(g)+4}" text-anchor="end">${f0(g)} GW</text>`;
 WK.forEach(k=>{const top=base.map((b,i)=>b+val(k,i));
  s+=`<path d="M${top.map((v,i)=>`${X(i).toFixed(1)},${Yg(v).toFixed(1)}`).join('L')}L${base.map((v,i)=>`${X(i).toFixed(1)},${Yg(v).toFixed(1)}`).reverse().join('L')}Z" fill="${FM[k].c}" fill-opacity=".9"/>`;base=top});
 let pm=0;for(let i=0;i<N;i++)pm=Math.max(pm,cv(A.cap,i),cv(D.ptf[i],i),cv(D.smf[i]||0,i),cv(res[i].price,i));
 const pst=nice(pm*1.05/(small?2:5)),pmax=Math.ceil(pm*1.05/pst)*pst,p0=mt+h1+gp,Yp=v=>p0+h2-Math.max(0,Math.min(v,pmax))/pmax*h2;
 for(let p=0;p<=pmax+1e-9;p+=pst)s+=`<line x1="${ml}" x2="${W-mr}" y1="${Yp(p)}" y2="${Yp(p)}" stroke="rgba(255,255,255,.13)" stroke-dasharray="3 4"/><text x="${ml-6}" y="${Yp(p)+4}" text-anchor="end">${SYM[CUR]}${f0(p)}</text>`;
 const segs=(arr,st,w,da)=>{let d='',pen=false;arr.forEach((v,i)=>{if(v==null){pen=false;return}d+=`${pen?'L':'M'}${X(i).toFixed(1)},${Yp(cv(v,i)).toFixed(1)}`;pen=true});return `<path d="${d}" fill="none" stroke="${st}" stroke-width="${w}"${da?` stroke-dasharray="${da}"`:''}/>`};
 s+=segs(oth(),'var(--ssp)',1.1,'2 3')+segs(res.map(r=>r.price),'#fff',1.6,'5 3')+segs(obs(),'var(--obs)',2.2);
 for(let d=0;d<7;d++){const x=X(d*24);s+=`<line x1="${x}" x2="${x}" y1="${mt}" y2="${H-mb}" stroke="rgba(255,255,255,.2)"/><text x="${X(d*24+12)}" y="${H-6}" text-anchor="middle">${small?DAYS[d].split(' ')[1]:DAYS[d]}</text>`}
 const cx=X(cur);s+=`<line x1="${cx}" x2="${cx}" y1="${mt}" y2="${H-mb}" stroke="#fff" stroke-width="1.5"/><circle cx="${cx}" cy="${Yp(cv(obs()[cur]==null?res[cur].price:obs()[cur],cur))}" r="4.5" fill="var(--obs)" stroke="#1f2150" stroke-width="2"/>`;
 ws.innerHTML=s;wsGeo={ml,mr,W};
}
new ResizeObserver(drawWeek).observe(ws);
let drag=false;const pick=e=>{if(!wsGeo)return;const b=ws.getBoundingClientRect();go(Math.round(Math.max(0,Math.min(1,(e.clientX-b.left-wsGeo.ml)/(wsGeo.W-wsGeo.ml-wsGeo.mr)))*(N-1)))};
ws.addEventListener('pointerdown',e=>{drag=true;pick(e)});ws.addEventListener('pointermove',e=>{if(drag)pick(e)});window.addEventListener('pointerup',()=>drag=false);
function headline(){
 const cnt={};res.forEach(r=>cnt[r.marg]=(cnt[r.marg]||0)+1);const st=stats(res,obs());
 const dam=(cnt.dam||0)+(cnt.damx||0),nb=(cnt.imports||0)+(cnt.exports||0);
 $('title').textContent=`Gas set Türkiye's modelled price in ${(cnt.gas||0)+(cnt.gasx||0)} of 168 hours, imported coal in ${cnt.coal||0} and dam hydro in ${dam}; Bulgaria and Greece ${nb?'in '+nb:'in none'}. The model tracks the ${TN[TGT]} within ${SYM[CUR]}${f0(st.mae)} a MWh on average.`;
 $('cnote').textContent='Blocks are each source’s output or available capacity this hour at its marginal cost, cheapest first. Faded blocks lie beyond the clearing point.';
 $('barnote').textContent='Real-time output this hour, GW (EPİAŞ).';
}
const AS=[
 ['gasTl','BOTAŞ gas tariff for power plants','TL/Sm³','BOTAŞ, December 2026, all tiers (unchanged since 4 April 2026)','t-src'],
 ['gasKwh','Gas energy content','kWh/Sm³','BOTAŞ billing basis, 9,155 kcal/Sm³ gross','t-src'],
 ['gasEffBest','Best gas plant efficiency, gross','%','Newest CCGTs, about 61% net LHV','t-est'],
 ['gasEffWorst','Worst gas plant efficiency, gross','%','Old CCGTs and gas engines at part load','t-est'],
 ['gasVom','Gas variable O&M','TL/MWh','About €2/MWh','t-est'],
 ['gasBid','Gas plants bid at','× cost','Fitted: share of full BOTAŞ-tariff cost that gas plants offer at','t-fit'],
 ['gasMust','Gas must-run (CHP, industrial)','GW','Fitted; gas never fell below about 1.9 GW all week','t-fit'],
 ['offerGas','Gas capacity offered at cost','share','Fitted: the rest is held back and offers on a ramp up to the price cap. EPİAŞ’s auction curves show only 2 to 3 GW offered above PTF','t-fit'],
 ['offerDam','Unused reservoir capacity offered at gas cost','share','Fitted: the rest offers on a ramp from gas cost up to the cap','t-fit'],
 ['api2','Imported coal, API2 benchmark','$/t','ICE API2 front months, 30 Nov to 7 Dec ($131.80 to $136.40)','t-est'],
 ['freight','Turkish delivered coal vs API2','$/t','Fitted: Turkish plants buy Russian, Colombian and South African coal below the Rotterdam benchmark','t-fit'],
 ['coalKcal','Coal energy content','kcal/kg','API2 basis (6,000 NAR)','t-src'],
 ['coalEffBest','Best imported-coal efficiency','%','Supercritical units','t-est'],
 ['coalEffWorst','Worst imported-coal efficiency','%','Older subcritical units','t-est'],
 ['coalVom','Coal variable O&M','TL/MWh','About €3/MWh','t-est'],
 ['lignite','Lignite and local coal variable cost','TL/MWh','Mine-mouth fuel cost; no public price','t-est'],
 ['coalMust','Imported coal kept on at minimum output','share','Fitted on 3–30 Nov: this share of available coal capacity offers at the low price below rather than shut down','t-fit'],
 ['ligMust','Lignite kept on at minimum output','share','Fitted on 3–30 Nov: as for coal; the rest offers at the lignite cost','t-fit'],
 ['minP','Price of minimum-output offers','TL/MWh','Fitted on 3–30 Nov: what coal and lignite plants accept to stay on through a windy night or a weekend','t-fit'],
 ['co2','Carbon price','€/t','Türkiye ETS pilot 2026: reporting only, no surrender obligation. Set to an EU price to test a CBAM-style cost.','t-src'],
 ['oil','Fuel oil and other thermal','TL/MWh','Tiny volumes','t-est'],
 ['damWV','Dam hydro water value','× gas cost','Fitted: dam output above the day’s base flow offers around this share of a mid-fleet gas plant’s cost','t-fit'],
 ['damSpread','Water-value spread across dams','±share','Fitted: dam offers ramp from (1 − spread) to (1 + spread) × water value','t-fit'],
 ['damSpare','Unused dam capacity priced at','× gas cost','Available but unscheduled reservoir capacity','t-est'],
 ['tradeK','Link capacity that trades on price','× published','1 = Bulgaria and Greece links up to their published capacity (BG 432 in / 334 out, GR 216 in / 166 out MW)','t-src'],
 ['spread','Cross-border trading spread','TL/MWh','Capacity auction cost, losses and risk','t-est'],
 ['cap','Day-ahead price cap','TL/MWh','EPDK maximum price limit, from 4 April 2026','t-src']];
function buildA(){
 const avg=(k,j)=>{const a=D.eak&&D.eak[k];if(!a)return 'n/a';let s=0;for(let i=j*24;i<j*24+24;i++)s+=a[i]||0;return f1(s/24/1000)};
 $('dtab').tBodies[0].innerHTML=DAYS.map((d,j)=>`<tr><td>${d}</td><td class="n">${D.fx.EURTRY[j].toFixed(2)}<span class="tag t-src">TCMB</span></td><td class="n">${D.fx.USDTRY[j].toFixed(2)}<span class="tag t-src">TCMB</span></td><td class="n">${avg('gas',j)}<span class="tag t-obs">EAK</span></td><td class="n">${avg('coal',j)}<span class="tag t-obs">EAK</span></td><td class="n">${avg('lignite',j)}<span class="tag t-obs">EAK</span></td></tr>`).join('');
 $('atab').tBodies[0].innerHTML=AS.map(([k,l,u,n,t])=>`<tr><td>${l}<span class="tag ${t}">${t==='t-src'?'sourced':t==='t-fit'?'fitted':'guess'}</span></td><td class="n"><input id="a_${k}" type="number" step="any" value="${A[k]}" aria-label="${l}"> ${u}</td><td>${esc(n)}</td></tr>`).join('');
 ['gas','coal','lignite'].forEach(k=>$('v_'+k).value=A.availAdj[k]);
}
$('atab').addEventListener('input',e=>{const t=e.target;if(t.tagName!=='INPUT'||t.value==='')return;const v=parseFloat(t.value);if(!isFinite(v))return;A[t.id.slice(2)]=v;refresh()});
document.querySelector('.inl').addEventListener('input',e=>{const t=e.target;if(!t.dataset.av)return;const v=parseFloat(t.value);if(!isFinite(v))return;A.availAdj[t.dataset.av]=v*1;refresh()});
const seg=(id,attr,fn)=>$(id).addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;fn(b.dataset[attr]);syncSegs();leg1();leg2();refresh()});
seg('tseg','t',v=>TGT=v);seg('dseg','d',v=>A.demand=v);seg('sseg','s',v=>A.sched=v);seg('cseg','c',v=>A.trade=v==='1');seg('xseg','x',v=>CUR=v);
const press=(id,f)=>[...$(id).children].forEach(c=>c.setAttribute('aria-pressed',f(c)));
function syncSegs(){press('tseg',c=>c.dataset.t===TGT);press('sseg',c=>c.dataset.s===A.sched);press('dseg',c=>c.dataset.d===A.demand);press('cseg',c=>(c.dataset.c==='1')===!!A.trade);press('xseg',c=>c.dataset.x===CUR)}
$('reset').addEventListener('click',()=>{A=clone(DEF);buildA();syncSegs();refresh()});
function render(){
 $('hr').value=cur;$('hlbl').textContent=hl(cur);
 [...$('days').children].forEach((b,j)=>b.setAttribute('aria-pressed',j===Math.floor(cur/24)));
 $('ctitle').textContent=`Supply and demand, ${hl(cur)}`;
 kpis();bars();links();drawCurve();drawWeek();damPanel();drawDam();
}
function go(i){cur=Math.max(0,Math.min(N-1,i));render()}
function refresh(){res=ALL(A);damWeek();headline();fits();render()}
$('hr').addEventListener('input',e=>go(+e.target.value));
$('prev').addEventListener('click',()=>go(cur-1));$('next').addEventListener('click',()=>go(cur+1));
const IPLAY='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.4-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/></svg>',IPAUSE='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="5" width="4.2" height="14" rx="1.2"/><rect x="13.8" y="5" width="4.2" height="14" rx="1.2"/></svg>';const setPlay=on=>{const b=$('play');b.innerHTML=on?IPAUSE:IPLAY;b.setAttribute('aria-label',on?'Pause':'Play');b.title=on?'Pause':'Play';b.setAttribute('aria-pressed',on)};
$('play').addEventListener('click',()=>{if(timer){clearInterval(timer);timer=null;setPlay(false)}else{timer=setInterval(()=>go((cur+1)%N),450);setPlay(true)}});
document.addEventListener('keydown',e=>{if(e.target.tagName==='INPUT')return;if(e.key==='ArrowLeft')go(cur-1);if(e.key==='ArrowRight')go(cur+1)});
$('nbfind').innerHTML=/*NBFIND*/'';
buildA();syncSegs();leg1();leg2();refresh();
const navA=[...document.querySelectorAll('.nav a')];const secs=navA.map(a=>document.getElementById(a.getAttribute('href').slice(1)));
const spy=()=>{let k=0;secs.forEach((e,j)=>{if(e&&e.getBoundingClientRect().top<window.innerHeight*0.35)k=j});navA.forEach((a,j)=>a.setAttribute('aria-current',j===k))};
window.addEventListener('scroll',spy,{passive:true});spy();
}
