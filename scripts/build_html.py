"""Inline processed data, model and app into the template -> docs/index.html. Run from repo root."""
import json
t=open('model/template.html').read()
app=open('model/app.js').read().replace("/*NBFIND*/''",json.dumps(open('model/_nbfind.html').read()))
t=t.replace("const D=/*DATA*/null;","const D="+open('data/processed/hourly_2026-12-01_07.json').read()+";").replace("/*MODEL*/",open('model/model.js').read()).replace("/*APP*/",app)
open('docs/index.html','w').write(t)
print('wrote docs/index.html',len(t))
