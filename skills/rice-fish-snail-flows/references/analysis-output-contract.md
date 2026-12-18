# Analysis and output contract

## Task objective

Quantify material/nutrient balances and energy-flow performance for rice-fish or rice-snail systems, connect microbiome analysis only when matching sample identifiers exist, quantify uncertainty, visualize results with research-readable plots, and separate observations from literature context and synthetic demonstrations.

## Input contract

Use the repository templates under `data/templates/`.

### `flow_records.csv`

Required fields are `record_id, mode, site, plot_id, season, period_start, period_end, boundary, compartment, direction, substance, value, unit, area_ha, method, source_ref, uncertainty_sd, uncertainty_type, is_internal, recycled`.

Gate:

- `record_id` is unique;
- direction is `input`, `output`, `internal`, or signed `stock_change`;
- all boundary-crossing values are finite and non-negative;
- `area_ha` is positive;
- units are explicit and not silently converted;
- internal recycling is not also inserted as a boundary input/output.

### `energy_records.csv`

Required fields are `record_id, mode, site, plot_id, season, period_start, period_end, boundary, stage, item, energy_carrier, direction, use_class, energy_MJ, area_ha, factor_source, uncertainty_sd, uncertainty_type, is_internal, notes`.

Gate: direction is `input`, `output`, `internal`, or `loss`; energy is finite and non-negative; each conversion has a source; direct/indirect inputs and edible/byproduct outputs remain distinguishable.

### Microbial tables

`otu_table.csv`, `sample_table.csv`, and `taxonomy_table.csv` must have identical feature/sample identifiers. Record filter thresholds, normalization, rarefaction depth/seed, group column, package version, and optional network parameters.

## Processing and analysis steps

1. Inventory files, hashes, row counts, missingness, design unit and exclusions.
2. Validate schema, units, area, identifiers and sign conventions. Stop on invalid observations rather than imputing the missing scientific fact.
3. Normalize plot amounts to the stated functional unit and retain reported units/values.
4. Aggregate by independent plot, substance and boundary. Compute inputs, outputs, stock change, internal recycling, residual and recovery ratio. Keep residual unforced.
5. Aggregate energy inputs/outputs by plot and boundary. Compute net energy and gross EROI. Repeat for declared boundary variants such as edible-only output or direct-only input.
6. Summarize `n`, mean, SD, median, quartiles and range. Compare modes with a design-appropriate method. Flag small `n` and multiple outcomes.
7. Optional microeco: run the pinned official workflow described in `microeco-official-apis.md`.
8. Write report conclusions only at their supported claim level.

## Figure contract

- Material balance: horizontal bars or dot-and-interval displays of input, output, stock change and residual with a zero reference and explicit `kg N ha^-1` / `kg P ha^-1` units.
- Composition: stacked bars within one input or output total; do not plot input and output totals on a dual y-axis.
- Energy: separate facets/panels for input, output, net energy and EROI. Label gross versus edible-only output. Do not imply that MJ of different quality is naturally equivalent without the stated accounting convention.
- Treatments: show individual plots when `n <= 10`, plus mean and uncertainty. Include observed `n` in caption or panel label.
- Literature audit: plot reported and recomputed values side by side, show discrepancies, and never hide flagged arithmetic inconsistencies.
- Microbiome: ordination/abundance with group labels; network edges explicitly named statistical associations. A network is not a Sankey or material-flow diagram.
- Use direct labels/legends, color plus shape/text, theme-aware contrast, keyboard-readable controls on web charts and a non-JavaScript text/table alternative.

## Quality gates

Every deliverable must pass these before release:

- raw and normalized values coexist; transformation changes no undocumented number;
- all outputs carry substance, unit, boundary, season and aggregation level;
- internal transfers do not inflate inputs/outputs;
- balance residual and EROI can be recomputed from published result rows;
- `n` equals independent experimental units, not subsamples;
- missingness and excluded files are explicit;
- small-sample tests are labelled exploratory; non-significance is not “no effect”;
- literature and synthetic records are visibly distinguishable from observed project records;
- every numeric conclusion maps to a table, figure, model or source locator;
- commands, package versions, seed, timestamp and input hashes are recorded;
- online figures load from the deployed URL and interactions work without console errors.

## Output contract

### Material and energy project

`scripts/analyze_flows.R` writes:

- `flow_records_normalized.csv`, `energy_records_normalized.csv`;
- `material_balances.csv` and `material_balance_summary.csv`;
- `mode_comparisons_exploratory.csv` when two modes are comparable;
- `energy_eroi.csv` and `energy_eroi_summary.csv`;
- `analysis_manifest.json` with software version, input MD5 and warnings.

### Microeco project

`scripts/microeco_pipeline.R` writes normalized alpha data, alpha test, ordination scores/eigenvalues, optional node/edge/attribute tables, and `microeco_manifest.json`.

### Final handoff

1. machine-readable inputs and outputs;
2. reproducible plotting/summary code;
3. report with separate observed results, literature context, limitations and hypotheses;
4. run log with successes and refused runs;
5. deployed webpage with datasets, figures, methods and conclusions linked to their source tables.
