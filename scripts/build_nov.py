"""data/raw/nov -> data/processed/hourly_2026-11-03_30.json (training set for the fit). Run from repo root."""
import json
R='data/raw/nov/'
E=json.load(open(R+'epias_nov.json'));NB=json.load(open(R+'nb.json'));F=json.load(open(R+'tcmb_fx_nov.json'))
rates={int(t.split(':')[0]):(float(t.split(':')[1]),float(t.split(':')[2])) for t in F['raw'].split()}
eur,usd=[],[]
for d in range(3,31):
    k=max(x for x in rates if x<=d); eur.append(rates[k][0]); usd.append(rates[k][1])
K={f:E['k_'+f] for f in ['gas','dam','lig','river','coal','wind','solar','oil','geo','bio']}
ren=lambda m:dict(gas=m['gas'],dam=m['dam'],lignite=m['lig'],river=m['river'],coal=m['coal'],wind=m['wind'],solar=m['solar'],oil=m['oil'],geo=m['geo'],biomass=m['bio'])
kg=ren(K)
n=672;z=[0]*n
eak=dict(gas=E['a_gas'],dam=E['a_dam'],lignite=E['a_lig'],coal=E['a_coal'],oil=E['a_oil'],river=K['river'],wind=K['wind'],solar=K['solar'],geo=K['geo'],biomass=K['bio'])
gen=dict(kg,imports=[max(0,v) for v in E['ie']],exports=[max(0,-v) for v in E['ie']])
out=dict(start='2026-11-03T00:00+03:00',tz='TRT (UTC+3)',hours=n,note='Training set. gen = KGUP (real-time generation not pulled); eak for renewables = KGUP.',
 ptf=E['ptf'],smf=E['smf'],cons=E['cons'],gen=gen,kgup=kg,eak=eak,
 fx=dict(EURTRY=eur,USDTRY=usd),nb=dict(BG=NB['BG'],GR=NB['GR']),
 links=dict(net=E['ie'],ntcImp=dict(BG=432,GR=216),ntcExp=dict(BG=334,GR=166),allocExp=dict(BG=E['alloc'],GR=z),allocImp=dict(BG=z,GR=z)),
 reserves=dict(pfc=E['pfc'],sfc=E['sfc']))
json.dump(out,open('data/processed/hourly_2026-11-03_30.json','w'))
print('ok',len(eur))
