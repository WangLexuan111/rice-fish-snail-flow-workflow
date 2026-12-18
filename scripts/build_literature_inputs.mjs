import fs from 'node:fs/promises';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const outDir = path.join(root, 'data', 'literature_inputs');
const rows = [];
let counter = 0;

function add(row) {
  counter += 1;
  rows.push({
    record_id: `LIT-${String(counter).padStart(4, '0')}`,
    study_id: row.studyId,
    doi: row.doi,
    study_label: row.studyLabel,
    system_type: row.systemType,
    country: row.country,
    source_type: row.sourceType,
    source_locator: row.sourceLocator,
    comparison_group: row.group,
    enterprise: row.enterprise || '',
    domain: row.domain,
    variable: row.variable,
    item: row.item || '',
    statistic: row.statistic || 'mean',
    value: row.value,
    unit: row.unit,
    dispersion_type: row.dispersionType || '',
    dispersion_value: row.dispersionValue ?? '',
    n: row.n ?? '',
    reported_significance: row.significance || '',
    aggregation_level: row.aggregationLevel,
    quality_flag: row.qualityFlag || '',
    notes: row.notes || ''
  });
}

// ---------------------------------------------------------------------------
// Rahman and Barmon (2012), Energy 43:293-300.
// Table 2 itemized energy flows, n = 90 surveyed gher farms.
// ---------------------------------------------------------------------------
const gher = {
  studyId: 'rahman2012_gher',
  doi: '10.1016/j.energy.2012.04.027',
  studyLabel: 'Energy productivity and efficiency of the gher (prawn-fish-rice) system',
  systemType: 'prawn-fish-rice gher',
  country: 'Bangladesh',
  sourceType: 'open_access_author_manuscript',
  n: 90,
  aggregationLevel: 'survey_mean_n90'
};

const gherTable2 = [
  ['prawn_fish', 'energy_input', 'Prawn fingerling', 0.90, 0.78],
  ['prawn_fish', 'energy_input', 'Fish fingerling', 169.67, 266.90],
  ['prawn_fish', 'energy_input', 'Egg', 10.81, 23.67],
  ['prawn_fish', 'energy_input', 'Vermicelli', 91.15, 94.53],
  ['prawn_fish', 'energy_input', 'Fish meal', 26353.93, 43043.37],
  ['prawn_fish', 'energy_input', 'Meat of snail', 5761.79, 15238.48],
  ['prawn_fish', 'energy_input', 'Oilcake', 1584.25, 4889.02],
  ['prawn_fish', 'energy_input', 'Broken rice', 7930.04, 15913.42],
  ['prawn_fish', 'energy_input', 'Wheat bran', 4887.8, 6894.20],
  ['prawn_fish', 'energy_input', 'Flattened rice', 1617.45, 2660.82],
  ['prawn_fish', 'energy_input', 'Pulses', 7248.91, 12667.39],
  ['prawn_fish', 'energy_input', 'Male labour', 12144.57, 6226.39],
  ['prawn_fish', 'energy_input', 'Female labour', 1060.3, 1099.83],
  ['prawn_fish', 'energy_output', 'Prawn', 5252.7, 4754.34],
  ['prawn_fish', 'energy_output', 'Fish', 1298.83, 1045.02],
  ['rice', 'energy_input', 'Seed rice', 707.06, 106.32],
  ['rice', 'energy_input', 'Power tiller (land preparation)', 900.98, 304.32],
  ['rice', 'energy_input', 'Irrigation (diesel)', 2851.59, 1070.78],
  ['rice', 'energy_input', 'Pesticides', 325.97, 52.98],
  ['rice', 'energy_input', 'Nitrogen (N)', 2509.00, 1677.21],
  ['rice', 'energy_input', 'P2O5', 349.64, 308.80],
  ['rice', 'energy_input', 'K2O', 24.30, 73.95],
  ['rice', 'energy_input', 'Sulphur (S)', 0.48, 1.98],
  ['rice', 'energy_input', 'Male labour', 707.33, 204.42],
  ['rice', 'energy_input', 'Female labour', 114.73, 124.60],
  ['rice', 'energy_output', 'HYV rice', 59751.51, 3726.99],
  ['rice', 'energy_output', 'Rice bran', 17556.83, 1095.82],
  ['rice', 'energy_output', 'Straw', 12812.75, 7062.35]
];
for (const [enterprise, variable, item, value, sd] of gherTable2) {
  add({
    ...gher,
    sourceLocator: 'Table 2, manuscript p. 26',
    group: enterprise,
    enterprise,
    domain: 'energy_flow',
    variable,
    item,
    value,
    unit: 'MJ ha^-1',
    dispersionType: 'SD',
    dispersionValue: sd,
    qualityFlag: enterprise === 'rice' && variable === 'energy_input' ? 'category_sum_below_reported_total' : '',
    notes: 'Mean and SD are copied from the itemized table; no conversion or imputation applied.'
  });
}

