# Study design and data schemas

## Minimum design record

Record the site, coordinates if shareable, climate or season, rice cultivar, aquatic species and species-level identity, stocking density, plot size, water regime, fertilizer and feed inputs, sampling dates, experimental unit, number of true replicates, and treatment allocation. For rice-snail work, distinguish cultured edible snails (for example `Cipangopaludina chinensis`) from invasive apple snails (`Pomacea canaliculata`).

Use one experimental unit per independently treated plot. Repeated soil/water subsamples are repeated measures, not new blocks. If destructive sampling occurs, record the remaining sample size at each date.

## `flow_records.csv`

Required fields:

| Field | Meaning |
|---|---|
| `record_id` | Unique, stable row identifier |
| `mode`, `site`, `plot_id`, `season`, `period_start`, `period_end` | Design keys |
| `boundary` | Named system boundary; do not mix boundaries in one balance |
| `compartment` | Soil, water, rice, fish/snail, sediment, atmosphere, or outside system |
| `direction` | `input`, `output`, `internal`, or `stock_change` |
| `substance` | N, P, K, dry matter, carbon, etc. |
| `value` | Non-negative measured amount; stock change may be signed |
| `unit` | Original unit such as kg, g, or kg N |
| `area_ha` | Measured plot or sampled area used for normalization |
| `method`, `source_ref` | Measurement or traceable coefficient source |
| `uncertainty_sd`, `uncertainty_type` | Standard deviation and its meaning |
| `is_internal`, `recycled` | Explicit recycling flags |

Blank rows in the repository template are schema fields, not observations.

For a substance balance, orient boundary-crossing flows so that inputs and outputs are non-negative and stock change is final minus initial stock:

`residual = inputs - outputs - stock_change`

If a measured terminal loss is stored as an output, it is included in `outputs`. If it is unmeasured, it belongs in `residual`, which must be reported as an unclosed balance rather than labeled as a known loss. Internal flows are checked separately and never added to both external inputs and external outputs.

Useful indicators, with the same boundary and season:

- `nutrient_surplus = inputs - product_outputs - byproduct_outputs`
- `product_recovery = product_nutrients_in_harvest / inputs`
- `total_recovery_ratio = measured_outputs / inputs`
- `recycling_share = internal_recycled_flow / (inputs + internal_recycled_flow)` only when the denominator is explicitly defined.

Do not interpret surplus as a unique environmental loss: it combines stock change, gaseous loss, runoff, leaching, and measurement residual unless those components are measured separately.

## `energy_records.csv`

Record `stage`, `item`, `energy_carrier`, `direction`, `energy_MJ`, `area_ha`, `lower_heating_value_or_factor`, `factor_source`, `boundary`, and uncertainty fields. Energy can be in inputs, useful outputs, byproduct outputs, and measured losses.

Keep at least these boundary variants separate:

- `EROI_direct = gross useful output energy / direct on-farm energy inputs`
- `EROI_direct_indirect = gross useful output energy / (direct + supply-chain indirect inputs)`
- `net_energy = gross useful output energy - denominator energy`

State whether labor, irrigation infrastructure, machinery manufacture, feed production, and embedded fertilizer energy are included. Do not call an edible product's gross combustion energy “metabolizable energy” unless a digestibility source supports that conversion. Never mix gross energy, digestible energy, and protein-adjusted energy.

## Energy-to-material linkage

If energy is derived from material mass, keep the original mass, moisture basis, dry-matter fraction, energy density, and source in separate columns. Apply conversion only after validation. For gas emissions, retain the gas species and convert to the chosen element mass basis transparently.

## Optional emergy

An emergy table requires activity data, unit, unit emergy value (seu/J or sej/unit), transformity, renewable/local basis, reference year, calculation method, and source DOI or manual page. EmJ and sej are separate reporting units. Without these fields, output no emergy total.
