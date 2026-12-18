#!/usr/bin/env Rscript

# Re-analysis of values transcribed from published tables and abstracts.
# Input rows are reported summaries, not reconstructed raw plot observations.

args <- commandArgs(trailingOnly = TRUE)
get_arg <- function(flag, default) {
  hit <- which(args == flag)
  if (!length(hit)) return(default)
  if (length(hit) != 1 || hit == length(args)) stop("Invalid argument: ", flag)
  args[[hit + 1]]
}

input_path <- get_arg("--input", "data/literature_inputs/literature_observations.csv")
out_dir <- get_arg("--out", "outputs/literature-analysis")
site_json <- get_arg("--site-json", "docs/data/literature_analysis.json")
dir.create(out_dir, recursive = TRUE, showWarnings = FALSE)
dir.create(dirname(site_json), recursive = TRUE, showWarnings = FALSE)

if (!file.exists(input_path)) stop("Literature input file is absent: ", input_path)
if (!requireNamespace("jsonlite", quietly = TRUE)) stop("Install jsonlite to write site data.")

dat <- read.csv(input_path, check.names = FALSE, stringsAsFactors = FALSE)
dat$value <- suppressWarnings(as.numeric(dat$value))
dat$n <- suppressWarnings(as.numeric(dat$n))
dat$dispersion_value <- suppressWarnings(as.numeric(dat$dispersion_value))
if (any(!is.finite(dat$value))) stop("Non-finite literature input values found.")

num <- function(x) ifelse(is.na(x), NA_real_, as.numeric(x))
subset_domain <- function(domain) dat[dat$domain == domain, , drop = FALSE]

write_output <- function(object, name) {
  write.csv(object, file.path(out_dir, name), row.names = FALSE)
}

# -----------------------------------------------------------------------------
# 1. Gher energy data: recompute from Table 2 and compare with Table 3.
# -----------------------------------------------------------------------------
energy <- subset_domain("energy_flow")
gher <- energy[energy$study_id == "rahman2012_gher", , drop = FALSE]

calc_enterprise <- function(label, enterprises) {
  x <- gher[gher$enterprise %in% enterprises, , drop = FALSE]
  total <- function(variable) sum(x$value[x$variable == variable])
  input <- total("energy_input")
  output <- total("energy_output")
  data.frame(
    entity = label,
    recomputed_input_MJ_ha = input,
    recomputed_output_MJ_ha = output,
    recomputed_eroi = if (input > 0) output / input else NA_real_,
    recomputed_net_MJ_ha = output - input,
    stringsAsFactors = FALSE
  )
}
gher_recomputed <- rbind(
  calc_enterprise("prawn_fish", "prawn_fish"),
  calc_enterprise("rice", "rice"),
  calc_enterprise("gher_whole", c("prawn_fish", "rice"))
)

reported <- subset_domain("reported_energy_indicator")
reported_metric <- function(entity, variable) {
  value <- reported$value[reported$study_id == "rahman2012_gher" &
    reported$enterprise == entity & reported$variable == variable]
  if (length(value) == 1) value else NA_real_
}
gher_audit <- gher_recomputed
gher_audit$reported_input_MJ_ha <- vapply(
  gher_audit$entity,
  function(x) reported_metric(x, "energy_input_total_reported"),
  numeric(1)
)
gher_audit$reported_output_MJ_ha <- vapply(
  gher_audit$entity,
  function(x) reported_metric(x, "energy_output_total_reported"),
  numeric(1)
)
gher_audit$reported_eroi <- vapply(
  gher_audit$entity,
  function(x) reported_metric(x, "energy_use_efficiency_reported"),
  numeric(1)
)
gher_audit$reported_net_MJ_ha <- vapply(
  gher_audit$entity,
  function(x) reported_metric(x, "net_energy_reported"),
  numeric(1)
)
gher_audit$input_gap_reported_minus_recomputed <- gher_audit$reported_input_MJ_ha - gher_audit$recomputed_input_MJ_ha
gher_audit$eroi_gap_reported_minus_recomputed <- gher_audit$reported_eroi - gher_audit$recomputed_eroi
gher_audit$reported_output_over_reported_input <- gher_audit$reported_output_MJ_ha / gher_audit$reported_input_MJ_ha
gher_audit$reported_ratio_rounding_consistent <- abs(
  gher_audit$reported_eroi - gher_audit$reported_output_over_reported_input
) <= 0.005
write_output(gher_audit, "gher_energy_audit.csv")

gher_composition <- do.call(rbind, lapply(split(gher, list(gher$enterprise, gher$variable), drop = TRUE), function(x) {
  total <- sum(x$value)
  data.frame(
    enterprise = x$enterprise[[1]],
    flow = x$variable[[1]],
    item = x$item,
    value_MJ_ha = x$value,
    share_percent = if (total > 0) 100 * x$value / total else NA_real_,
    stringsAsFactors = FALSE
  )
}))
gher_composition <- gher_composition[order(
  gher_composition$enterprise, gher_composition$flow, -gher_composition$share_percent
), ]
write_output(gher_composition, "gher_energy_composition.csv")

