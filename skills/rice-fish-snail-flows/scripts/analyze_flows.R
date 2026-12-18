#!/usr/bin/env Rscript

# Audited material/nutrient and energy flow analysis.
# This script never creates observations. It stops when the requested input files
# are absent, empty, or violate the documented schema.

args <- commandArgs(trailingOnly = TRUE)
get_arg <- function(flag, default = NULL) {
  hit <- which(args == flag)
  if (length(hit) == 0) return(default)
  if (length(hit) != 1 || hit == length(args)) stop("Invalid argument: ", flag)
  args[[hit + 1]]
}

flow_path <- get_arg("--flows", "data/raw/flow_records.csv")
energy_path <- get_arg("--energy", "data/raw/energy_records.csv")
out_dir <- get_arg("--out", "outputs/flow-analysis")
dir.create(out_dir, recursive = TRUE, showWarnings = FALSE)

required_flow <- c(
  "record_id", "mode", "site", "plot_id", "season", "period_start",
  "period_end", "boundary", "compartment", "direction", "substance",
  "value", "unit", "area_ha", "method", "source_ref", "uncertainty_sd",
  "uncertainty_type", "is_internal", "recycled"
)
required_energy <- c(
  "record_id", "mode", "site", "plot_id", "season", "period_start",
  "period_end", "boundary", "stage", "item", "energy_carrier", "direction",
  "use_class", "energy_MJ", "area_ha", "factor_source", "uncertainty_sd",
  "uncertainty_type", "is_internal", "notes"
)

check_columns <- function(dat, required, label) {
  missing <- setdiff(required, names(dat))
  if (length(missing)) {
    stop(label, " is missing required columns: ", paste(missing, collapse = ", "))
  }
}

check_common <- function(dat, value_col, label) {
  if (nrow(dat) == 0) stop(label, " contains zero observations")
  for (col in c("record_id", "mode", "plot_id", "season", "boundary", "direction")) {
    if (any(is.na(dat[[col]]) | trimws(as.character(dat[[col]])) == "")) {
      stop(label, " has missing values in ", col)
    }
  }
  if (anyDuplicated(dat$record_id)) stop(label, " has duplicated record_id values")
  dat[[value_col]] <- suppressWarnings(as.numeric(dat[[value_col]]))
  dat$area_ha <- suppressWarnings(as.numeric(dat$area_ha))
  dat$uncertainty_sd <- suppressWarnings(as.numeric(dat$uncertainty_sd))
  if (any(!is.finite(dat[[value_col]]))) stop(label, " has non-finite ", value_col)
  if (any(!is.finite(dat$area_ha) | dat$area_ha <= 0)) {
    stop(label, " requires finite positive area_ha for every observation")
  }
  if (any(!is.na(dat$uncertainty_sd) & dat$uncertainty_sd < 0)) {
    stop(label, " has negative uncertainty_sd")
  }
  dat
}

summarise_numeric <- function(dat, value_col, keys) {
  split_key <- interaction(dat[keys], drop = TRUE, lex.order = TRUE)
  pieces <- lapply(split(dat, split_key), function(x) {
    v <- x[[value_col]]
    data.frame(
      x[1, keys, drop = FALSE],
      n = length(v),
      mean = mean(v),
      sd = if (length(v) > 1) sd(v) else NA_real_,
      median = median(v),
      q1 = unname(quantile(v, 0.25, names = FALSE)),
      q3 = unname(quantile(v, 0.75, names = FALSE)),
      min = min(v),
      max = max(v),
      row.names = NULL
    )
  })
  do.call(rbind, pieces)
}

manifest <- list(
  generated_at_utc = format(Sys.time(), tz = "UTC", usetz = TRUE),
  r_version = R.version.string,
  script = local({
    file_arg <- grep("^--file=", commandArgs(trailingOnly = FALSE), value = TRUE)
    if (length(file_arg)) sub("^--file=", "", file_arg[[1]]) else "stdin"
  }),
  inputs = list(),
  warnings = character()
)