const gherTable3 = [
  ['prawn_fish', 'energy_input_total_reported', 68861.56, 'MJ ha^-1', ''],
  ['prawn_fish', 'energy_output_total_reported', 6551.54, 'MJ ha^-1', ''],
  ['prawn_fish', 'specific_energy_reported', 49.86, 'MJ kg^-1', ''],
  ['prawn_fish', 'energy_use_efficiency_reported', 0.11, 'ratio', 'internal_arithmetic_inconsistency'],
  ['prawn_fish', 'energy_productivity_reported', 0.23, 'kg MJ^-1', 'internal_arithmetic_inconsistency'],
  ['prawn_fish', 'net_energy_reported', -62310.03, 'MJ ha^-1', ''],
  ['rice', 'energy_input_total_reported', 9301.55, 'MJ ha^-1', 'exceeds_itemized_sum'],
  ['rice', 'energy_output_total_reported', 90121.09, 'MJ ha^-1', ''],
  ['rice', 'specific_energy_reported', 1.78, 'MJ kg^-1', ''],
  ['rice', 'energy_use_efficiency_reported', 10.19, 'ratio', 'internal_arithmetic_inconsistency'],
  ['rice', 'energy_productivity_reported', 0.59, 'kg MJ^-1', ''],
  ['rice', 'net_energy_reported', 80819.54, 'MJ ha^-1', 'exceeds_itemized_input_difference'],
  ['gher_whole', 'energy_input_total_reported', 78163.11, 'MJ ha^-1', 'exceeds_itemized_sum'],
  ['gher_whole', 'energy_output_total_reported', 96672.62, 'MJ ha^-1', ''],
  ['gher_whole', 'specific_energy_reported', 10.88, 'MJ kg^-1', ''],
  ['gher_whole', 'energy_use_efficiency_reported', 1.72, 'ratio', 'internal_arithmetic_inconsistency'],
  ['gher_whole', 'energy_productivity_reported', 0.18, 'kg MJ^-1', 'internal_arithmetic_inconsistency'],
  ['gher_whole', 'net_energy_reported', 18509.91, 'MJ ha^-1', 'exceeds_itemized_input_difference']
];
for (const [group, variable, value, unit, flag] of gherTable3) {
  add({
    ...gher,
    sourceLocator: 'Table 3, manuscript p. 27; table image visually verified',
    group,
    enterprise: group,
    domain: 'reported_energy_indicator',
    variable,
    value,
    unit,
    n: 90,
    aggregationLevel: 'reported_summary_n90',
    qualityFlag: flag,
    notes: 'Reported paper value; retained verbatim even where internal arithmetic checks fail.'
  });
}

// ---------------------------------------------------------------------------
// Liu et al. (2019), Agroecology and Sustainable Food Systems, abstract values.
// ---------------------------------------------------------------------------
const rtf = {
  studyId: 'liu2019_rtf',
  doi: '10.1080/21683565.2018.1510870',
  studyLabel: 'Energy analysis and economic assessment of a rice-turtle-fish co-culture system',
  systemType: 'rice-turtle-fish vs rice monoculture',
  country: 'China',
  sourceType: 'publisher_abstract',
  sourceLocator: 'Abstract',
  domain: 'energy_flow',
  unit: 'MJ ha^-1',
  n: '',
  aggregationLevel: 'reported_system_summary',
  notes: 'Values are explicitly reported in the abstract; farm-level dispersion and n are not given.'
};
for (const [group, item, input, output, ratio, esi] of [
  ['RTF', 'rice-turtle-fish', 18889.63, 82836.57, 5.17, 9.03],
  ['RM', 'rice monoculture', 20289.44, 77221.21, 4.58, 0.66]
]) {
  for (const [variable, value, unit] of [
    ['energy_input', input, 'MJ ha^-1'],
    ['energy_output', output, 'MJ ha^-1'],
    ['output_input_ratio_reported', ratio, 'ratio'],
    ['energy_sustainability_index_reported', esi, 'index']
  ]) {
    add({
      ...rtf,
      sourceLocator: 'Abstract',
      group,
      item,
      variable,
      value,
      unit
    });
  }
}