# Two-study energy summary.
rtf <- energy[energy$study_id == "liu2019_rtf", , drop = FALSE]
rtf_audit <- do.call(rbind, lapply(split(rtf, rtf$comparison_group), function(x) {
  input <- x$value[x$variable == "energy_input"]
  output <- x$value[x$variable == "energy_output"]
  reported_ratio <- x$value[x$variable == "output_input_ratio_reported"]
  data.frame(
    system = x$comparison_group[[1]],
    input_MJ_ha = input,
    output_MJ_ha = output,
    reported_ratio = reported_ratio,
    recomputed_ratio = output / input,
    ratio_gap_reported_minus_recomputed = reported_ratio - output / input,
    reported_ratio_rounding_consistent = abs(reported_ratio - output / input) <= 0.005,
    stringsAsFactors = FALSE
  )
}))
write_output(rtf_audit, "rtf_energy_audit.csv")

energy_resource_summary <- rbind(
  data.frame(
    study_id = "rahman2012_gher",
    system = gher_audit$entity,
    input_MJ_ha = gher_audit$recomputed_input_MJ_ha,
    output_MJ_ha = gher_audit$recomputed_output_MJ_ha,
    eroi_output_over_input = gher_audit$recomputed_eroi,
    net_MJ_ha = gher_audit$recomputed_net_MJ_ha,
    basis = "Recomputed from Table 2 itemized means",
    stringsAsFactors = FALSE
  ),
  do.call(rbind, lapply(split(rtf, rtf$comparison_group), function(x) {
    input <- x$value[x$variable == "energy_input"]
    output <- x$value[x$variable == "energy_output"]
    data.frame(
      study_id = "liu2019_rtf",
      system = x$comparison_group[[1]],
      input_MJ_ha = input,
      output_MJ_ha = output,
      eroi_output_over_input = output / input,
      net_MJ_ha = output - input,
      basis = "Recomputed from numbers reported in abstract",
      stringsAsFactors = FALSE
    )
  }))
)
write_output(energy_resource_summary, "energy_resource_summary.csv")

# -----------------------------------------------------------------------------
# 2. Hu et al. threshold and rice-yield risk synthesis.
# -----------------------------------------------------------------------------
hu <- subset_domain("production_and_management")
hu_groups <- c("rice-carp", "rice-crab", "rice-crayfish", "rice-loach", "rice-turtle")
get_hu <- function(group, variable) {
  value <- hu$value[hu$comparison_group == group & hu$variable == variable]
  if (length(value) == 1) value else NA_real_
}
hu_table <- data.frame(
  system = hu_groups,
  fish_yield_below_threshold_t_ha = vapply(hu_groups, get_hu, numeric(1), variable = "fish_yield_below_threshold_reported"),
  threshold_t_ha = vapply(hu_groups, get_hu, numeric(1), variable = "fish_yield_threshold"),
  farms_rice_yield_lower_percent = vapply(hu_groups, get_hu, numeric(1), variable = "farms_rice_yield_lower_percent"),
  stringsAsFactors = FALSE
)
hu_table$yield_as_percent_of_threshold <- 100 * hu_table$fish_yield_below_threshold_t_ha / hu_table$threshold_t_ha
hu_table$threshold_minus_reported_mean_t_ha <- hu_table$threshold_t_ha - hu_table$fish_yield_below_threshold_t_ha
write_output(hu_table, "hu2016_threshold_audit.csv")