any_input <- FALSE

# Material or nutrient balances -------------------------------------------------
if (file.exists(flow_path)) {
  flow <- read.csv(flow_path, check.names = FALSE, stringsAsFactors = FALSE)
  check_columns(flow, required_flow, "flow_records")
  flow <- check_common(flow, "value", "flow_records")
  allowed_direction <- c("input", "output", "internal", "stock_change")
  if (any(!flow$direction %in% allowed_direction)) {
    stop("flow_records direction must be one of: ", paste(allowed_direction, collapse = ", "))
  }
  if (any(flow$value[flow$direction != "stock_change"] < 0)) {
    stop("flow_records values must be non-negative except signed stock_change rows")
  }
  flow$value_per_ha <- flow$value / flow$area_ha
  flow$unit_reported <- flow$unit
  flow$unit <- paste(flow$unit, "ha^-1")
  write.csv(flow, file.path(out_dir, "flow_records_normalized.csv"), row.names = FALSE)

  keys <- c(
    "mode", "site", "plot_id", "season", "period_start", "period_end",
    "boundary", "substance", "unit"
  )
  split_key <- interaction(flow[keys], drop = TRUE, lex.order = TRUE)
  balances <- lapply(split(flow, split_key), function(x) {
    total <- function(direction) {
      sum(x$value_per_ha[x$direction == direction])
    }
    inputs <- total("input")
    outputs <- total("output")
    stock_change <- total("stock_change")
    internal <- total("internal")
    data.frame(
      x[1, keys, drop = FALSE],
      inputs = inputs,
      outputs = outputs,
      stock_change = stock_change,
      internal_recycling = internal,
      residual = inputs - outputs - stock_change,
      total_recovery_ratio = if (inputs > 0) outputs / inputs else NA_real_,
      row.names = NULL
    )
  })
  balance <- do.call(rbind, balances)
  write.csv(balance, file.path(out_dir, "material_balances.csv"), row.names = FALSE)

  summary_keys <- c("mode", "boundary", "substance", "unit")
  balance_summary <- summarise_numeric(balance, "residual", summary_keys)
  write.csv(balance_summary, file.path(out_dir, "material_balance_summary.csv"), row.names = FALSE)

  metric_keys <- c("site", "season", "boundary", "substance", "unit")
  comparisons <- list()
  for (idx in split(seq_len(nrow(balance)), interaction(balance[metric_keys], drop = TRUE))) {
    x <- balance[idx, , drop = FALSE]
    modes <- unique(x$mode)
    if (length(modes) != 2) next
    values <- lapply(modes, function(m) x$residual[x$mode == m])
    if (min(lengths(values)) < 2) next
    difference <- mean(values[[1]]) - mean(values[[2]])
    pooled_sd <- if (length(values[[1]]) > 1 && length(values[[2]]) > 1) {
      sqrt(((length(values[[1]]) - 1) * var(values[[1]]) +
        (length(values[[2]]) - 1) * var(values[[2]])) /
        (length(values[[1]]) + length(values[[2]]) - 2))
    } else {
      NA_real_
    }
    comparisons[[length(comparisons) + 1]] <- data.frame(
      x[1, metric_keys, drop = FALSE],
      reference_mode = modes[[1]],
      comparison_mode = modes[[2]],
      reference_n = length(values[[1]]),
      comparison_n = length(values[[2]]),
      mean_difference = difference,
      standardized_difference = if (is.finite(pooled_sd) && pooled_sd > 0) difference / pooled_sd else NA_real_,
      row.names = NULL
    )
  }
  if (length(comparisons)) {
    out <- do.call(rbind, comparisons)
    out$p_value_wilcox <- NA_real_
    out$p_adjust_bh <- NA_real_
    for (i in seq_len(nrow(out))) {
      x <- balance[
        balance$site == out$site[i] &
          balance$season == out$season[i] &
          balance$boundary == out$boundary[i] &
          balance$substance == out$substance[i] &
          balance$unit == out$unit[i],
        ,
        drop = FALSE
      ]
      a <- x$residual[x$mode == out$reference_mode[i]]
      b <- x$residual[x$mode == out$comparison_mode[i]]
      if (length(a) >= 3 && length(b) >= 3 && length(unique(c(a, b))) > 1) {
        out$p_value_wilcox[i] <- suppressWarnings(wilcox.test(a, b, exact = FALSE)$p.value)
      }
    }
    valid <- !is.na(out$p_value_wilcox)
    if (any(valid)) out$p_adjust_bh[valid] <- p.adjust(out$p_value_wilcox[valid], method = "BH")
    write.csv(out, file.path(out_dir, "mode_comparisons_exploratory.csv"), row.names = FALSE)
  }
  manifest$inputs$flow_records <- list(
    path = flow_path, rows = nrow(flow), md5 = unname(tools::md5sum(flow_path))
  )
  any_input <- TRUE
} else {
  manifest$warnings <- c(manifest$warnings, paste("Absent flow input:", flow_path))
}

