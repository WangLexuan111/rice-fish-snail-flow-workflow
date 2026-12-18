import fs from 'node:fs/promises';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const outDir = path.join(root, 'outputs', 'literature-transplant-case');

function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') {
        field += '"';
        i += 1;
      } else if (char === '"') {
        quoted = false;
      } else {
        field += char;
      }
    } else if (char === '"') {
      quoted = true;
    } else if (char === ',') {
      row.push(field);
      field = '';
    } else if (char === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else if (char !== '\r') {
      field += char;
    }
  }
  if (field || row.length) {
    row.push(field);
    rows.push(row);
  }
  const [header, ...data] = rows.filter((item) => item.some((value) => value !== ''));
  return data.map((values) => Object.fromEntries(header.map((key, index) => [key, values[index] ?? ''])));
}

const normalizedEnergy = parseCsv(await fs.readFile(path.join(outDir, 'energy_records_normalized.csv'), 'utf8'));
const balanceRows = parseCsv(await fs.readFile(path.join(outDir, 'material_balances.csv'), 'utf8'));

const sum = (rows, key) => rows.reduce((total, row) => total + Number(row[key]), 0);
const edibleItems = new Set(['Prawn', 'Fish', 'HYV rice']);
const energyGroups = [
  ...['prawn_fish', 'rice'].map((boundary) => {
    const rows = normalizedEnergy.filter((row) => row.boundary === boundary);
    return { label: boundary, rows };
  }),
  { label: 'gher_whole', rows: normalizedEnergy }
].map(({ label, rows }) => {
  const input = sum(rows.filter((row) => row.direction === 'input'), 'energy_MJ_per_ha');
  const output = sum(rows.filter((row) => row.direction === 'output'), 'energy_MJ_per_ha');
  const edibleOutput = sum(
    rows.filter((row) => row.direction === 'output' && edibleItems.has(row.item)),
    'energy_MJ_per_ha'
  );
  return {
    entity: label,
    input_MJ_per_ha: input,
    gross_output_MJ_per_ha: output,
    gross_eroi: output / input,
    edible_output_MJ_per_ha: edibleOutput,
    edible_only_eroi: edibleOutput / input,
    net_energy_MJ_per_ha: output - input,
    evidence_status: 'recomputed_from_published_table2_means'
  };
});

const energyMap = Object.fromEntries(energyGroups.map((row) => [row.entity, row]));
const material = balanceRows[0];
const materialInput = Number(material.inputs);
const materialOutput = Number(material.outputs);
const materialResidual = Number(material.residual);

const payload = {
  meta: {
    generated_at_utc: new Date().toISOString(),
    case_label: 'Literature-transplanted executable case',
    warning: 'Derived from published summary values converted into workflow schema. Not raw data from the user field trial.'
  },
  material_case: {
    source_doi: '10.3390/agriculture14122133',
    treatment: 'TR',
    boundary: material.boundary,
    substance: material.substance,
    inputs_kg_ha: materialInput,
    outputs_kg_ha: materialOutput,
    stock_change_kg_ha: Number(material.stock_change),
    residual_kg_ha: materialResidual,
    recovery_ratio: Number(material.total_recovery_ratio),
    status: 'partial_unclosed_balance',
    conclusion: '已报道的管理量提供 150 kg N ha^-1 肥料输入，但已提取来源中没有产品移除、实测损失或库存变化项。因此 150 kg N ha^-1 残差是账目缺口，不是 150 kg N ha^-1 污染或损失的证据。'
  },
  energy_case: {
    source_doi: '10.1016/j.energy.2012.04.027',
    entities: energyGroups,
    reported_table3_whole_eroi: 1.72,
    conclusion_gross: '按表 2 分项均值，水稻分项为能量净正（毛 EROI 10.61），对虾+鱼分项为能量净负（0.095）。整个案例为能量净正，毛 EROI 1.25，净能量 19,319.97 MJ ha^-1。',
    conclusion_boundary: '案例毛产出包括稻糠与秸秆。若只保留 Prawn、Fish 和 HYV rice 三个可食类别，整个案例 EROI 降至约 0.86；因此正负判断取决于是否将副产物计为能量产出。',
    conclusion_audit: '可执行案例没有复现论文头条 EROI 1.72，因为表 2 水稻分项投入比表 3 汇总少 810.47 MJ ha^-1。案例中的 1.25 是可审计重建值，不是对出版论文的宣称修正。',
    conclusions: [
      {
        id: 'CASE-E1',
        statement: `对虾+鱼分项毛 EROI 为 ${energyMap.prawn_fish.gross_eroi.toFixed(2)} 且净能量为负；水稻分项毛 EROI 为 ${energyMap.rice.gross_eroi.toFixed(2)} 且净能量为正。`,
        scope: '孟加拉国 gher 案例的表 2 论文均值分项。'
      },
      {
        id: 'CASE-E2',
        statement: `整个 gher 的毛 EROI 为 ${energyMap.gher_whole.gross_eroi.toFixed(2)}，净能量为 ${energyMap.gher_whole.net_energy_MJ_per_ha.toLocaleString('en-US', { maximumFractionDigits: 0 })} MJ ha^-1（尚未传播原始农场不确定性）。`,
        scope: '论文分项均值的算术结果；不是统计估计，也不是对论文的修正。'
      },
      {
        id: 'CASE-E3',
        statement: `只计算可食产出时，整个案例 EROI 降至 ${energyMap.gher_whole.edible_only_eroi.toFixed(2)}。`,
        scope: '边界敏感性：排除稻糠与秸秆。'
      },
      {
        id: 'CASE-M1',
        statement: 'TR 氮案例是未闭合的部分平衡；缺少产品输出、库存变化和去向测量时，150 kg N ha^-1 肥料输入不能改写成回收率、损失或污染结论。',
        scope: '稻—螺—小龙虾试验的管理率。'
      }
    ]
  }
};

await fs.writeFile(path.join(outDir, 'case_conclusions.json'), JSON.stringify(payload, null, 2) + '\n');
const flat = energyGroups.map((row) => ({
  entity: row.entity,
  input_MJ_per_ha: row.input_MJ_per_ha,
  gross_output_MJ_per_ha: row.gross_output_MJ_per_ha,
  gross_eroi: row.gross_eroi,
  edible_output_MJ_per_ha: row.edible_output_MJ_per_ha,
  edible_only_eroi: row.edible_only_eroi,
  net_energy_MJ_per_ha: row.net_energy_MJ_per_ha
}));
const header = Object.keys(flat[0]);
const csv = [header.join(','), ...flat.map((row) => header.map((key) => row[key]).join(','))].join('\n') + '\n';
await fs.writeFile(path.join(outDir, 'case_energy_summary.csv'), csv);
await fs.copyFile(path.join(outDir, 'case_conclusions.json'), path.join(root, 'docs', 'data', 'case_analysis.json'));

console.log(JSON.stringify(energyMap, null, 2));
console.log('Material residual:', materialResidual, 'kg N ha^-1');
