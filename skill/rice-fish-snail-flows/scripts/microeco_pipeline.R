#!/usr/bin/env Rscript

# Verified microeco preprocessing/diversity pipeline.
# Official API basis: microeco_tutorial commit 2df9bbc and microeco_protocol_v1
# commit a24f82e. No synthetic abundance table is generated.

args <- commandArgs(trailingOnly = TRUE)
get_arg <- function(flag, default = NULL) {
  hit <- which(args == flag)
  if (length(hit) == 0) return(default)
  if (length(hit) != 1 || hit == length(args)) stop("Invalid argument: ", flag)
  args[[hit + 1]]
}

otu_path <- get_arg("--otu", "data/raw/otu_table.csv")
sample_path <- get_arg("--sample", "data/raw/sample_table.csv")
tax_path <- get_arg("--tax", "data/raw/taxonomy_table.csv")
out_dir <- get_arg("--out", "outputs/microeco-analysis")
group_col <- get_arg("--group", "Group")
depth_text <- get_arg("--depth", NULL)
run_network <- "--network" %in% args

for (path in c(otu_path, sample_path, tax_path)) {
  if (!file.exists(path)) stop("Required input is absent: ", path, ". No results were generated.")
}
if (is.null(depth_text) || !grepl("^[0-9]+$", depth_text)) {
  stop("Provide --depth with a justified positive integer rarefaction depth.")
}
depth <- as.integer(depth_text)
if (is.na(depth) || depth <= 0) stop("--depth must be a positive integer")

if (!requireNamespace("microeco", quietly = TRUE)) stop("Install microeco before running.")
if (!requireNamespace("jsonlite", quietly = TRUE)) stop("Install jsonlite before running.")
dir.create(out_dir, recursive = TRUE, showWarnings = FALSE)

otu <- read.csv(otu_path, row.names = 1, check.names = FALSE)
sample_info <- read.csv(sample_path, row.names = 1, check.names = FALSE)
taxonomy <- read.csv(tax_path, row.names = 1, check.names = FALSE)

if (!setequal(colnames(otu), rownames(sample_info))) {
  stop("Abundance column names and sample metadata row names must match exactly.")
}
if (!setequal(rownames(otu), rownames(taxonomy))) {
  stop("Abundance row names and taxonomy row names must match exactly.")
}
if (!group_col %in% colnames(sample_info)) stop("Group column not found: ", group_col)

set.seed(20261218)
mt <- microeco::microtable$new(
  sample_table = sample_info,
  otu_table = otu,
  tax_table = taxonomy
)
mt$tidy_dataset()
mt_norm <- mt$clone()
mt_norm$rarefy_samples(sample.size = depth)
mt_norm$cal_alphadiv(PD = FALSE)
mt_norm$cal_betadiv(unifrac = FALSE)

ta <- microeco::trans_alpha$new(dataset = mt_norm, group = group_col)
ta$cal_diff(method = "KW")
write.csv(ta$data_alpha, file.path(out_dir, "alpha_diversity.csv"), row.names = FALSE)
write.csv(ta$res_diff, file.path(out_dir, "alpha_kruskal.csv"), row.names = FALSE)

tb <- microeco::trans_beta$new(dataset = mt_norm, group = group_col, measure = "bray")
tb$cal_ordination(method = "PCoA", ncomp = 3)
write.csv(tb$res_ordination$scores, file.path(out_dir, "bray_pcoa_scores.csv"), row.names = TRUE)
jsonlite::write_json(
  list(eigenvalues = tb$res_ordination$eig, ncomp = tb$res_ordination$ncomp),
  file.path(out_dir, "bray_pcoa_eigenvalues.json"),
  pretty = TRUE
)

network_summary <- NULL
if (run_network) {
  tn <- microeco::trans_network$new(
    dataset = mt_norm,
    cor_method = "pearson",
    filter_thres = 0.001
  )
  tn$cal_network(COR_p_thres = 0.05, COR_cut = 0.6)
  tn$cal_module()
  tn$cal_network_attr()
  tn$get_node_table()
  tn$get_edge_table()
  write.csv(tn$res_node_table, file.path(out_dir, "network_nodes.csv"), row.names = FALSE)
  write.csv(tn$res_edge_table, file.path(out_dir, "network_edges.csv"), row.names = FALSE)
  write.csv(as.data.frame(as.list(tn$res_network_attr)), file.path(out_dir, "network_attributes.csv"), row.names = FALSE)
  network_summary <- as.list(tn$res_network_attr)
}

manifest <- list(
  generated_at_utc = format(Sys.time(), tz = "UTC", usetz = TRUE),
  microeco_version = as.character(utils::packageVersion("microeco")),
  r_version = R.version.string,
  seed = 20261218,
  rarefaction_depth = depth,
  group_column = group_col,
  inputs = list(
    otu = list(path = otu_path, md5 = unname(tools::md5sum(otu_path))),
    sample = list(path = sample_path, md5 = unname(tools::md5sum(sample_path))),
    taxonomy = list(path = tax_path, md5 = unname(tools::md5sum(tax_path)))
  ),
  samples_before = nrow(sample_info),
  samples_after_rarefaction = nrow(mt_norm$sample_table),
  network = network_summary
)
jsonlite::write_json(manifest, file.path(out_dir, "microeco_manifest.json"), pretty = TRUE, auto_unbox = TRUE)
cat("microeco pipeline complete:", normalizePath(out_dir), "\n")