# Energy flow ------------------------------------------------------------------
if (file.exists(energy_path)) {
  energy <- read.csv(energy_path, check.names = FALSE, stringsAsFactors = FALSE)
  check_columns(energy, required_energy, "energy_records")
  energy <- check_common(energy, "energy_MJ", "energy_records")
  allowed_direction <- c("input", "output", "internal", "loss")
  if (any(!energy$direction %in% allowed_direction)) {
    stop("energy_records direction must be one of: ", paste(allowed_direction, collapse = ", "))
  }
  if (any(energy$energy_MJ < 0)) stop("energy_MJ must be non-negative")
  energy$energy_MJ_per_ha <- energy$energy_MJ / energy$area_ha
  write.csv(energy, file.path(out_dir, "energy_records_normalized.csv"), row.names = FALSE)

  keys <- c(
    "mode", "site", "plot_id", "season", "period_start", "period_end", "boundary"
  )
  split_key <- interaction(energy[keys], drop = TRUE, lex.order = TRUE)
  eroi <- lapply(split(energy, split_key), function(x) {
    total <- function(direction) sum(x$energy_MJ_per_ha[x$direction == direction])
    energy_input <- total("input")
    gross_output <- total("output")
    internal <- total("internal")
    measured_loss <- total("loss")
    data.frame(
      x[1, keys, drop = FALSE],
      input_MJ_per_ha = energy_input,
      gross_output_MJ_per_ha = gross_output,
      internal_MJ_per_ha = internal,
      measured_loss_MJ_per_ha = measured_loss,
      net_energy_MJ_per_ha = gross_output - energy_input,
      eroi_gross = if (energy_input > 0) gross_output / energy_input else NA_real_,
      row.names = NULL
    )
  })
  eroi <- do.call(rbind, eroi)
  write.csv(eroi, file.path(out_dir, "energy_eroi.csv"), row.names = FALSE)
  write.csv(
    summarise_numeric(eroi, "eroi_gross", c("mode", "boundary")),
    file.path(out_dir, "energy_eroi_summary.csv"),
    row.names = FALSE
  )
  manifest$inputs$energy_records <- list(
    path = energy_path, rows = nrow(energy), md5 = unname(tools::md5sum(energy_path))
  )
  any_input <- TRUE
} else {
  manifest$warnings <- c(manifest$warnings, paste("Absent energy input:", energy_path))
}

if (!any_input) {
  stop(
    "No flow or energy records were found. Expected at least one of: ",
    flow_path, " or ", energy_path,
    ". No results were generated."
  )
}

if (!requireNamespace("jsonlite", quietly = TRUE)) {
  stop("The jsonlite package is required to write analysis_manifest.json")
}
jsonlite::write_json(manifest, file.path(out_dir, "analysis_manifest.json"), pretty = TRUE, auto_unbox = TRUE)
cat("Analysis complete. Outputs written to:", normalizePath(out_dir), "\n")
