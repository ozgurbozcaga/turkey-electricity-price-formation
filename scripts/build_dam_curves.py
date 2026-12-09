"""Decode the EPIAS DAM aggregate supply/demand curves (markets/dam/data/supply-demand)
from the compact text dump into JSON.

Text format, one line per hour h (0 = 1 Dec 2026 00:00 TRT):
  h|crossPrice|crossQty|supply deltas|demand deltas
crossQty is MW. Deltas are in units of 10 MW on the price grid GRID (TL/MWh); first value is the
quantity offered (supply) or bid (demand) at 0 TL, later values are increments.
Supply is cumulative offers at or below the price; demand is cumulative bids at or above.
"""
import json, pathlib
R = pathlib.Path(__file__).resolve().parent.parent / 'data' / 'raw'
GRID = [0, 100, 250, 500, 750, 1000, 1250, 1500, 1750] + list(range(2000, 4501, 50))
hours = []
for line in (R / 'epias_dam_curves.txt').read_text().strip().split('\n'):
    h, cp, cq, s, d = line.split('|')
    def cum(x):
        out, t = [], 0
        for v in map(int, x.split(',')):
            t += v; out.append(t * 10)
        return out
    hours.append({'h': int(h), 'cross': [float(cp), int(cq)] if cp else None,
                  'supply': cum(s), 'demand': cum(d)})
assert len(hours) == 168 and all(len(x['supply']) == len(GRID) for x in hours)
out = {'source': 'EPIAS Transparency, electricity-service/v1/markets/dam/data/supply-demand, '
                 'pulled 2026-12-09 for 1-7 Dec 2026 TRT; resampled to GRID',
       'units': {'price': 'TL/MWh', 'qty': 'MW'},
       'grid': GRID, 'hours': hours}
(R / 'epias_dam_supply_demand_curves.json').write_text(json.dumps(out, separators=(',', ':')))
print('ok', len(hours))
