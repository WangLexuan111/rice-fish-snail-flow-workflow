#!/usr/bin/env Rscript

# Software verification using the official example dataset bundled with the
# CRAN package microeco. This is NOT the missing rice-fish/rice-snail project data.

required <- c("microeco", "jsonlite", "ggplot2", "igraph")
missing <- required[!vapply(required, requireNamespace, logical(1), quietly = TRUE)]
if (length(missing)) stop("Missing R packages: ", paste(missing, collapse = ", "))

root <- normalizePath(".", winslash = "/")
out_csv <- file.path(root, "outputs", "microeco-official")
out_site <- file.path(root, "docs", "data")
out_fig <- file.path(root, "docs", "figures")
dir.create(out_csv, recursive = TRUE, showWarnings = FALSE)
dir.create(out_site, recursive = TRUE, showWarnings = FALSE)
dir.create(out_fig, recursive = TRUE, showWarnings = FALSE)

suppressPackageStartupMessages(library(microeco))
data(dataset, package = "microeco")
set.seed(20261218)

# The shipped dataset already has exactly 1000 reads per sample. The tutorial
# runs the diversity classes directly on it; no extra rarefaction is required.
mt <- dataset$clone()
depth_samples_before <- nrow(mt$sample_table)
depth_samples_after <- nrow(mt$sample_table)
mt$cal_alphadiv(PD = FALSE)
mt$cal_betadiv(unifrac = FALSE)

ta <- trans_alpha$new(dataset = mt, group = "Group")
ta$cal_diff(method = "KW")

tb <- trans_beta$new(dataset = mt, group = "Group", measure = "bray")
tb$cal_ordination(method = "PCoA", ncomp = 3)
set.seed(20261218)
tb$cal_anosim()
scores <- tb$res_ordination$scores
scores$Sample <- rownames(scores)

# Official network pipeline, using the package example dataset as documented.
tn <- trans_network$new(
  dataset = dataset,
  cor_method = "pearson",
  filter_thres = 0.001
)
tn$cal_network(COR_p_thres = 0.05, COR_cut = 0.6)
tn$cal_module()
tn$cal_network_attr()
tn$get_node_table()
tn$get_edge_table()
nodes <- tn$res_node_table
edges <- tn$res_edge_table
attr_table <- data.frame(
  metric = rownames(tn$res_network_attr),
  value = as.numeric(tn$res_network_attr[[1]]),
  row.names = NULL
)

# Store a deterministic force-directed layout for the static web renderer.
set.seed(20261218)
layout <- igraph::layout_with_fr(tn$res_network)
coords <- data.frame(
  name = igraph::V(tn$res_network)$name,
  x = as.numeric(layout[, 1]),
  y = as.numeric(layout[, 2]),
  stringsAsFactors = FALSE
)
nodes_web <- merge(
  nodes[, c(
    "name", "degree", "betweenness_centrality", "closeness_centrality",
    "module", "taxa_roles", "Phylum", "Genus", "RelativeAbundance"
  )],
  coords,
  by = "name",
  all.x = TRUE,
  sort = FALSE
)
edges_web <- edges[, c("node1", "node2", "label", "weight")]

write.csv(ta$data_alpha, file.path(out_csv, "alpha_diversity.csv"), row.names = FALSE)
write.csv(ta$res_diff, file.path(out_csv, "alpha_kruskal.csv"), row.names = FALSE)
write.csv(scores, file.path(out_csv, "bray_pcoa_scores.csv"), row.names = FALSE)
write.csv(tb$res_anosim, file.path(out_csv, "bray_anosim.csv"), row.names = FALSE)
write.csv(nodes_web, file.path(out_csv, "network_nodes.csv"), row.names = FALSE)
write.csv(edges_web, file.path(out_csv, "network_edges.csv"), row.names = FALSE)
write.csv(attr_table, file.path(out_csv, "network_attributes.csv"), row.names = FALSE)

eig_raw <- tb$res_ordination$eig
positive <- eig_raw[eig_raw > 0]
eig <- data.frame(
  axis = paste0("PCo", seq_along(positive)),
  eigenvalue = positive,
  proportion = positive / sum(positive),
  cumulative = cumsum(positive / sum(positive)),
  row.names = NULL
)
write.csv(eig, file.path(out_csv, "bray_pcoa_eigenvalues.csv"), row.names = FALSE)

