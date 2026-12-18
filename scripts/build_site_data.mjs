import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';

const root = path.resolve(import.meta.dirname, '..');
const dataDir = path.join(root, 'data');
const docsData = path.join(root, 'docs', 'data');

await fs.mkdir(docsData, { recursive: true });

const copies = [
  'project_status.json',
  'workflow_call_log.json',
  'literature_search_log.json'
];
for (const name of copies) {
  await fs.copyFile(path.join(dataDir, name), path.join(docsData, name));
}

const literatureInputs = [
  'literature_observations.csv',
  'literature_observations.json',
  'variable_dictionary.csv',
  'source_evidence.json',
  'README.md'
];
for (const name of literatureInputs) {
  await fs.copyFile(path.join(dataDir, 'literature_inputs', name), path.join(docsData, name));
}

const caseDir = path.join(dataDir, 'case_projects', 'literature_transplant');
const docsCaseDir = path.join(docsData, 'case_literature_transplant');
await fs.mkdir(docsCaseDir, { recursive: true });
for (const name of ['README.md', 'case_manifest.json', 'flow_records.csv', 'energy_records.csv']) {
  await fs.copyFile(path.join(caseDir, name), path.join(docsCaseDir, name));
}

const syntheticDir = path.join(dataDir, 'case_projects', 'synthetic_field');
const docsSyntheticDir = path.join(docsData, 'case_synthetic_field');
await fs.mkdir(docsSyntheticDir, { recursive: true });
for (const name of ['README.md', 'synthetic_generation_manifest.json', 'flow_records.csv', 'energy_records.csv']) {
  await fs.copyFile(path.join(syntheticDir, name), path.join(docsSyntheticDir, name));
}

const required = [
  'docs/index.html',
  'docs/assets/styles.css',
  'docs/assets/app.js',
  'docs/data/literature.json',
  'docs/data/literature_analysis.json',
  'docs/data/case_analysis.json',
  'docs/data/synthetic_case_analysis.json',
  'docs/data/case_literature_transplant/flow_records.csv',
  'docs/data/case_literature_transplant/energy_records.csv',
  'docs/data/case_synthetic_field/flow_records.csv',
  'docs/data/case_synthetic_field/energy_records.csv',
  'docs/data/literature_observations.csv',
  'docs/data/microeco_official.json',
  'docs/data/project_status.json',
  'docs/data/workflow_call_log.json',
  'docs/figures/microeco_shannon.png',
  'docs/figures/microeco_pcoa.png'
];
const manifest = {
  built_at_utc: new Date().toISOString(),
  files: {}
};
for (const relative of required) {
  const full = path.join(root, relative);
  const bytes = await fs.readFile(full);
  manifest.files[relative] = {
    bytes: bytes.length,
    sha256: crypto.createHash('sha256').update(bytes).digest('hex')
  };
}
await fs.writeFile(path.join(docsData, 'site_build.json'), JSON.stringify(manifest, null, 2) + '\n');
console.log(`Site data ready; ${required.length} required assets hashed.`);