// ---------------------------------------------------------------------------
// Hu et al. (2016), Scientific Reports 6:28728, article and supplement.
// ---------------------------------------------------------------------------
const hu = {
  studyId: 'hu2016_srep',
  doi: '10.1038/srep28728',
  studyLabel: 'Can the co-cultivation of rice and fish help sustain rice production?',
  systemType: 'survey of rice-fish/aquatic coculture systems',
  country: 'China',
  sourceType: 'open_access_article_and_supplement',
  n: '',
  aggregationLevel: 'reported_survey_summary',
  domain: 'production_and_management',
  notes: 'Aggregated farm-interview statistic; subgroup n for below-threshold farms is not reported.'
};
const huNames = ['rice-carp', 'rice-crab', 'rice-crayfish', 'rice-loach', 'rice-turtle'];
const huYields = [0.97, 0.387, 1.437, 1.097, 1.977];
const huThresholds = [2.106, 0.657, 1.681, 1.582, 3.621];
const huLowerPercent = [15, 29, 36, 27, 27];
for (let index = 0; index < huNames.length; index += 1) {
  add({
    ...hu,
    sourceLocator: 'Results, paragraph reporting below-threshold farms',
    group: huNames[index],
    variable: 'fish_yield_below_threshold_reported',
    value: huYields[index],
    unit: 't ha^-1',
    notes: 'Mean yield for intensive farms where aquatic yield did not exceed the rice-yield threshold.'
  });
  add({
    ...hu,
    sourceLocator: 'Results and Supplementary Table 1',
    group: huNames[index],
    variable: 'fish_yield_threshold',
    value: huThresholds[index],
    unit: 't ha^-1',
    notes: 'Estimated fish/aquatic yield above which rice yield was lower than paired monoculture.'
  });
  add({
    ...hu,
    sourceLocator: 'Results, paragraph reporting paired farm comparisons',
    group: huNames[index],
    variable: 'farms_rice_yield_lower_percent',
    value: huLowerPercent[index],
    unit: '%',
    statistic: 'percent',
    notes: 'Share of surveyed farms where rice yield was lower than the paired rice-monoculture farm.'
  });
}
add({
  ...hu,
  sourceLocator: 'Results, paragraph reporting below-threshold farms',
  group: 'traditional rice-carp',
  variable: 'fish_yield_reported',
  value: 0.33,
  unit: 't ha^-1',
  notes: 'Traditional rice-carp yield reported in the Results.'
});
add({
  ...hu,
  sourceLocator: 'Results, paragraph reporting paired farm comparisons',
  group: 'traditional rice-carp',
  variable: 'farms_rice_yield_not_lower_percent',
  value: 98,
  unit: '%',
  statistic: 'percent',
  notes: 'Reported explicitly as 98% of traditional rice-carp farms.'
});

const huRefuge = [
  ['rice-carp', 0.13, 0.10, 'R2=0.56; P=9.99e-16'],
  ['rice-crab', 0.03, 0.23, 'R2=0.77; P=0'],
  ['rice-crayfish', 0.05, 1.04, 'R2=0.41; P=1.4e-4'],
  ['rice-loach', 0.13, 0.10, 'R2=0.70; P=8.44e-15'],
  ['rice-turtle', 0.31, -0.76, 'R2=0.51; P=7.83e-5']
];
for (const [group, slope, intercept, significance] of huRefuge) {
  for (const [variable, value, notes] of [
    ['refuge_regression_slope', slope, 'Fish yield (t ha^-1) as a function of refuge area (%).'],
    ['refuge_regression_intercept', intercept, 'Intercept from the same linear equation.']
  ]) {
    add({
      ...hu,
      sourceLocator: 'Supplementary Table 2',
      group,
      variable,
      value,
      unit: variable.includes('slope') ? 't ha^-1 per % refuge' : 't ha^-1',
      reportedSignificance: significance,
      significance: significance,
      notes
    });
  }
}

