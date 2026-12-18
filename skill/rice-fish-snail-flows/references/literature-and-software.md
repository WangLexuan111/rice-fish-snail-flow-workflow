# Literature and software map

The project repository stores live metadata for the selected literature in `data/literature.json` and `data/literature.csv`. The following list explains why each family is useful.

## Field-system evidence

- **Rice-fish mechanisms and productivity**: Xie et al. 2011 (PNAS, <https://doi.org/10.1073/pnas.1111043108>), Hu et al. 2013 (Agriculture, Ecosystems & Environment, <https://doi.org/10.1016/j.agee.2013.05.023>), and the 2016 Scientific Reports yield study (<https://doi.org/10.1038/srep28728>). Use these to formulate productivity, nutrient-loss, and biological-control hypotheses.
- **Nitrogen and phosphorus cycling**: the Bangladesh nitrogen study (<https://doi.org/10.1007/s10705-007-9106-6>), the southern-China nitrogen-loss comparison (<https://doi.org/10.1007/s11104-008-9597-1>), and the two 2024 phosphorus–microbiome papers (<https://doi.org/10.1016/j.scitotenv.2024.171642> and <https://doi.org/10.1016/j.pedsph.2024.06.002>). Use them to choose compartments and mechanisms, not to substitute literature values for missing project measurements.
- **Gaseous loss**: the rainfed rice-fish CH4/N2O studies (<https://doi.org/10.1016/j.agee.2008.09.003>, <https://doi.org/10.1016/j.agee.2013.05.015>) show why gaseous outputs should be measured or left in a reported residual.
- **Energy analogues**: the rice–turtle–fish energy assessment (<https://doi.org/10.1080/21683565.2018.1510870>) and the Bangladesh gher energy productivity study (<https://doi.org/10.1016/j.energy.2012.04.027>) are close system analogues. Their system boundaries and energy-quality choices must not be transferred automatically.
- **Rice-snail evidence**: studies include snail abundance and rice performance (<https://doi.org/10.1093/mollus/eyu054>, <https://doi.org/10.1007/s13355-017-0539-3>), gut microbiota in a rice-snail system (<https://doi.org/10.7717/peerj.13042>), the rice-snail-crayfish soil microbiome study (<https://doi.org/10.3390/agriculture14122133>), and the 2026 Bellamya–Pomacea microbiome study (<https://doi.org/10.3389/fmicb.2026.1744121>). The 1994 Pomacea paper (<https://doi.org/10.1080/09670879409371882>) is a risk-boundary source because Pomacea is an important invasive rice pest. Species identity is therefore mandatory.

## Flow-analysis and efficiency methods

- Brunner and Rechberger, *Practical Handbook of Material Flow Analysis* (<https://doi.org/10.1201/9780203507209>): system definition, stocks, flows, mass balance, diagrams, and uncertainty.
- Oenema et al. 2003, nutrient budgets (<https://doi.org/10.1016/s1161-0301(03)00067-4>): boundary choices and uncertainty for farm nutrient budgets.
- Murphy et al. 2011, preliminary EROI protocol (<https://doi.org/10.3390/su3101888>): denominator and system-boundary decisions.
- Ulgiati and Brown 1998 (<https://doi.org/10.1016/s0304-3800(98)00016-7>), Brown and Ulgiati 2004 (<https://doi.org/10.1016/j.ecolmodel.2004.03.002>), and Brown et al. 2016 (<https://doi.org/10.1016/j.ecolmodel.2016.03.010>): emergy concepts and the need to version unit emergy values.
- ISO 14040:2006 (<https://www.iso.org/standard/37456.html>) and ISO 14044:2006 (<https://www.iso.org/standard/38498.html>): LCA principles, requirements, and guidelines. These are standards, not a substitute for documenting the actual LCI database and method version.
- Nature Protocols 2025 systematic LCA protocol (<https://doi.org/10.1038/s41596-025-01206-z>) and ReCiPe protocol (<https://doi.org/10.1038/s41596-025-01207-y>): up-to-date executable methodological references.
- PRISMA 2020 (<https://doi.org/10.1136/bmj.n71>, <https://prisma-statement.org/>): transparent search and reporting; the present targeted search is not a full systematic review.

## Microbiome workflow

- microeco tutorial: <https://chiliubio.github.io/microeco_tutorial/>
- Nature Protocols workflow and code: <https://github.com/ChiLiubio/microeco_protocol_v1> and <https://doi.org/10.1038/s41596-025-01239-4>
- microeco source: <https://github.com/ChiLiubio/microeco>
- `file2meco` import helpers: <https://github.com/ChiLiubio/file2meco>
- `meconetcomp` network comparison: <https://github.com/ChiLiubio/meconetcomp>
- MecoToolkit desktop interface: <https://github.com/ChiLiubio/MecoToolkit>

## Mainstream calculation and software documentation

- **openLCA**: GreenDelta's openLCA 2 manual, <https://greendelta.github.io/openLCA2-manual/>. Use for process-based LCA, databases, flows, and LCIA; record database and method versions.
- **Brightway**: <https://docs.brightway.dev/>. Use for scripted, reproducible LCA and uncertainty.
- **Activity Browser**: <https://lca-activitybrowser.github.io/activity-browser/>. User interface and Graph Explorer for Brightway projects.
- **STAN**: <https://www.stan2web.net/>. Dynamic material flow analysis and uncertainty; keep the installed software version and model export.
- **Gephi**: <https://gephi.org/users/>. Visualize microeco-exported association networks; a GEXF figure is not evidence of causal transfer.
- **vegan**: <https://cran.r-project.org/package=vegan>. Ecological ordination and diversity methods underlying several microeco analyses.
- **igraph**: <https://r.igraph.org/>. Network construction and graph metrics.

Commercial LCA packages exist, but no public full manual was used as a methodological authority here. If a project uses one, export the database, impact method, normalization, allocation, and geographic/system boundary metadata with the results.
