"""raw -> data/processed/hourly_2026-12-01_07.json. Run from repo root."""
import json
R='data/raw/'
P=json.load(open(R+'epias_prices_cons.json'));G=json.load(open(R+'epias_realtime_generation.json'));K=json.load(open(R+'epias_kgup_eak.json'))
I=json.load(open(R+'epias_interconnector.json'));FX=json.load(open(R+'tcmb_fx.json'))
BG=json.load(open(R+'bg.json'))['BG']['p'];GR=json.load(open(R+'gr.json'))['GR']['p']
add=lambda *a:[sum(x) for x in zip(*a)]
rt=dict(gas=G['naturalGas'],dam=G['dammedHydro'],lignite=add(G['lignite'],G['asphaltiteCoal'],G['blackCoal']),river=G['river'],coal=G['importCoal'],
 wind=G['wind'],solar=G['sun'],oil=G['fueloil'],geo=G['geothermal'],biomass=add(G['biomass'],G['wasteheat']),
 imports=[max(0,v) for v in G['importExport']],exports=[max(0,-v) for v in G['importExport']])
def kmap(x): return dict(gas=x['dogalgaz'],dam=x['barajli'],lignite=add(x['linyit'],x['tasKomur']),river=x['akarsu'],coal=x['ithalKomur'],
 wind=x['ruzgar'],solar=x['gunes'],oil=x['fuelOil'],geo=x['jeotermal'],biomass=add(x['biokutle'],x['diger']))
out=dict(start='2026-12-01T00:00+03:00',tz='TRT (UTC+3)',ptf=P['ptf'],smf=P['smf'],cons=P['cons'],gen=rt,kgup=kmap(K['dpp']),eak=kmap(K['aic']),
 fx=dict(EURTRY=FX['EURTRY'],USDTRY=FX['USDTRY']),nb=dict(BG=BG,GR=GR),
 links=dict(net=G['importExport'],ntcImp=dict(BG=432,GR=216),ntcExp=dict(BG=334,GR=166),allocExp=dict(BG=I['alloc_TRBG_MW'],GR=[0]*168),allocImp=dict(BG=I['alloc_BGTR_MW'],GR=[0]*168),capPriceExpBG=I['capprice_TRBG_TL']))
# EPIAS DAM aggregate hourly curves (delta-encoded, 10 MW units, see scripts/build_dam_curves.py) and DAM volumes
L=[l.split('|') for l in open(R+'epias_dam_curves.txt').read().strip().split('\n')]
V=json.load(open(R+'epias_dam_volumes.json'))
out['lep']=json.load(open(R+'epias_load_estimation_plan.json'))['lep']
out['dam']=dict(grid=json.load(open(R+'epias_dam_supply_demand_curves.json'))['grid'],s=[l[3] for l in L],d=[l[4] for l in L],
 cross=[[float(l[1]),int(l[2])] if l[1] else None for l in L],vol=V['matchedVolume'],blk=V['blockSellMatched'],pio=V['priceIndependentOffer'])
json.dump(out,open('data/processed/hourly_2026-12-01_07.json','w'),separators=(',',':'))
print('ok')