// ---------------------------------------------------------------------------
// Wu et al. (2024), Agriculture 14:2133. Tables 3-6: mean +/- SE, n = 3.
// ---------------------------------------------------------------------------
const wu = {
  studyId: 'wu2024_rsc',
  doi: '10.3390/agriculture14122133',
  studyLabel: 'Integrated rice-snail-crayfish farming shapes soil microbial community',
  systemType: 'rice-snail-crayfish',
  country: 'China',
  sourceType: 'open_access_article',
  n: 3,
  aggregationLevel: 'plot_mean_n3',
  notes: 'Treatments are CK, TR and integrated rice-snail-crayfish (R-S-C).'
};
const wuTables = [
  {
    locator: 'Table 3',
    domain: 'soil_chemistry_stock_proxy',
    rows: [
      ['WC', 'soil water content', '0.81±0.06 a', 0.81, 0.06, 'a', '0.92±0.07 a', 0.92, 0.07, 'a', '0.94±0.04 a', 0.94, 0.04, 'a', 'fraction'],
      ['pH', 'soil pH', '6.54±0.08 b', 6.54, 0.08, 'b', '6.79±0.05 a', 6.79, 0.05, 'a', '6.51±0.06 b', 6.51, 0.06, 'b', 'pH units'],
      ['SOC', 'soil organic carbon', '52.36±3.27 a', 52.36, 3.27, 'a', '62.25±5.11 a', 62.25, 5.11, 'a', '48.94±5.57 a', 48.94, 5.57, 'a', 'g kg^-1'],
      ['TK', 'total potassium', '2.40±0.11 a', 2.40, 0.11, 'a', '2.00±0.06 b', 2.00, 0.06, 'b', '1.88±0.10 b', 1.88, 0.10, 'b', 'g kg^-1'],
      ['TP', 'total phosphorus', '0.88±0.07 a', 0.88, 0.07, 'a', '0.87±0.04 a', 0.87, 0.04, 'a', '0.70±0.05 a', 0.70, 0.05, 'a', 'g kg^-1'],
      ['TN', 'total nitrogen', '3.09±0.23 a', 3.09, 0.23, 'a', '3.21±0.06 a', 3.21, 0.06, 'a', '3.02±0.26 a', 3.02, 0.26, 'a', 'g kg^-1'],
      ['AN', 'alkali-hydrolyzed nitrogen', '192.72±18.62 a', 192.72, 18.62, 'a', '227.12±1.41 a', 227.12, 1.41, 'a', '226.89±23.17 a', 226.89, 23.17, 'a', 'mg kg^-1'],
      ['AP', 'available phosphorus', '8.50±0.83 a', 8.50, 0.83, 'a', '0.93±0.16 b', 0.93, 0.16, 'b', '2.20±0.38 b', 2.20, 0.38, 'b', 'mg kg^-1'],
      ['AK', 'available potassium', '288.73±62.18 a', 288.73, 62.18, 'a', '82.32±4.60 b', 82.32, 4.60, 'b', '80.61±6.79 b', 80.61, 6.79, 'b', 'mg kg^-1']
    ]
  },
  {
    locator: 'Table 4',
    domain: 'microbial_biomass_pool',
    rows: [
      ['MBC', 'microbial biomass carbon', '226.65±48.54 b', 226.65, 48.54, 'b', '484.06±96.77 a', 484.06, 96.77, 'a', '299.59±53.43 ab', 299.59, 53.43, 'ab', 'mg kg^-1'],
      ['MBN', 'microbial biomass nitrogen', '23.17±2.17 a', 23.17, 2.17, 'a', '39.13±9.66 a', 39.13, 9.66, 'a', '23.27±3.19 a', 23.27, 3.19, 'a', 'mg kg^-1'],
      ['MBP', 'microbial biomass phosphorus', '0.90±0.33 a', 0.90, 0.33, 'a', '0.43±0.16 a', 0.43, 0.16, 'a', '0.38±0.02 a', 0.38, 0.02, 'a', 'mg kg^-1'],
      ['MBC/MBN', 'microbial C:N ratio', '9.77±1.98 a', 9.77, 1.98, 'a', '15.06±5.52 a', 15.06, 5.52, 'a', '14.04±4.35 a', 14.04, 4.35, 'a', 'ratio'],
      ['MBC/MBP', 'microbial C:P ratio', '339.64±124.79 b', 339.64, 124.79, 'b', '1381.47±370.17 a', 1381.47, 370.17, 'a', '783.54±117.61 ab', 783.54, 117.61, 'ab', 'ratio'],
      ['MBN/MBP', 'microbial N:P ratio', '39.92±19.62 a', 39.92, 19.62, 'a', '174.50±120.80 a', 174.50, 120.80, 'a', '61.90±9.91 a', 61.90, 9.91, 'a', 'ratio'],
      ['MBC/SOC', 'MBC to SOC ratio', '4.36±1.01 a', 4.36, 1.01, 'a', '7.75±1.41 a', 7.75, 1.41, 'a', '6.57±2.01 a', 6.57, 2.01, 'a', 'percent'],
      ['MBN/TN', 'MBN to TN ratio', '7.54±0.72 a', 7.54, 0.72, 'a', '12.10±2.82 a', 12.10, 2.82, 'a', '7.66±0.58 a', 7.66, 0.58, 'a', 'percent'],
      ['MBP/TP', 'MBP to TP ratio', '1.08±0.42 a', 1.08, 0.42, 'a', '0.49±0.17 a', 0.49, 0.17, 'a', '0.55±0.07 a', 0.55, 0.07, 'a', 'percent']
    ]
  },
  {
    locator: 'Table 5',
    domain: 'soil_enzyme_activity',
    rows: [
      ['ASP', 'acid phosphatase', '4.10±0.14 a', 4.10, 0.14, 'a', '4.36±0.24 a', 4.36, 0.24, 'a', '4.66±0.26 a', 4.66, 0.26, 'a', 'umol g^-1 h^-1'],
      ['betaG', 'beta-1,4-glucosidase', '0.30±0.05 a', 0.30, 0.05, 'a', '0.21±0.04 a', 0.21, 0.04, 'a', '0.25±0.03 a', 0.25, 0.03, 'a', 'umol g^-1 h^-1'],
      ['NAG', 'N-acetyl-beta-D-glucosaminidase', '0.18±0.01 a', 0.18, 0.01, 'a', '0.24±0.04 a', 0.24, 0.04, 'a', '0.16±0.03 a', 0.16, 0.03, 'a', 'umol g^-1 h^-1'],
      ['URE', 'urease', '36.09±9.48 a', 36.09, 9.48, 'a', '40.60±11.83 a', 40.60, 11.83, 'a', '36.63±10.99 a', 36.63, 10.99, 'a', 'ug NH4+-N g^-1 h^-1'],
      ['PO', 'peroxidase', '0.06±0.00 b', 0.06, 0.00, 'b', '0.25±0.04 a', 0.25, 0.04, 'a', '0.25±0.02 a', 0.25, 0.02, 'a', 'umol g^-1 h^-1'],
      ['POD', 'phenol oxidase', '0.13±0.06 a', 0.13, 0.06, 'a', '0.08±0.01 a', 0.08, 0.01, 'a', '0.08±0.02 a', 0.08, 0.02, 'a', 'umol g^-1 h^-1']
    ]
  },
  {
    locator: 'Table 6',
    domain: 'microbial_diversity_plfa',
    rows: [
      ['shannon_h', 'Shannon-Wiener index', '3.20±0.04 a', 3.20, 0.04, 'a', '3.06±0.01 b', 3.06, 0.01, 'b', '3.26±0.03 a', 3.26, 0.03, 'a', 'index'],
      ['simpson_d', 'Simpson index', '0.93±0.003 b', 0.93, 0.003, 'b', '0.91±0.001 c', 0.91, 0.001, 'c', '0.94±0.002 a', 0.94, 0.002, 'a', 'index'],
      ['pielou_j', 'Pielou evenness index', '0.87±0.01 a', 0.87, 0.01, 'a', '0.83±0.003 b', 0.83, 0.003, 'b', '0.89±0.01 a', 0.89, 0.01, 'a', 'index'],
      ['species_richness_s', 'PLFA species richness', '76.00±2.31 a', 76.00, 2.31, 'a', '81.00±1.00 a', 81.00, 1.00, 'a', '79.67±1.67 a', 79.67, 1.67, 'a', 'count']
    ]
  }
];
for (const table of wuTables) {
  for (const row of table.rows) {
    const [variable, item, trDisplay, tr, trSe, trLetter, rscDisplay, rsc, rscSe, rscLetter, ckDisplay, ck, ckSe, ckLetter, unit] = row;
    for (const [group, display, value, se, letter] of [
      ['TR', trDisplay, tr, trSe, trLetter],
      ['R-S-C', rscDisplay, rsc, rscSe, rscLetter],
      ['CK', ckDisplay, ck, ckSe, ckLetter]
    ]) {
      add({
        ...wu,
        sourceLocator: table.locator,
        group,
        domain: table.domain,
        variable,
        item,
        value,
        unit,
        dispersionType: 'SE',
        dispersionValue: se,
        significance: letter,
        notes: `Published cell: ${display}. Letters compare farming systems at P<0.05 by LSD; shared letters are not significantly different.`
      });
    }
  }
}