# Static figures for non-interactive readers.
alpha_shannon <- subset(ta$data_alpha, Measure == "Shannon")
p_alpha <- ggplot2::ggplot(
  alpha_shannon,
  ggplot2::aes(x = Group, y = Value, fill = Group)
) +
  ggplot2::geom_boxplot(width = 0.58, outlier.shape = NA, alpha = 0.35) +
  ggplot2::geom_jitter(width = 0.14, size = 1.8, alpha = 0.7) +
  ggplot2::labs(
    x = "Official example group",
    y = "Shannon index",
    title = "microeco official example: alpha diversity"
  ) +
  ggplot2::theme_minimal(base_size = 11) +
  ggplot2::theme(legend.position = "none", panel.grid.minor = ggplot2::element_blank())
ggplot2::ggsave(
  file.path(out_fig, "microeco_shannon.png"),
  p_alpha,
  width = 7,
  height = 4.5,
  dpi = 150
)

p_pcoa <- ggplot2::ggplot(
  scores,
  ggplot2::aes(x = PCo1, y = PCo2, colour = Group, shape = Group)
) +
  ggplot2::geom_point(size = 2.2, alpha = 0.75) +
  ggplot2::stat_ellipse(linewidth = 0.7, level = 0.68, show.legend = FALSE) +
  ggplot2::labs(
    x = sprintf("PCo1 (%.1f%%)", 100 * eig$proportion[1]),
    y = sprintf("PCo2 (%.1f%%)", 100 * eig$proportion[2]),
    title = "microeco official example: Bray-Curtis PCoA"
  ) +
  ggplot2::theme_minimal(base_size = 11) +
  ggplot2::theme(panel.grid.minor = ggplot2::element_blank())
ggplot2::ggsave(
  file.path(out_fig, "microeco_pcoa.png"),
  p_pcoa,
  width = 7,
  height = 5,
  dpi = 150
)

payload <- list(
  meta = list(
    title = "microeco official package example",
    warning = "Software verification only. These are not rice-fish or rice-snail project measurements.",
    package_version = as.character(utils::packageVersion("microeco")),
    generated_at_utc = format(Sys.time(), tz = "UTC", usetz = TRUE),
    seed = 20261218,
    official_data = "dataset shipped with R package microeco",
    library_size = 1000,
    normalization = "Official dataset already has 1000 reads per sample; no additional rarefaction applied.",
    samples_before = depth_samples_before,
    samples_after = depth_samples_after,
    features_input = nrow(dataset$otu_table),
    network_features_after_filter = ncol(tn$data_abund),
    groups = as.list(table(dataset$sample_table$Group)),
    methods = list(
      alpha = "microtable$cal_alphadiv(PD = FALSE); trans_alpha$cal_diff(method = 'KW') on the official dataset's equal-depth samples",
      beta = "Bray-Curtis; trans_beta$cal_ordination(method = 'PCoA', ncomp = 3)",
      network = "Pearson correlation, filter_thres = 0.001, p < 0.05, |r| >= 0.6, cluster_fast_greedy"
    ),
    source_commit = "microeco_tutorial 2df9bbccb70694230d83fbfbb9447a466beee13d",
    protocol_commit = "microeco_protocol_v1 a24f82eec6e4812fdfe86281f32da4b506621008"
  ),
  alpha = ta$data_alpha,
  alpha_test = ta$res_diff,
  pcoa = scores,
  beta_test = tb$res_anosim,
  eigenvalues = eig,
  alpha_figure = "figures/microeco_shannon.png",
  pcoa_figure = "figures/microeco_pcoa.png",
  network = list(
    attributes = attr_table,
    nodes = nodes_web,
    edges = edges_web
  )
)
jsonlite::write_json(
  payload,
  file.path(out_site, "microeco_official.json"),
  pretty = TRUE,
  auto_unbox = TRUE,
  digits = NA,
  na = "null"
)

cat("Official microeco example exported.\n")
cat("Samples:", depth_samples_after, "Features:", nrow(dataset$otu_table), "\n")
cat("Network nodes:", nrow(nodes_web), "Edges:", nrow(edges_web), "\n")
