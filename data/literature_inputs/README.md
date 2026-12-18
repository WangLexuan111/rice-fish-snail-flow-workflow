# Literature-derived analysis inputs

This directory contains reported values transcribed from seven publications. It is an evidence dataset, not raw plot data from the current project.

- `literature_observations.csv`: 238 long-format rows with DOI, exact table/abstract locator, group, variable, statistic, value, unit, dispersion, `n` when reported, significance label, aggregation level, and quality flag.
- `literature_observations.json`: the same records for programmatic use.
- `variable_dictionary.csv`: domain/variable/unit index generated from the records.
- `source_evidence.json`: retrieval URLs and SHA-256 hashes for downloaded full texts and the abstract extraction.

## Extraction rules

1. Only numbers printed in article text, HTML tables, PDF tables, or supplementary tables were transcribed.
2. Values shown only in figures were not digitized or estimated.
3. Reported means, standard deviations, standard errors, letters, and significance statements were preserved separately.
4. No unit conversion was applied during transcription. Derived ratios are calculated only by `scripts/analyze_literature_inputs.R`, with the computation shown in its output.
5. Published values that appear internally inconsistent are retained verbatim and flagged; they were not corrected silently.
6. Species-level review summaries and survey summaries remain labeled by aggregation level and are not treated as primary replicates.

## Included studies

| Study | DOI | Extracted content |
|---|---|---|
| Rahman & Barmon 2012 | `10.1016/j.energy.2012.04.027` | Table 2 itemized energy inputs/outputs, `n=90`; Table 3 reported aggregate indicators |
| Liu et al. 2019 | `10.1080/21683565.2018.1510870` | Abstract energy input/output, reported ratio, and energy sustainability index for rice-turtle-fish and rice monoculture |
| Hu et al. 2016 | `10.1038/srep28728` | Reported fish yields, rice-yield thresholds, farm percentages, and Supplementary Table 2 refuge regressions |
| Wu et al. 2024 | `10.3390/agriculture14122133` | Tables 3-6: soil chemistry, microbial biomass, enzymes, and PLFA alpha diversity; mean ± SE, `n=3` |
| Zhou et al. 2022 | `10.7717/peerj.13042` | Abstract values for dominant phyla, selected genera, and reported non-significance |
| Fernandez-Zarate et al. 2025 | `10.1155/are/4029275` | Table 3 species-level compiled durations, weights, density, gain, and rice yield |
| Nakanishi et al. 2014 | `10.1093/mollus/eyu054` | Abstract mean, SD, range, and paddies inhabited for snail density |

## Known quality flags

- Rahman & Barmon Table 2 rice-enterprise inputs sum to 8,491.08 MJ ha-1, while Table 3 reports 9,301.55 MJ ha-1. The difference of 810.47 is retained.
- Rahman & Barmon reported output/input ratios do not equal the ratios recomputed from the same table's reported aggregates.
- Liu et al. reported output/input ratios also differ from the ratios recomputed from the abstract's inputs and outputs.
- Fernandez-Zarate Table 3 prints a `Pelteobagrus fulvidraco` density of 5,160,000 fish ha-1. It is retained, flagged, and excluded from exploratory correlations as an extreme-density sensitivity check.

These flags are analysis results, not transcription corrections.