// ---------------------------------------------------------------------------
// Zhou et al. (2022), PeerJ 10:e13042. Reported summaries and abstract values.
// ---------------------------------------------------------------------------
const zhou = {
  studyId: 'zhou2022_snail',
  doi: '10.7717/peerj.13042',
  studyLabel: 'Gut microbes of adult and juvenile Cipangopaludina chinensis in a rice-snail system',
  systemType: 'rice-snail',
  country: 'China',
  sourceType: 'open_access_article_abstract',
  domain: 'microbiome_summary',
  aggregationLevel: 'reported_group_summary',
  notes: 'No raw OTU table was reconstructed from figures; only values stated numerically in the abstract are entered.'
};
for (const [group, item, value, unit, n, significance] of [
  ['all_samples', 'Proteobacteria', 48.2, '%', '', 'dominant phylum'],
  ['all_samples', 'Verrucomicrobia', 14.2, '%', '', 'dominant phylum'],
  ['all_samples', 'total_phyla', 47, 'count', '', ''],
  ['all_samples', 'total_genera', 644, 'count', '', ''],
  ['juvenile_gut', 'Aeromonas', 30.8, '%', 3, 'P>0.05 vs adult'],
  ['adult_gut', 'Aeromonas', 27.7, '%', 3, 'P>0.05 vs juvenile'],
  ['juvenile_gut', 'Luteolibacter', 11.8, '%', 3, 'P>0.05 vs adult'],
  ['adult_gut', 'Luteolibacter', 10.6, '%', 3, 'P>0.05 vs juvenile']
]) {
  add({
    ...zhou,
    sourceLocator: 'Abstract',
    group,
    variable: String(item).toLowerCase(),
    item,
    value,
    unit,
    n,
    significance,
    notes: item.startsWith('total_') ? 'Overall diversity count across all samples.' : 'Relative abundance reported to one decimal place.'
  });
}

