---
name: rice-fish-snail-flows
description: Analyze material, nutrient, and energy flow cycles in rice-fish and rice-snail systems, including boundary design, mass-balance checks, nutrient budgets, energy efficiency, uncertainty, and verified microeco integration. Use for agroecosystem flow studies and microbiome-linked projects; do not use it to turn correlation networks into causal material flows.
---

# Rice-fish and rice-snail material and energy flow analysis

Produce an auditable analysis from plot-level field records. The central rule is that every reported stock, flow, conversion factor, and statistical claim must trace to a measured record or a cited source. Read [analysis-output-contract.md](references/analysis-output-contract.md) before building a new project so input fields, figures, quality gates, and output filenames remain compatible.

## Intake and system definition

1. Inventory raw files before editing them. Record file name, hash, period, site, treatment, replicate, unit, and missingness. If raw project data are absent, say so explicitly; use official software examples only as software verification and label them as such.
2. Define one functional unit and boundary before calculation, normally `one hectare, one production season`. Distinguish plot boundary, field boundary, and supply-chain boundary. Do not mix them in one total.
3. Read [study-design-and-schemas.md](references/study-design-and-schemas.md) and map columns without silently guessing units. Never invent dates, treatments, sample sizes, conversion factors, or missing observations.
4. Treat internal recycling separately from boundary inputs. For example, fish excreta consumed by rice is an internal transfer and must not also count as an external nutrient input. Stock changes need measured initial and final values.
5. Never mix observed, literature-transcribed, and synthetic records. Literature rows retain DOI/table locators. Synthetic rows are allowed only on explicit request, use a separate `case_projects/synthetic_*` directory and generator script, and carry a warning in every manifest, figure, and conclusion.

## Calculations

1. Normalize to the functional unit only when `area_ha` or the recorded sampling area is known. Preserve original values and units in the analysis table.
2. For each substance and boundary, calculate `inputs`, `outputs`, `internal recycling`, `stock change`, and `residual = inputs - outputs - stock change` according to the explicit sign convention in the schema reference. Report the residual; do not force it to zero or plug an unmeasured loss.
3. Report nutrient indicators only with their formula and boundary: apparent nutrient recovery, nutrient surplus, product-removal share, and recycling share. Keep edible and non-edible outputs separate when the study question requires it.
4. For energy, list each carrier and conversion source. Keep direct on-farm energy inputs separate from indirect supply-chain inputs. Report gross output and denominator terms with EROI and net energy; EROI values from different boundaries are not directly comparable. Follow the definitions in [study-design-and-schemas.md](references/study-design-and-schemas.md).
5. Treat emergy as optional. Use it only when the local-renewable basis, unit emergy value, transformity, year, and source are documented. Do not substitute energy for emergy.
6. Quantify uncertainty from measurement error, literature parameters, and missingness. Label scenario values as scenarios.

## Statistics and evidence

1. Summarize by treatment and production season with `n`, mean, standard deviation, median, IQR, and range. Use plot or experimental unit as the independent unit; subsamples do not become extra replicates.
2. Select tests from the design: paired or blocked analysis for matched plots; Welch or permutation tests for two independent groups; Kruskal-Wallis only when its assumptions and question fit. With very small `n`, report effect sizes and intervals and call tests exploratory.
3. State how multiple outcomes were adjusted. A non-significant result is not evidence of no effect.
4. Use [evidence-rules.md](references/evidence-rules.md) before writing conclusions. Mechanistic explanations are hypotheses unless the design separates them. Correlation between microbial abundance and a nutrient flow does not prove that the microbe caused the flow.

## Literature-reported data

When project measurements are unavailable but the user asks to analyze values reported in papers, read [literature-data-extraction.md](references/literature-data-extraction.md). Transcribe only numbers printed in text, tables, or supplements; preserve DOI, table/page locator, unit, statistic, dispersion, `n`, aggregation level, and reported significance. Keep reported indicators and recomputed indicators in separate fields, flag arithmetic inconsistencies without correcting them silently, and never describe published means as raw project replicates.

## Microeco analysis

Use [microeco-official-apis.md](references/microeco-official-apis.md) only after reading the upstream tutorial or protocol version being used. The API below is verified against the pinned upstream documents listed there.

- Create or import a `microtable`, inspect sample and feature names, filter explicitly, and normalize only once for a stated purpose.
- Use `microtable$rarefy_samples()`, `cal_alphadiv()`, and `cal_betadiv()` for the basic diversity path; use `trans_alpha`, `trans_beta`, `trans_diff`, `trans_env`, and `trans_network` for their documented analyses.
- Use correlation-network outputs only as association structure. Never draw a network edge as a measured nitrogen, phosphorus, or energy transfer.
- Join microbial sample IDs to flow records through an explicit many-to-many audit table if one sample has multiple flow records. Otherwise aggregate flow records to the sample's experimental unit first.
- Cite the microeco package paper and the specific Nature Protocols workflow. Preserve package version and the exact script in outputs.

## Execution and handoff

Run `scripts/analyze_flows.R` after the input files pass the checks in [study-design-and-schemas.md](references/study-design-and-schemas.md). The script refuses absent files and never creates synthetic observations. Run `scripts/microeco_pipeline.R` only when abundance and metadata files exist.

Every analysis handoff must contain:

1. a data inventory and exclusions;
2. a boundary and conversion-factor table with sources;
3. machine-readable result tables and figures;
4. a report separating observed results, literature context, and hypotheses;
5. an execution log with command, software version, seed, timestamp, input hashes, and missing-data warnings.

Before handoff, apply every gate in [analysis-output-contract.md](references/analysis-output-contract.md): schema and unit checks, area normalization, conservation residual, experimental-unit validation, figure units and accessible encodings, and a claim-to-evidence audit.
