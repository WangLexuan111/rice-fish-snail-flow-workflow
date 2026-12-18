# Literature-reported data extraction

Use this mode for evidence synthesis when raw observations are absent but published summary values are available.

## Minimum record

Store one row per reported statistic:

- study ID, DOI, study label, country, system type;
- exact source locator such as `Table 2`, `Supplementary Table 1`, `Abstract`, or PDF page;
- group/treatment and enterprise/compartment;
- domain, variable, item, statistic (`mean`, `SD`, `SE`, `min`, `max`, `threshold`, `reported_ratio`, etc.);
- value and unit exactly as reported;
- dispersion type/value and `n` only when the paper reports them;
- reported significance/letter group;
- aggregation level (`plot_mean_n3`, `survey_mean_n90`, `species_literature_summary`, `reported_system_summary`);
- quality flag and note.

Do not infer an unreported `n`, error, unit, group membership, or significance. Do not digitize points from a figure unless the study explicitly provides the underlying values or the user approves an image-digitization protocol with uncertainty.

## Audit reported calculations

Recompute totals and ratios only from values reported in the same table or clearly linked table. Keep both:

- `reported_value`;
- `recomputed_value`;
- difference;
- whether the gap is compatible with displayed rounding.

An arithmetic mismatch can reflect an omitted category, definition change, transcription/OCR issue, or typesetting error. Report it as an audit finding; do not choose a “correct” version without the authors' data.

## Aggregate-only analyses

Mean differences and percent changes are legitimate summary calculations. Deriving Hedges' g from mean, SE, and `n` is approximate and must be labeled; rounded SEs and `n=3` make uncertainty unstable. Descriptive cross-study correlations over a handful of species or sites are exploratory. Analyze sensitivity to extreme printed values and retain the original row in the dataset.

## Evidence wording

Use “reported”, “recomputed from the published table”, or “associated in this study”. Do not write “measured in our project”, “causes”, “proves”, or “closed balance” unless the corresponding raw design, compartments, losses, and stock changes exist.