# -----------------------------------------------------------------------------
# 3. Wu et al. rice-snail-crayfish soil and microbial effects.
# -----------------------------------------------------------------------------
wu <- dat[dat$study_id == "wu2024_rsc", , drop = FALSE]
letter_set <- function(x) {
  if (is.na(x) || !nzchar(x)) character(0) else unique(strsplit(x, "")[[1]])
}
share_letter <- function(a, b) length(intersect(letter_set(a), letter_set(b))) > 0
soil_effects <- list()
counter <- 1
for (key in unique(paste(wu$domain, wu$variable, sep = "___"))) {
  x <- wu[paste(wu$domain, wu$variable, sep = "___") == key, , drop = FALSE]
  rsc <- x[x$comparison_group == "R-S-C", , drop = FALSE]
  if (nrow(rsc) != 1) next
  for (reference in c("TR", "CK")) {
    ref <- x[x$comparison_group == reference, , drop = FALSE]
    if (nrow(ref) != 1) next
    n1 <- rsc$n
    n2 <- ref$n
    sd1 <- rsc$dispersion_value * sqrt(n1)
    sd2 <- ref$dispersion_value * sqrt(n2)
    pooled_sd <- sqrt(((n1 - 1) * sd1^2 + (n2 - 1) * sd2^2) / (n1 + n2 - 2))
    d <- if (pooled_sd > 0) (rsc$value - ref$value) / pooled_sd else NA_real_
    correction <- 1 - 3 / (4 * (n1 + n2) - 9)
    soil_effects[[counter]] <- data.frame(
      domain = rsc$domain,
      variable = rsc$variable,
      item = rsc$item,
      unit = rsc$unit,
      reference = reference,
      rsc_mean = rsc$value,
      rsc_se = rsc$dispersion_value,
      reference_mean = ref$value,
      reference_se = ref$dispersion_value,
      n_per_group = n1,
      percent_change = if (ref$value != 0) 100 * (rsc$value / ref$value - 1) else NA_real_,
      hedges_g_from_reported_summary = d * correction,
      rsc_letter = rsc$reported_significance,
      reference_letter = ref$reported_significance,
      shared_letter = share_letter(rsc$reported_significance, ref$reported_significance),
      stringsAsFactors = FALSE
    )
    counter <- counter + 1
  }
}
soil_effects <- do.call(rbind, soil_effects)
soil_effects$reported_letter_difference <- !soil_effects$shared_letter
soil_effects <- soil_effects[order(soil_effects$reference, -abs(soil_effects$percent_change)), ]
write_output(soil_effects, "rsc_soil_effects.csv")

# -----------------------------------------------------------------------------
# 4. Species-level rice-fish performance table and exploratory correlations.
# -----------------------------------------------------------------------------
fish <- subset_domain("fish_performance")
species <- unique(fish$comparison_group)
get_fish <- function(species_name, variable) {
  value <- fish$value[fish$comparison_group == species_name & fish$variable == variable]
  if (length(value) == 1) value else NA_real_
}
fish_table <- data.frame(
  species = species,
  installation_day = vapply(species, get_fish, numeric(1), variable = "installation_after_rice_day"),
  rice_days = vapply(species, get_fish, numeric(1), variable = "rice_trial_duration"),
  fish_days = vapply(species, get_fish, numeric(1), variable = "fish_trial_duration"),
  initial_weight_g = vapply(species, get_fish, numeric(1), variable = "initial_fish_weight"),
  final_weight_g = vapply(species, get_fish, numeric(1), variable = "final_fish_weight"),
  weight_gain_reported_percent = vapply(species, get_fish, numeric(1), variable = "weight_gain_reported"),
  fish_density_ha = vapply(species, get_fish, numeric(1), variable = "fish_density"),
  rice_yield_kg_ha = vapply(species, get_fish, numeric(1), variable = "rice_yield"),
  stringsAsFactors = FALSE
)
fish_table$weight_gain_recomputed_percent <- 100 * (
  fish_table$final_weight_g / fish_table$initial_weight_g
)
fish_table$weight_gain_gap_reported_minus_recomputed <- fish_table$weight_gain_reported_percent - fish_table$weight_gain_recomputed_percent
fish_table$quality_flag <- vapply(fish_table$species, function(s) {
  flags <- unique(fish$quality_flag[fish$comparison_group == s & nzchar(fish$quality_flag)])
  if (length(flags)) paste(flags, collapse = ";") else ""
}, character(1))
write_output(fish_table, "rice_fish_species_performance.csv")

correlation_row <- function(label, x, y) {
  ok <- is.finite(x) & is.finite(y)
  x <- x[ok]
  y <- y[ok]
  if (length(x) < 4 || length(unique(x)) < 2 || length(unique(y)) < 2) {
    return(data.frame(comparison = label, n = length(x), spearman_rho = NA_real_, p_value = NA_real_, note = "Insufficient variation or n", stringsAsFactors = FALSE))
  }
  test <- suppressWarnings(cor.test(x, y, method = "spearman", exact = FALSE))
  data.frame(
    comparison = label,
    n = length(x),
    spearman_rho = unname(test$estimate),
    p_value = test$p.value,
    note = "Exploratory species-level aggregate correlation; not causal.",
    stringsAsFactors = FALSE
  )
}
fish_sensitivity <- fish_table[fish_table$quality_flag == "", , drop = FALSE]
fish_correlations <- rbind(
  correlation_row("log10 fish density vs final weight (extreme density excluded)", log10(fish_sensitivity$fish_density_ha), fish_sensitivity$final_weight_g),
  correlation_row("log10 fish density vs rice yield (extreme density excluded)", log10(fish_sensitivity$fish_density_ha), fish_sensitivity$rice_yield_kg_ha),
  correlation_row("fish trial duration vs final weight", fish_sensitivity$fish_days, fish_sensitivity$final_weight_g),
  correlation_row("installation day vs weight gain", fish_sensitivity$installation_day, fish_sensitivity$weight_gain_reported_percent)
)
write_output(fish_correlations, "rice_fish_correlations_exploratory.csv")