// ---------------------------------------------------------------------------
// Fernandez-Zarate et al. (2025), Aquaculture Research, Table 3.
// Species-level synthesis values; not primary replicates.
// ---------------------------------------------------------------------------
const review = {
  studyId: 'fernandez2025_review',
  doi: '10.1155/are/4029275',
  studyLabel: 'Sustainable rice-fish farming systems: a systematic review and meta-analysis',
  systemType: 'rice-fish studies',
  country: 'Multiple',
  sourceType: 'open_access_article_table',
  sourceLocator: 'Table 3, p. 8',
  domain: 'fish_performance',
  aggregationLevel: 'species_level_literature_summary',
  notes: 'The article compiles species-level values from multiple references; these are not primary plot replicates.'
};
const reviewRows = [
  ['Amblypharyngodon mola', 25, 152, 140, 1.24, 3.55, 286.29, 20000, 3710.00, ''],
  ['Barbonymus gonionotus', 16, 121, 106, 10.04, 93.91, 935.36, 10000, 4492.50, ''],
  ['Cyprinus carpio', 19, 111, 91, 44.09, 158.40, 359.27, 14082, 4782.10, ''],
  ['Labeo rohita', 30, 123, 90, 7.00, 57.28, 818.29, 6000, 2384.00, ''],
  ['Micropterus salmoides', 45, 125, 92, 40.63, 243.09, 598.30, 20000, null, ''],
  ['Monopterus albus', 31, 168, 76, 21.40, 41.67, 194.70, 12000, 6100.00, ''],
  ['Oreochromis niloticus', 26, 133, 97, 23.67, 278.49, 1176.55, 11650, 4915.60, ''],
  ['Pelteobagrus fulvidraco', 24, 123, 75, 0.36, 61.26, 17016.67, 5160000, null, 'extreme_density_as_printed']
];
for (const row of reviewRows) {
  const [species, install, riceDays, fishDays, initialWeight, finalWeight, gain, density, riceYield, flag] = row;
  const values = [
    ['installation_after_rice_day', install, 'days'],
    ['rice_trial_duration', riceDays, 'days'],
    ['fish_trial_duration', fishDays, 'days'],
    ['initial_fish_weight', initialWeight, 'g'],
    ['final_fish_weight', finalWeight, 'g'],
    ['weight_gain_reported', gain, '%'],
    ['fish_density', density, 'fish ha^-1']
  ];
  if (riceYield !== null) values.push(['rice_yield', riceYield, 'kg ha^-1']);
  for (const [variable, value, unit] of values) {
    add({
      ...review,
      group: species,
      item: species,
      variable,
      value,
      unit,
      qualityFlag: flag,
      notes: flag ? 'Value is retained as printed; sensitivity analysis excludes this extreme density.' : ''
    });
  }
}

