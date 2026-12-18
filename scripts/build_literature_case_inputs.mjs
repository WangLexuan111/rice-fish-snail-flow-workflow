import fs from 'node:fs/promises';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const litDir = path.join(root, 'data', 'literature_inputs');
const caseDir = path.join(root, 'data', 'case_projects', 'literature_transplant');
const rows = JSON.parse(await fs.readFile(path.join(litDir, 'literature_observations.json'), 'utf8'));

const gherRows = rows.filter((row) =>
  row.study_id === 'rahman2012_gher' &&
  row.domain === 'energy_flow' &&
  row.statistic === 'mean'
);
if (gherRows.length !== 28) throw new Error(`Expected 28 gher Table 2 rows, got ${gherRows.length}`);

const energyHeader = [
  'record_id', 'mode', 'site', 'plot_id', 'season', 'period_start', 'period_end',
  'boundary', 'stage', 'item', 'energy_carrier', 'direction', 'use_class',
  'energy_MJ', 'area_ha', 'factor_source', 'uncertainty_sd', 'uncertainty_type',
  'is_internal', 'notes'
];
const energyRows = gherRows.map((row) => ({
  record_id: `CASE-GHER-${row.record_id}`,
  mode: 'gher_literature_case',
  site: 'Bangladesh_gher_survey',
  plot_id: 'reported_survey_mean_n90',
  season: 'reported_mean_per_ha',
  period_start: 'reported_survey_2006_2007',
  period_end: 'reported_survey_2006_2007',
  boundary: row.enterprise,
  stage: row.variable === 'energy_input' ? 'enterprise_input' : 'enterprise_output',
  item: row.item,
  energy_carrier: row.item,
  direction: row.variable === 'energy_input' ? 'input' : 'output',
  use_class: row.variable === 'energy_input' ? 'published_input_category' : 'published_gross_output',
  energy_MJ: row.value,
  area_ha: 1,
  factor_source: `${row.doi} | Table 2 manuscript p.26`,
  uncertainty_sd: row.dispersion_value,
  uncertainty_type: 'SD across 90 surveyed farms',
  is_internal: 'FALSE',
  notes: `${row.notes} Values are already reported on a per-hectare basis; area_ha=1 preserves the reported unit. Not a raw farm record.`
}));

const flowHeader = [
  'record_id', 'mode', 'site', 'plot_id', 'season', 'period_start', 'period_end',
  'boundary', 'compartment', 'direction', 'substance', 'value', 'unit', 'area_ha',
  'method', 'source_ref', 'uncertainty_sd', 'uncertainty_type', 'is_internal',
  'recycled', 'notes'
];
const flowRows = [{
  record_id: 'CASE-RSC-TR-N-INPUT-01',
  mode: 'TR',
  site: 'Guzhiyun_Aquaculture_Base',
  plot_id: 'reported_TR_management',
  season: 'annual_2018_2022',
  period_start: 'annual_application',
  period_end: 'annual_application',
  boundary: 'plot',
  compartment: 'outside',
  direction: 'input',
  substance: 'N',
  value: 3,
  unit: 'kg N',
  area_ha: 0.02,
  method: 'Reported 20 kg compound fertilizer per 10x20 m plot multiplied by reported 15% N content',
  source_ref: '10.3390/agriculture14122133 | Section 2.1 Methods',
  uncertainty_sd: '',
  uncertainty_type: '',
  is_internal: 'FALSE',
  recycled: 'FALSE',
  notes: 'Evidence-derived management input for the TR rice-only treatment; one component only, not a closed nutrient budget.'
}];

const escape = (value) => `"${String(value ?? '').replaceAll('"', '""')}"`;
const toCsv = (header, data) => [
  header.join(','),
  ...data.map((row) => header.map((key) => escape(row[key])).join(','))
].join('\n') + '\n';

await fs.mkdir(caseDir, { recursive: true });
await fs.writeFile(path.join(caseDir, 'energy_records.csv'), toCsv(energyHeader, energyRows));
await fs.writeFile(path.join(caseDir, 'flow_records.csv'), toCsv(flowHeader, flowRows));
await fs.writeFile(path.join(caseDir, 'case_manifest.json'), JSON.stringify({
  case_id: 'literature_transplant_gher_rsc',
  label: 'Literature-transplanted executable case',
  disclaimer: 'This is not raw data from the user field project. It contains published reported values converted into the workflow schema.',
  components: {
    energy_records: {
      rows: energyRows.length,
      source_doi: '10.1016/j.energy.2012.04.027',
      source_locator: 'Table 2 manuscript p.26',
      aggregation: 'mean of 90 surveyed gher farms, already per hectare',
      conversion: 'No numeric conversion; area_ha set to 1 to preserve MJ ha^-1.'
    },
    flow_records: {
      rows: flowRows.length,
      source_doi: '10.3390/agriculture14122133',
      source_locator: 'Section 2.1 Methods',
      aggregation: 'reported TR treatment management rate',
      conversion: '20 kg fertilizer plot^-1 x 0.15 N = 3 kg N per 0.02 ha = 150 kg N ha^-1.'
    }
  }
}, null, 2) + '\n');

console.log(`Built literature-transplant case: ${flowRows.length} material-flow and ${energyRows.length} energy-flow records.`);
