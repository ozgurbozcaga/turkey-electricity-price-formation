"""Inline processed data, model and app into the template -> docs/index.html. Run from repo root."""
import json
t=open('model/template.html').read()
app=open('model/app.js').read().replace("/*NBFIND*/''",json.dumps(open('model/_nbfind.html').read()))
t=t.replace("const D=/*DATA*/null;","const D="+open('data/processed/hourly_2026-12-01_07.json').read()+";").replace("/*MODEL*/",open('model/model.js').read()).replace("/*APP*/",app)
NM={'ENERJİSAEÜ':'Enerjisa Üretim','ENKAKIRKLARELİ':'Enka Kırklareli','İÇ_ANADOLU':'İç Anadolu','ACWA GÜÇ':'ACWA Güç','ATLAS EN.':'Atlas Enerji','KLHN-KALE':'Kalehan Kale','KALEHAN G':'Kalehan G'}
FN={'gas':'Gas','coal':'Imported coal','lig':'Lignite','dam':'Dam hydro'}
F={};M={}
for l in open('data/raw/companies/company_summary.txt').read().strip().split('\n')[1:]:
    x=l.split('|')
    if x[0]=='F': F.setdefault(x[1],[]).append(x)
    else: M[x[1]]=x
rows=[];seen=set()
for fuel in ['gas','coal','lig','dam']:
    for id_,fs in sorted(F.items(),key=lambda kv:-max(int(f[4]) for f in kv[1] if f[3]==fuel) if any(f[3]==fuel for f in kv[1]) else 0):
        for f in fs:
            if f[3]!=fuel: continue
            u=f[9].split(',');m=M.get(id_);first=id_ not in seen;seen.add(id_);sv=f'{int(m[3])/1000:.1f}' if first else '″';bv=f'{int(m[4])/1000:.1f}' if first else '″'
            rows.append(f"<tr><td>{NM.get(f[2],f[2])}</td><td>{FN[fuel]}</td><td class=\"n\">{int(f[4])/1000:.1f}</td><td class=\"n\">{int(f[5])/1000:.1f}</td><td class=\"n\">{u[0]}%</td><td class=\"n\">{u[-1]}%</td><td class=\"n\">{sv}</td><td class=\"n\">{bv}</td></tr>")
t=t.replace('<!--COMPANIES-->',''.join(rows)).replace('<!--COFIND-->',open('model/_cofind.html').read())
open('docs/index.html','w').write(t)
print('wrote docs/index.html',len(t))
