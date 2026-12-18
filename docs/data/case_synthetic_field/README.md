# Synthetic field demonstration

**WARNING: every value in this directory is synthetic software-demonstration data. This is not a field experiment and must not be cited as empirical evidence.**

The generated design contains rice-fish and rice-snail modes with three 0.1-ha virtual plots each. It includes N and P inputs, products, measured-loss placeholders, stock changes, internal recycling, and major direct/indirect energy inputs and outputs.

Run:

```powershell
node scripts/generate_synthetic_field.mjs
Rscript skills/rice-fish-snail-flows/scripts/analyze_flows.R `
  --flows data/case_projects/synthetic_field/flow_records.csv `
  --energy data/case_projects/synthetic_field/energy_records.csv `
  --out outputs/synthetic-field-case
node scripts/summarize_synthetic_case.mjs
```

Generated files are reproducible from the script. Any treatment difference is a property of the generator, not an observed agronomic effect.