// ---------------------------------------------------------------------------
// Nakanishi et al. (2014), Journal of Molluscan Studies, abstract.
// ---------------------------------------------------------------------------
for (const [statistic, value, dispersion, n] of [
  ['mean', 5.8, 8.4, 32],
  ['min', 0.25, '', 32],
  ['max', 30, '', 32]
]) {
  add({
    studyId: 'nakanishi2014_snail',
    doi: '10.1093/mollus/eyu054',
    studyLabel: 'Impacts of environmental factors on abundance of the mud snail Cipangopaludina chinensis laeta',
    systemType: 'rice paddy habitat survey',
    country: 'Japan',
    sourceType: 'publisher_abstract',
    sourceLocator: 'Abstract',
    group: 'inhabited_paddies',
    domain: 'snail_population',
    variable: 'snail_density',
    statistic,
    value,
    unit: 'individuals m^-2',
    dispersionType: statistic === 'mean' ? 'SD' : '',
    dispersionValue: dispersion,
    n,
    aggregationLevel: 'paddy_summary_n32',
    notes: '759 snails were found in 32 of 121 surveyed paddies; density range and mean refer to inhabited paddies.'
  });
}

const header = [
  'record_id', 'study_id', 'doi', 'study_label', 'system_type', 'country',
  'source_type', 'source_locator', 'comparison_group', 'enterprise', 'domain',
  'variable', 'item', 'statistic', 'value', 'unit', 'dispersion_type',
  'dispersion_value', 'n', 'reported_significance', 'aggregation_level',
  'quality_flag', 'notes'
];
const escape = (value) => `"${String(value ?? '').replaceAll('"', '""')}"`;
const csv = [
  header.join(','),
  ...rows.map((row) => header.map((key) => escape(row[key])).join(','))
].join('\n');

const dictionaryMap = new Map();
for (const row of rows) {
  const key = `${row.domain}\u0000${row.variable}`;
  if (!dictionaryMap.has(key)) {
    dictionaryMap.set(key, {
      domain: row.domain,
      variable: row.variable,
      item: row.item,
      unit: row.unit
    });
  }
}
const dictionary = [...dictionaryMap.values()];
const dictHeader = ['domain', 'variable', 'item', 'unit'];
const dictCsv = [
  dictHeader.join(','),
  ...dictionary.map((row) => dictHeader.map((key) => escape(row[key])).join(','))
].join('\n');

await fs.mkdir(outDir, { recursive: true });
await fs.writeFile(path.join(outDir, 'literature_observations.csv'), csv + '\n');
await fs.writeFile(path.join(outDir, 'literature_observations.json'), JSON.stringify(rows, null, 2) + '\n');
await fs.writeFile(path.join(outDir, 'variable_dictionary.csv'), dictCsv + '\n');
console.log(`WROTE ${rows.length} literature-derived observations across ${new Set(rows.map((row) => row.study_id)).size} studies.`);
