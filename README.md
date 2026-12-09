# Türkiye electricity price formation

An hour-by-hour view of how Türkiye's day-ahead electricity price (PTF) formed over one week, 1 to 7 December 2026 (TRT, UTC+3). For each of the 168 hours the dashboard draws a merit-order supply curve, stacked by fuel, against demand. It compares the modelled clearing price with the actual PTF, or with the balancing-market SMF. Gas, coal, carbon, availability and the other inputs can be edited on the page. Prices show in TRY, EUR or USD.

Open `docs/index.html` in a browser. It is a single self-contained file with the data inlined. It is a companion to [uk-electricity-price-formation](https://github.com/ozgurbozcaga/uk-electricity-price-formation) and reuses its code and design.

## Headline result

- The default model (v3) explains hourly PTF within **280 TL/MWh on average (about €5)**, with a correlation of 0.86. A flat line at the weekly mean (2,946 TL) scores 604. Fitted on six days and scored on the seventh, for every day, the error is also 280, and the same settings win in every fold.
- **Modelling how plants offer into the auction mattered most.** Version 2 offered every available plant at cost (error 325). EPİAŞ's published auction curves show only 2 to 3 GW offered above PTF on average, against about 20 GW of spare capacity in that model. In v3, 40% of gas capacity and all unused reservoir capacity are held back and offer on a ramp up to the 4,500 TL cap. Netting bilateral contracts out of the auction on its own changes nothing: if every plant offered at cost, the auction and the whole-system merit order clear at the same price.
- Gas set the modelled price in 57 hours, dam hydro (scheduled or unused) in 63, imported coal in 47. When gas ran above 6 GW, PTF averaged 3,596 TL, close to the cost of a gas plant on the BOTAŞ tariff. Otherwise it averaged 2,584.
- **Neighbouring markets do not set the Turkish price, unlike in the UK.** Bulgaria and Greece links are about 650 MW in and 500 MW out, against 32 to 56 GW of demand. Bulgarian (€363) and Greek (€262) day-ahead prices sat far above PTF (€53) all week, so the links run flat out towards Europe as about 0.5 GW of extra demand. Treating them that way moves the error from 309 to 280 TL, but an import offer sets the price in only 1 hour and an export bid in none.
- **EPİAŞ's day-ahead load forecast does not beat actual consumption.** Used as demand it raises the error to 300 TL (299 refitted, 311 leave-one-day-out). It missed actual consumption by 670 MW on average, mostly under-forecasting midday by about 0.8 to 1 GW. It is available as a switch on the page.
- **Plant-level day-ahead bids are not public.** The hourly aggregate auction curves are, and they still look steeper at the margin than the model: 1 GW more demand lifts PTF by a median of about 490 TL in the published curves, against about 50 TL in the model. The published figure overstates it, because accepted block orders sit at 0 TL and more blocks would clear if demand rose.

| Version | MAE vs PTF (TL) | r | MAE vs SMF (TL) | r |
|---|---:|---:|---:|---:|
| Real-time output, links trade | 387 | 0.76 | 701 | 0.59 |
| KGÜP day-ahead plan, links at actual flows | 309 | 0.84 | 723 | 0.67 |
| **KGÜP, links trade on neighbour prices (default)** | **280** | **0.86** | 674 | 0.69 |
| Demand from EPİAŞ's day-ahead load forecast | 300 | 0.85 | 719 | 0.64 |
| Version 2: every available plant offers at cost | 325 | 0.84 | 708 | 0.70 |
| What-if: Bulgaria and Greece links 10× larger | 691 | 0.80 | 650 | 0.66 |
| Dam hydro as a price-taker | 298 | 0.84 | 689 | 0.68 |

The figures come from `node scripts/fit.js`. Run `node scripts/calibrate.js` for the grid search and leave-one-day-out check.

## Method

- **Must-run supply.** Wind, solar, run-of-river, geothermal and biomass enter at their output, at zero cost. By default that output is the final day-ahead production plan (KGÜP); real-time output is an option.
- **Thermal plant.** Lignite, imported coal and gas enter at the higher of available capacity (EAK) and output.
- **Gas.** BOTAŞ power tariff of 18 TL/Sm³, which is 1,692 TL/MWh at the tariff's 10.64 kWh/Sm³ basis. Efficiency ramps from 55% to 40% gross across four blocks. A fitted 3 GW runs regardless of price (cogeneration and industrial sites). Of the rest, a fitted 60% of available capacity offers at 90% of full cost; the other 40% is held back and offers on a ramp from the worst plant's cost up to the cap.
- **Imported coal.** API2 less a fitted $30/t, at 6,000 kcal/kg and 41% to 34% efficiency. Lignite is a guessed 1,600 TL/MWh.
- **Dam hydro.** The day's lowest scheduled output is base flow. Output above it offers on a ramp around a fitted water value of 60% of a mid-fleet gas plant's cost, spread ±50%. Unused available reservoir capacity offers on a ramp from gas cost up to the cap.
- **Neighbours.** Bulgaria and Greece offer imports at their price plus 300 TL, and bid for exports at it less 300 TL, up to published line capacity. Other borders (Georgia, Nakhchivan, Iraq, Syria) stay at their actual net flow.
- **Demand and cap.** Demand is real-time consumption, price-inelastic. The price is capped at EPDK's 4,500 TL/MWh.
- **Carbon.** Zero by default. The TR ETS pilot has no surrender obligation in 2026. The value is editable.

## Data sources

**Plant-level day-ahead bids are not public.** EPİAŞ treats each participant's offers as confidential, and the Transparency Platform has no endpoint for them. It does publish the hourly aggregate offer and bid curve of the whole auction, which this repo now includes for all 168 hours (`markets/dam/data/supply-demand`, stored in `data/raw/epias_dam_supply_demand_curves.json`). The crossing of those curves lands within 21 TL of PTF on average; in the two remaining hours bids at the 4,500 TL cap exceeded every offer. Matched block orders, price-independent offers and bids, and flexible orders are in `data/raw/epias_dam_volumes.json`. Matched blocks appear in the published curve at 0 TL, and rejected blocks are not published, so the curve understates how much supply really bid a price.


| Input | Source |
|---|---|
| PTF (day-ahead MCP), SMF | EPİAŞ Transparency, `electricity-service/v1/markets/dam/data/mcp`, `markets/bpm/data/system-marginal-price` |
| Real-time generation by fuel, net import/export | `generation/data/realtime-generation` |
| KGÜP (final day-ahead production plan) | `generation/data/dpp`, region TR1 |
| EAK (available installed capacity) | `generation/data/aic`, region TR1 |
| Consumption | `consumption/data/realtime-consumption` |
| Day-ahead load forecast (LEP) | `consumption/data/load-estimation-plan` |
| Line capacities, cross-border capacity auctions | `transmission/data/line-capacities`, `transmission/data/capacity-demand` |
| Day-ahead aggregate offer and bid curves (hourly) | `markets/dam/data/supply-demand` (one call per hour) |
| Matched volume, block orders, price-independent offers and bids | `markets/dam/data/clearing-quantity`, `amount-of-block-buying`, `amount-of-block-selling`, `price-independent-bid`, `price-independent-offer` |
| Spot gas reference price (GRF) | `natural-gas-service/v1/markets/sgp/data/daily-reference-price` (context: 25,675 to 27,685 TL per 1,000 Sm³) |
| Gas tariff for power plants | BOTAŞ tariff from 4 April 2026, unchanged in December 2026 |
| EUR/TRY, USD/TRY | TCMB indicative rates (forex selling) |
| Bulgaria and Greece day-ahead | Energy-Charts API (Fraunhofer ISE) |
| API2 coal | TheCoalHub chart captions: $136.40 (Dec-26, 30 Nov), $131.80 (Jan-27, 7 Dec). The weekly $134 is a guess. |
| Price cap | EPDK decision of 3 April 2026 (4,500 TL/MWh) |

## Getting EPİAŞ data

EPİAŞ's data, on the website and through the API, needs a free account. Register at giris.epias.com.tr. The API swaps your username and password for a TGT token (valid about two hours), which goes in a `TGT` header on each call. `scripts/fetch_epias.mjs` does this for any week:

```
EPIAS_USER=... EPIAS_PASS=... node scripts/fetch_epias.mjs 2026-12-01 2026-12-07
```

The data in this repo was pulled with the same endpoints from a signed-in browser session. The script has not yet been run end to end.

## Limits

- The parameters are fitted on one week and are indicative.
- There are no minimum-stable-generation or start-up constraints. That is why the model misses the very low prices early on 7 December (350 to 600 TL), when coal stayed on through a windy, low-demand night.
- EPİAŞ publishes allocated cross-border capacity, not physical flows by border. Türkiye-to-Bulgaria capacity sold at only €3 to €8/MWh, which is hard to square with the €300 price gap in the Energy-Charts data. Either exports were held back administratively, or the Bulgarian and Greek prices need a second source. The neighbour conclusion holds either way.
- No nuclear output or plan was reported for Akkuyu this week.
- KGÜP and EAK cover licensed plants. Unlicensed solar appears as lower consumption.

## Repository layout

```
docs/index.html                         dashboard (self-contained)
model/model.js                          merit-order and clearing model
model/app.js                            dashboard logic
model/template.html                     dashboard template (styles and layout from the UK version)
model/_nbfind.html                      neighbour finding text
data/raw/                               inputs as pulled
data/processed/hourly_2026-12-01_07.json  hourly inputs used by the model
scripts/build_data.py                   raw -> processed
scripts/build_html.py                   processed + model + app + template -> docs/index.html
scripts/build_dam_curves.py             decode the day-ahead curve dump into JSON
scripts/compare_dam_curves.js           compare the model's merit order with the published auction curves
scripts/fit.js                          fit statistics
scripts/calibrate.js                    grid search and leave-one-day-out validation
scripts/fetch_epias.mjs                 pull EPİAŞ inputs for another week with your account
```

Rebuild, from the repo root:

```
python3 scripts/build_data.py && python3 scripts/build_html.py && node scripts/fit.js
```

Energy-Charts prices are provided for private and internal use. Check their licence terms before any commercial use.
