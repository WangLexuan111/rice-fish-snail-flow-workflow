import fs from 'node:fs/promises';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const errors = [];
const readJson = async (relative) => JSON.parse(await fs.readFile(path.join(root, relative), 'utf8'));
const assert = (condition, message) => {
  if (!condition) errors.push(message);
};

const literature = await readJson('data/literature.json');
const siteLiterature = await readJson('docs/data/literature.json');
const micro = await readJson('docs/data/microeco_official.json');
const status = await readJson('data/project_status.json');
const litAnalysis = await readJson('docs/data/literature_analysis.json');
const caseAnalysis = await readJson('docs/data/case_analysis.json');
const syntheticAnalysis = await readJson('docs/data/synthetic_case_analysis.json');

assert(literature.length === 34, `Expected 34 literature records, got ${literature.length}`);
assert(siteLiterature.length === literature.length, 'Site literature count differs from source');
assert(literature.every((item) => item.doi && item.doi_url.startsWith('https://doi.org/')), 'A literature record lacks DOI metadata');
assert(micro.meta.warning.includes('not rice-fish'), 'Official example warning is missing');
assert(micro.meta.samples_after === 90, 'Official example sample count is not 90');
assert(micro.alpha.length === 810, `Expected 810 alpha rows, got ${micro.alpha.length}`);
assert(micro.pcoa.length === 90, `Expected 90 PCoA rows, got ${micro.pcoa.length}`);
assert(micro.network.nodes.length === 319, `Expected 319 network nodes, got ${micro.network.nodes.length}`);
assert(micro.network.edges.length === 1070, `Expected 1070 network edges, got ${micro.network.edges.length}`);
assert(status.project_raw_data_found === false, 'Project data status unexpectedly changed; review the report before publishing');
assert(litAnalysis.meta.rows === 238, `Expected 238 literature-derived rows, got ${litAnalysis.meta.rows}`);
assert(litAnalysis.meta.studies === 7, `Expected 7 literature-derived studies, got ${litAnalysis.meta.studies}`);
assert(litAnalysis.gher_energy_audit.length === 3, 'Expected three gher energy audit entities');
assert(litAnalysis.rtf_energy_audit.length === 2, 'Expected two RTF/RM energy audit rows');
assert(
  litAnalysis.gher_energy_audit.every((row) => row.reported_ratio_rounding_consistent === false),
  'Unexpected gher energy ratio audit result'
);
assert(caseAnalysis.material_case.inputs_kg_ha === 150, 'Case material input is not 150 kg N/ha');
assert(caseAnalysis.material_case.status === 'partial_unclosed_balance', 'Case material balance status changed');
const caseWhole = caseAnalysis.energy_case.entities.find((row) => row.entity === 'gher_whole');
assert(Math.abs(caseWhole.gross_eroi - 1.24976481090176) < 1e-9, 'Case whole gross EROI changed');
assert(caseAnalysis.energy_case.conclusions.length === 4, 'Case conclusion count changed');
assert(syntheticAnalysis.meta.label === 'SYNTHETIC FIELD DEMONSTRATION', 'Synthetic label missing');
assert(syntheticAnalysis.meta.warning.includes('synthetic'), 'Synthetic warning missing');
assert(syntheticAnalysis.material_summary.length === 4, 'Synthetic material summary count changed');
assert(syntheticAnalysis.energy_summary.length === 2, 'Synthetic energy summary count changed');
assert(syntheticAnalysis.conclusions.length === 4, 'Synthetic conclusion count changed');

for (const template of ['flow_records.csv', 'energy_records.csv', 'sample_table.csv', 'taxonomy_table.csv', 'otu_table.csv']) {
  const text = await fs.readFile(path.join(root, 'data', 'templates', template), 'utf8');
  const lines = text.trim().split(/\r?\n/);
  assert(lines.length === 1, `Template ${template} is not header-only`);
}

const skill = await fs.readFile(path.join(root, 'skills', 'rice-fish-snail-flows', 'SKILL.md'), 'utf8');
assert(skill.includes('name: rice-fish-snail-flows'), 'Skill frontmatter name missing');
assert(!skill.includes('TODO'), 'Skill still contains TODO');

const html = await fs.readFile(path.join(root, 'docs', 'index.html'), 'utf8');
const localReferences = [...html.matchAll(/(?:href|src)="([^"]+)"/g)]
  .map((match) => match[1])
  .filter((value) => !/^(https?:|#|mailto:|data:)/.test(value));
for (const reference of localReferences) {
  const clean = reference.split('#')[0].split('?')[0];
  try {
    await fs.access(path.resolve(root, 'docs', clean));
  } catch {
    errors.push(`Broken local reference in docs/index.html: ${reference}`);
  }
}

const js = await fs.readFile(path.join(root, 'docs', 'assets', 'app.js'), 'utf8');
for (const dataFile of ['data/literature.json', 'data/microeco_official.json', 'data/project_status.json']) {
  assert(js.includes(dataFile), `app.js does not reference ${dataFile}`);
  try {
    await fs.access(path.join(root, 'docs', dataFile));
  } catch {
    errors.push(`Missing site data file: ${dataFile}`);
  }
}

if (errors.length) {
  console.error(errors.map((error) => `FAIL: ${error}`).join('\n'));
  process.exit(1);
}
console.log('Repository verification passed.');
console.log(`Literature=${literature.length}, alphaRows=${micro.alpha.length}, pcoaRows=${micro.pcoa.length}, nodes=${micro.network.nodes.length}, edges=${micro.network.edges.length}`);