# -----------------------------------------------------------------------------
# 5. Snail microbiome abstract summaries and population context.
# -----------------------------------------------------------------------------
micro <- subset_domain("microbiome_summary")
micro_contrast <- data.frame(
  taxon = c("Aeromonas", "Luteolibacter"),
  juvenile_percent = c(
    micro$value[micro$comparison_group == "juvenile_gut" & micro$item == "Aeromonas"],
    micro$value[micro$comparison_group == "juvenile_gut" & micro$item == "Luteolibacter"]
  ),
  adult_percent = c(
    micro$value[micro$comparison_group == "adult_gut" & micro$item == "Aeromonas"],
    micro$value[micro$comparison_group == "adult_gut" & micro$item == "Luteolibacter"]
  ),
  reported_significance = "P>0.05",
  stringsAsFactors = FALSE
)
micro_contrast$juvenile_minus_adult_percentage_points <- micro_contrast$juvenile_percent - micro_contrast$adult_percent
write_output(micro_contrast, "snail_gut_microbiome_contrasts.csv")

snail <- subset_domain("snail_population")
snail_mean <- snail$value[snail$statistic == "mean"]
snail_sd <- snail$dispersion_value[snail$statistic == "mean"]
snail_min <- snail$value[snail$statistic == "min"]
snail_max <- snail$value[snail$statistic == "max"]
snail_summary <- data.frame(
  metric = c("mean_density", "sd_density", "cv_percent", "min_density", "max_density", "max_to_min_ratio", "inhabited_paddies", "surveyed_paddies", "inhabited_percent"),
  value = c(snail_mean, snail_sd, 100 * snail_sd / snail_mean, snail_min, snail_max, snail_max / snail_min, 32, 121, 100 * 32 / 121),
  unit = c("individuals m^-2", "individuals m^-2", "%", "individuals m^-2", "individuals m^-2", "ratio", "count", "count", "%")
)
write_output(snail_summary, "snail_population_context.csv")

# -----------------------------------------------------------------------------
# 6. Evidence inventory and site JSON.
# -----------------------------------------------------------------------------
quality_audit <- do.call(rbind, lapply(split(dat, dat$study_id), function(x) {
  data.frame(
    study_id = x$study_id[[1]],
    doi = x$doi[[1]],
    rows = nrow(x),
    domain_count = length(unique(x$domain)),
    aggregation_levels = paste(unique(x$aggregation_level), collapse = "; "),
    flagged_rows = sum(nzchar(x$quality_flag)),
    quality_flags = paste(unique(x$quality_flag[nzchar(x$quality_flag)]), collapse = "; "),
    stringsAsFactors = FALSE
  )
}))
write_output(quality_audit, "literature_quality_audit.csv")

# Top relative soil/microbial changes for web display.
top_effects <- soil_effects
top_effects$direction <- ifelse(top_effects$percent_change >= 0, "increase", "decrease")
top_effects <- top_effects[order(-abs(top_effects$percent_change)), ]
write_output(top_effects, "rsc_soil_effects_ranked.csv")

payload <- list(
  meta = list(
    generated_at_utc = format(Sys.time(), tz = "UTC", usetz = TRUE),
    input_file = input_path,
    rows = nrow(dat),
    studies = length(unique(dat$study_id)),
    warning = "Literature-derived reported summaries, not raw project plots. Aggregating or re-analysis does not turn published means into primary observations."
  ),
  gher_energy_audit = gher_audit,
  rtf_energy_audit = rtf_audit,
  gher_energy_composition = gher_composition,
  energy_resource_summary = energy_resource_summary,
  hu_threshold_audit = hu_table,
  rsc_soil_effects = soil_effects,
  rice_fish_species = fish_table,
  rice_fish_correlations = fish_correlations,
  snail_microbiome = micro_contrast,
  snail_population = snail_summary,
  quality_audit = quality_audit
)
jsonlite::write_json(
  payload,
  site_json,
  pretty = TRUE,
  auto_unbox = TRUE,
  digits = NA,
  na = "null"
)

manifest <- list(
  generated_at_utc = format(Sys.time(), tz = "UTC", usetz = TRUE),
  r_version = R.version.string,
  input_md5 = unname(tools::md5sum(input_path)),
  input_rows = nrow(dat),
  studies = sort(unique(dat$study_id)),
  outputs = sort(list.files(out_dir, full.names = FALSE)),
  site_json = site_json
)
jsonlite::write_json(manifest, file.path(out_dir, "analysis_manifest.json"), pretty = TRUE, auto_unbox = TRUE)
cat("Literature re-analysis complete:", nrow(dat), "rows;", length(unique(dat$study_id)), "studies.\n")
