import fs from 'node:fs/promises';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const caseDir = path.join(root, 'data', 'case_projects', 'synthetic_field');
await fs.mkdir(caseDir, { recursive: true });

const flowHeader = [
  'record_id', 'mode', 'site', 'plot_id', 'season', 'period_start', 'period_end',
  'boundary', 'compartment', 'direction', 'substance', 'value', 'unit', 'area_ha',
  'method', 'source_ref', 'uncertainty_sd', 'uncertainty_type', 'is_internal',
  'recycled', 'notes'
];
const energyHeader = [
  'record_id', 'mode', 'site', 'plot_id', 'season', 'period_start', 'period_end',
  'boundary', 'stage', 'item', 'energy_carrier', 'direction', 'use_class',
  'energy_MJ', 'area_ha', 'factor_source', 'uncertainty_sd', 'uncertainty_type',
  'is_internal', 'notes'
];
const escape = (value) => `"${String(value ?? '').replaceAll('"', '""')}"`;
const toCsv = (header, rows) => [
  header.join(','),
  ...rows.map((row) => header.map((key) => escape(row[key])).join(','))
].join('\n') + '\n';

const plotDefs = [
  { mode: 'rice-fish', plotId: 'RF1' },
  { mode: 'rice-fish', plotId: 'RF2' },
  { mode: 'rice-fish', plotId: 'RF3' },
  { mode: 'rice-snail', plotId: 'RS1' },
  { mode: 'rice-snail', plotId: 'RS2' },
  { mode: 'rice-snail', plotId: 'RS3' }
];
const syntheticFlow = {
  'rice-fish': {
    N: {
      fertilizer_input: [12.0, 12.4, 11.8],
      feed_input: [4.0, 4.2, 3.9],
      irrigation_input: [1.0, 1.1, 0.9],
      grain_output: [5.0, 5.15, 4.9],
      straw_output: [1.6, 1.65, 1.55],
      aquatic_product_output: [0.55, 0.58, 0.53],
      gas_loss: [1.8, 1.85, 1.75],
      runoff_loss: [0.7, 0.72, 0.68],
      soil_stock_change: [0.08, 0.05, 0.10],
      excretion_internal: [2.0, 2.1, 1.95]
    },
    P: {
      fertilizer_input: [1.8, 1.9, 1.75],
      feed_input: [0.8, 0.83, 0.78],
      irrigation_input: [0.10, 0.11, 0.09],
      grain_output: [0.90, 0.92, 0.88],
      straw_output: [0.25, 0.26, 0.24],
      aquatic_product_output: [0.12, 0.13, 0.11],
      gas_loss: [0.02, 0.02, 0.02],
      runoff_loss: [0.10, 0.11, 0.09],
      soil_stock_change: [0.03, 0.02, 0.04],
      excretion_internal: [0.35, 0.37, 0.34]
    }
  },
  'rice-snail': {
    N: {
      fertilizer_input: [10.0, 10.2, 9.8],
      feed_input: [3.0, 3.1, 2.9],
      irrigation_input: [0.8, 0.85, 0.75],
      grain_output: [4.8, 4.9, 4.72],
      straw_output: [1.5, 1.54, 1.47],
      aquatic_product_output: [0.45, 0.47, 0.44],
      gas_loss: [1.4, 1.43, 1.37],
      runoff_loss: [0.6, 0.62, 0.58],
      soil_stock_change: [0.06, 0.05, 0.07],
      excretion_internal: [1.8, 1.86, 1.76]
    },
    P: {
      fertilizer_input: [1.4, 1.43, 1.38],
      feed_input: [0.5, 0.52, 0.49],
      irrigation_input: [0.08, 0.08, 0.07],
      grain_output: [0.85, 0.87, 0.84],
      straw_output: [0.22, 0.225, 0.215],
      aquatic_product_output: [0.10, 0.105, 0.098],
      gas_loss: [0.015, 0.015, 0.015],
      runoff_loss: [0.09, 0.095, 0.087],
      soil_stock_change: [0.025, 0.02, 0.03],
      excretion_internal: [0.28, 0.29, 0.27]
    }
  }
};

const componentMeta = {
  fertilizer_input: ['input', 'outside'],
  feed_input: ['input', 'outside'],
  irrigation_input: ['input', 'outside'],
  grain_output: ['output', 'rice'],
  straw_output: ['output', 'rice'],
  aquatic_product_output: ['output', 'aquatic_animal'],
  gas_loss: ['output', 'atmosphere'],
  runoff_loss: ['output', 'outside'],
  soil_stock_change: ['stock_change', 'soil'],
  excretion_internal: ['internal', 'water_soil']
};

