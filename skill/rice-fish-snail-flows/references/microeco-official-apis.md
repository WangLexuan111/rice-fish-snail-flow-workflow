# Verified microeco entry points

The following syntax is taken from official `ChiLiubio` repositories, not inferred from function names.

## Pinned upstream sources

- Tutorial: <https://github.com/ChiLiubio/microeco_tutorial>, commit `2df9bbccb70694230d83fbfbb9447a466beee13d`.
- Systematic protocol: <https://github.com/ChiLiubio/microeco_protocol_v1>, commit `a24f82eec6e4812fdfe86281f32da4b506621008`.
- Package source: <https://github.com/ChiLiubio/microeco>, commit `cc489905c9092eba2b4821bd705eafe52fdec80f`.
- Network comparison package: <https://github.com/ChiLiubio/meconetcomp>, commit `be63557`.
- Online tutorial: <https://chiliubio.github.io/microeco_tutorial/>.
- Nature Protocols paper: <https://doi.org/10.1038/s41596-025-01239-4>.

Read the upstream tutorial for the installed version before adapting parameters. The package tutorial is written for microeco v2.4.0 and is compatible with the pinned current v2.5.x source; the Nature Protocols command-line protocol states R >= 4.4.0 and microeco >= 2.4.0.

## Object construction and preprocessing

```r
library(microeco)

# Paths are illustrative inputs from the user's project.
otu <- read.csv("otu_table.csv", row.names = 1, check.names = FALSE)
sample_info <- read.csv("sample_table.csv", row.names = 1, check.names = FALSE)
taxonomy <- read.csv("taxonomy_table.csv", row.names = 1, check.names = FALSE)

mt <- microtable$new(
  sample_table = sample_info,
  otu_table = otu,
  tax_table = taxonomy
)
mt$tidy_dataset()
```

The feature table is feature-by-sample with features in row names. Sample metadata row names must match abundance column names. Use `file2meco` when the data come from a supported upstream platform; do not reshape a platform output by guesswork.

Official examples use `filter_taxa()`, `rarefy_samples()`, `cal_abund()`, `cal_alphadiv()`, and `cal_betadiv()`. Rarefaction depth is a study decision: do not copy the tutorial's 10,000-read value unless the sequencing depth supports it. Record the normalization method and seed.

## Diversity and differential analysis

```r
mt_norm <- mt$clone()
mt_norm$rarefy_samples(sample.size = USER_DEFINED_DEPTH)
mt_norm$cal_alphadiv(PD = FALSE)
mt_norm$cal_betadiv(unifrac = FALSE)

ta <- trans_alpha$new(dataset = mt_norm, group = "Group")
ta$cal_diff(method = "KW")

tb <- trans_beta$new(dataset = mt_norm, group = "Group", measure = "bray")
tb$cal_ordination(method = "PCoA", ncomp = 3)
tb$plot_ordination(plot_color = "Group")
```

`USER_DEFINED_DEPTH` is a placeholder that must be replaced by a justified integer; it is not valid R syntax. `trans_alpha$cal_diff()` supports documented methods including `KW`, `KW_dunn`, `wilcox`, `anova`, and others in the upstream class documentation. With very few plots, treat a test as exploratory and report the exact group sizes.

## Differential abundance and environmental associations

```r
td <- trans_diff$new(
  dataset = mt,
  method = "wilcox",
  group = "Group",
  taxa_level = "Genus",
  filter_thres = 0.001
)

tn$cal_eigen()
te <- trans_env$new(dataset = mt, add_data = env_data)
te$cal_cor(add_abund_table = tn$res_eigen)
te$plot_cor()
```

The environmental association above follows the tutorial's module-eigengene example and requires a preceding network object `tn` plus `cal_eigen()`. Environmental associations need adjustment for confounding and multiple testing; the tutorial method is not a causal design.

## Co-occurrence network

For correlation-based networks, the official pipeline supplies these verified calls:

```r
tn <- trans_network$new(
  dataset = dataset,
  cor_method = "pearson",
  filter_thres = 0.001
)
tn$cal_network(COR_p_thres = 0.05, COR_cut = 0.6)
tn$cal_module()
tn$cal_network_attr()
tn$get_node_table()
node_table <- tn$res_node_table
tn$get_edge_table()
edge_table <- tn$res_edge_table
tn$plot_network()
```

The tutorial explicitly warns that its Pearson example does not mean the approach is recommended in every case. Select correlation or graphical-model methods from sample-size, compositionality, sparsity, and hypothesis considerations. Correlation edges are not material or energy flows. Do not compare networks built with different filtering, normalization, thresholds, or sample sets without documenting those choices.
