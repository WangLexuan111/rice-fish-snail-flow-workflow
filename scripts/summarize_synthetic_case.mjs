import fs from 'node:fs/promises';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const outDir = path.join(root, 'outputs', 'synthetic-field-case');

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

const materialSummary = parseCsv(await fs.readFile(path.join(outDir, 'material_balance_summary.csv'), 'utf8'));
const comparisons = parseCsv(await fs.readFile(path.join(outDir, 'mode_comparisons_exploratory.csv'), 'utf8'));
const energyPlots = parseCsv(await fs.readFile(path.join(outDir, 'energy_eroi.csv'), 'utf8'));

const material = materialSummary.map((row) => ({
  mode: row.mode,
  substance: row.substance,
  unit: row.unit,
  n: Number(row.n),
  mean_residual: Number(row.mean),
  sd_residual: Number(row.sd),
  min_residual: Number(row.min),
  max_residual: Number(row.max)
}));
const comparison = comparisons.map((row) => ({
  substance: row.substance,
  unit: row.substance === 'N' ? 'kg N ha^-1' : 'kg P ha^-1',
  reference_mode: row.reference_mode,
  comparison_mode: row.comparison_mode,
  mean_difference: Number(row.mean_difference),
  p_value_wilcox_normal_approx: Number(row.p_value_wilcox),
  p_adjust_bh: Number(row.p_adjust_bh),
  caution: 'n=3 per synthetic mode; exploratory normal-approximation Wilcoxon result.'
}));

const mean = (values) => values.reduce((sum, value) => sum + value, 0) / values.length;
const sd = (values) => {
  const average = mean(values);
  return Math.sqrt(values.reduce((sum, value) => sum + (value - average) ** 2, 0) / (values.length - 1));
};
const energy = ['rice-fish', 'rice-snail'].map((mode) => {
  const rows = energyPlots.filter((row) => row.mode === mode);
  const inputs = rows.map((row) => Number(row.input_MJ_per_ha));
  const outputs = rows.map((row) => Number(row.gross_output_MJ_per_ha));
  const nets = rows.map((row) => Number(row.net_energy_MJ_per_ha));
  const erois = rows.map((row) => Number(row.eroi_gross));
  return {
    mode,
    n: rows.length,
    input_mean_MJ_per_ha: mean(inputs),
    output_mean_MJ_per_ha: mean(outputs),
    net_mean_MJ_per_ha: mean(nets),
    net_sd_MJ_per_ha: sd(nets),
    eroi_mean: mean(erois),
    eroi_sd: sd(erois),
    eroi_min: Math.min(...erois),
    eroi_max: Math.max(...erois)
  };
});
const fishEnergy = energy.find((row) => row.mode === 'rice-fish');
const snailEnergy = energy.find((row) => row.mode === 'rice-snail');
const nComparison = comparison.find((row) => row.substance === 'N');
const pComparison = comparison.find((row) => row.substance === 'P');

const conclusions = [
  {
    id: 'SYN-N1',
    statement: `合成稻鱼模式的 N 会计残差均值为 ${material.find((x) => x.mode === 'rice-fish' && x.substance === 'N').mean_residual.toFixed(1)} kg N ha^-1，稻螺为 ${material.find((x) => x.mode === 'rice-snail' && x.substance === 'N').mean_residual.toFixed(1)} kg N ha^-1；差值 ${nComparison.mean_difference.toFixed(1)}，探索性 Wilcoxon 正态近似 p=${nComparison.p_value_wilcox_normal_approx.toFixed(3)}。`,
    scope: '仅描述生成器设定的合成模式差异，n=3；不是田间证据。'
  },
  {
    id: 'SYN-P1',
    statement: `合成稻鱼模式的 P 残差均值为 ${material.find((x) => x.mode === 'rice-fish' && x.substance === 'P').mean_residual.toFixed(1)} kg P ha^-1，稻螺为 ${material.find((x) => x.mode === 'rice-snail' && x.substance === 'P').mean_residual.toFixed(1)} kg P ha^-1；差值 ${pComparison.mean_difference.toFixed(1)}，p=${pComparison.p_value_wilcox_normal_approx.toFixed(3)}。`,
    scope: '合成生成值；残差仍混合库存与未测过程，不是损失测量。'
  },
  {
    id: 'SYN-E1',
    statement: `合成稻螺模式毛 EROI 均值 ${snailEnergy.eroi_mean.toFixed(2)}，高于稻鱼的 ${fishEnergy.eroi_mean.toFixed(2)}；但稻鱼净能量 ${fishEnergy.net_mean_MJ_per_ha.toFixed(0)} MJ ha^-1 高于稻螺的 ${snailEnergy.net_mean_MJ_per_ha.toFixed(0)}。`,
    scope: '生成器数值的算术结果；效率与绝对净能量结论不同。'
  },
  {
    id: 'SYN-B0',
    statement: '所有模式差异均来自人为设定的合成基线，仅用于演示数据导入、平衡、统计和可视化流程；不可作为真实稻鱼/稻螺产量、环境或推广结论。',
    scope: '数据真实性边界。'
  }
];

const payload = {
  meta: {
    generated_at_utc: new Date().toISOString(),
    label: 'SYNTHETIC FIELD DEMONSTRATION',
    warning: 'Every observation is synthetic. Not a real field experiment.',
    design: { modes: ['rice-fish', 'rice-snail'], plots_per_mode: 3, area_ha: 0.1 }
  },
  material_summary: material,
  material_comparisons: comparison,
  energy_summary: energy,
  conclusions
};

await fs.writeFile(path.join(outDir, 'synthetic_case_conclusions.json'), JSON.stringify(payload, null, 2) + '\n');
await fs.copyFile(path.join(outDir, 'synthetic_case_conclusions.json'), path.join(root, 'docs', 'data', 'synthetic_case_analysis.json'));
console.log(JSON.stringify(payload, null, 2));
