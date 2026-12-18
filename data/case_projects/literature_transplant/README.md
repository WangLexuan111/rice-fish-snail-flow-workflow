# Literature-transplant executable case

This is a workflow test case assembled from reported literature values. It is not raw data from the user's field experiment.

- `flow_records.csv`: one TR-treatment nitrogen input derived from Wu et al. (2024), 20 kg compound fertilizer per 0.02-ha plot × 15% N = 3 kg N plot-1 (150 kg N ha-1). Product outputs, losses and stock change are not reported in a form that permits closure.
- `energy_records.csv`: 28 gher input/output category means from Rahman & Barmon (2012), Table 2, `n=90` farms. No numeric conversion; `area_ha=1` preserves the published MJ ha-1 basis.
- `case_manifest.json`: source, aggregation and conversion record.

Run:

```powershell
Rscript skills/rice-fish-snail-flows/scripts/analyze_flows.R `
  --flows data/case_projects/literature_transplant/flow_records.csv `
  --energy data/case_projects/literature_transplant/energy_records.csv `
  --out outputs/literature-transplant-case
```

The material result must be interpreted as an unclosed partial balance. The energy result is a published-mean arithmetic reconstruction, not uncertainty propagation from raw farm records.