const flowRows = [];
plotDefs.forEach((plot, plotIndex) => {
  for (const substance of ['N', 'P']) {
    const modeData = syntheticFlow[plot.mode][substance];
    for (const [component, values] of Object.entries(modeData)) {
      const [direction, compartment] = componentMeta[component];
      flowRows.push({
        record_id: `SYN-${plot.plotId}-${substance}-${component}`,
        mode: plot.mode,
        site: 'SYNTHETIC_DEMO_SITE',
        plot_id: plot.plotId,
        season: 'synthetic_2026',
        period_start: '2026-05-01',
        period_end: '2026-09-30',
        boundary: 'plot',
        compartment,
        direction,
        substance,
        value: values[plotIndex % 3],
        unit: `kg ${substance}`,
        area_ha: 0.1,
        method: 'Deterministic synthetic demonstration values',
        source_ref: 'SYNTHETIC_DEMO_ONLY:generator-v1',
        uncertainty_sd: '',
        uncertainty_type: '',
        is_internal: String(direction === 'internal').toUpperCase(),
        recycled: String(direction === 'internal').toUpperCase(),
        notes: 'Generated virtual plot; not field observation.'
      });
    }
  }
});

const energyValues = {
  'rice-fish': {
    diesel: [[210, 220, 205], 'input', 'direct'],
    machinery: [[120, 124, 118], 'input', 'indirect'],
    fertilizer_embedded: [[400, 410, 395], 'input', 'indirect'],
    feed_embedded: [[500, 520, 490], 'input', 'indirect'],
    electricity: [[80, 78, 82], 'input', 'direct'],
    rice_grain: [[8400, 8600, 8500], 'output', 'edible'],
    straw: [[2400, 2450, 2380], 'output', 'byproduct'],
    fish: [[650, 680, 640], 'output', 'edible']
  },
  'rice-snail': {
    diesel: [[175, 180, 170], 'input', 'direct'],
    machinery: [[100, 102, 98], 'input', 'indirect'],
    fertilizer_embedded: [[350, 355, 345], 'input', 'indirect'],
    feed_embedded: [[450, 460, 445], 'input', 'indirect'],
    electricity: [[70, 72, 68], 'input', 'direct'],
    rice_grain: [[8000, 8150, 8050], 'output', 'edible'],
    straw: [[2300, 2350, 2280], 'output', 'byproduct'],
    snail: [[480, 500, 465], 'output', 'edible']
  }
};
const energyRows = [];
plotDefs.forEach((plot) => {
  const localIndex = Number(plot.plotId.slice(-1)) - 1;
  for (const [item, [values, direction, useClass]] of Object.entries(energyValues[plot.mode])) {
    energyRows.push({
      record_id: `SYN-${plot.plotId}-E-${item}`,
      mode: plot.mode,
      site: 'SYNTHETIC_DEMO_SITE',
      plot_id: plot.plotId,
      season: 'synthetic_2026',
      period_start: '2026-05-01',
      period_end: '2026-09-30',
      boundary: 'plot',
      stage: direction === 'input' ? 'input' : 'harvest_output',
      item,
      energy_carrier: item,
      direction,
      use_class: useClass,
      energy_MJ: values[localIndex],
      area_ha: 0.1,
      factor_source: 'SYNTHETIC_DEMO_ONLY:generator-v1',
      uncertainty_sd: '',
      uncertainty_type: '',
      is_internal: 'FALSE',
      notes: 'Generated virtual plot; MJ per 0.1-ha plot.'
    });
  }
});

await fs.writeFile(path.join(caseDir, 'flow_records.csv'), toCsv(flowHeader, flowRows));
await fs.writeFile(path.join(caseDir, 'energy_records.csv'), toCsv(energyHeader, energyRows));
await fs.writeFile(path.join(caseDir, 'synthetic_generation_manifest.json'), JSON.stringify({
  case_id: 'synthetic_rice_fish_snail_2026',
  label: 'SYNTHETIC DEMONSTRATION DATA - NOT A REAL FIELD TRIAL',
  generated_on: '2026-12-18',
  generator: 'scripts/generate_synthetic_field.mjs',
  seed_label: 20261218,
  design: {
    modes: ['rice-fish', 'rice-snail'],
    plots_per_mode: 3,
    plot_area_ha: 0.1,
    total_plots: 6,
    season: 'synthetic_2026'
  },
  warning: 'All values were created for software demonstration. They have no empirical standing and must not be cited as field results.'
}, null, 2) + '\n');

console.log(`Generated synthetic field: ${flowRows.length} material-flow rows and ${energyRows.length} energy-flow rows.`);
