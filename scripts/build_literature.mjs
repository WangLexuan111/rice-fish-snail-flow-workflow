import fs from 'node:fs/promises';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const outDir = path.join(root, 'data');
const docsOutDir = path.join(root, 'docs', 'data');

const curated = [
  {
    key: 'liu2026microeco-protocol',
    doi: '10.1038/s41596-025-01239-4',
    citationYear: 2026,
    category: 'Microeco protocol',
    tier: '核心 protocol',
    note: 'Nature Protocols 配套完整代码与输入数据；本仓库以其所属官方仓库的 Rcode 为 API 依据。'
  },
  {
    key: 'liu2021microeco',
    doi: '10.1093/femsec/fiaa255',
    citationYear: 2021,
    category: 'Microeco protocol',
    tier: '核心论文',
    note: 'microeco 原始方法学论文，适合引用类与数据挖掘框架。'
  },
  {
    key: 'liu2026microeco2',
    doi: '10.1002/imt2.70132',
    category: 'Microeco protocol',
    tier: '核心论文',
    note: 'microeco 2 的当前软件论文；官方 README 将其列为软件引用。'
  },
  {
    key: 'xie2011mechanisms',
    doi: '10.1073/pnas.1111043108',
    category: 'Rice-fish',
    tier: '机制研究',
    note: '稻鱼共作可持续性的生态机制；适合界定“鱼类活动—养分/生物控制”机制假设。'
  },
  {
    key: 'hu2013nitrogen',
    doi: '10.1016/j.agee.2013.05.023',
    category: 'Rice-fish',
    tier: '养分平衡',
    note: '传统稻鱼共作的产量与氮损失；可对照氮输入、输出和环境损失的边界。'
  },
  {
    key: 'bangladesh2007nitrogen',
    doi: '10.1007/s10705-007-9106-6',
    category: 'Rice-fish',
    tier: '养分循环',
    note: '不同氮投入下稻鱼系统的氮循环，适合构建田面水、土壤和植株库。'
  },
  {
    key: 'china2008nitrogen-loss',
    doi: '10.1007/s11104-008-9597-1',
    category: 'Rice-fish',
    tier: '养分损失',
    note: '比较稻鸭与稻鱼的氮损失，适合选择损失项及采样时点。'
  },
  {
    key: 'ricefish2019intensification',
    doi: '10.1016/j.jclepro.2019.06.238',
    category: 'Rice-fish',
    tier: '生产与效率',
    note: '稻鱼共作的生态集约化；可用于连接产量、资源投入和环境表现。'
  },
  {
    key: 'ricefish2016yield',
    doi: '10.1038/srep28728',
    category: 'Rice-fish',
    tier: '产量证据',
    note: '稻鱼共作能否维持水稻产量；适合作为产量响应的证据对照。'
  },
  {
    key: 'riceturtlefish2019energy',
    doi: '10.1080/21683565.2018.1510870',
    category: 'Energy analogues',
    tier: '能量流近邻',
    note: '稻—龟—鱼系统的能量与经济评价；可借鉴能量投入分类，但不能冒充稻鱼参数。'
  },
  {
    key: 'gher2012energy',
    doi: '10.1016/j.energy.2012.04.027',
    category: 'Energy analogues',
    tier: '能量流近邻',
    note: '稻—虾—鱼 gher 系统的能量生产力与效率；可用于 EROI 分母边界比较。'
  },
  {
    key: 'ricefish2008methane',
    doi: '10.1016/j.agee.2008.09.003',
    category: 'Rice-fish',
    tier: '气体损失',
    note: '雨养稻鱼系统的 CH4 与 N2O 通量；适合作为气态输出项的方法参考。'
  },
  {
    key: 'ricefish2013methane',
    doi: '10.1016/j.agee.2013.05.015',
    category: 'Rice-fish',
    tier: '气体损失',
    note: '鱼种对 CH4/N2O 及土壤 C、N 库的影响；强调鱼种与边界差异。'
  },
  {
    key: 'ricefish2025review',
    doi: '10.1155/are/4029275',
    category: 'Rice-fish',
    tier: '综合证据',
    note: '稻鱼系统的系统综述与 meta 分析；用于提炼可比较的响应指标与研究缺口。'
  },
  {
    key: 'ricefish2006review',
    doi: '10.1016/j.aquaculture.2006.05.059',
    category: 'Rice-fish',
    tier: '系统综述',
    note: '中国稻鱼系统综述；适合界定模式、区域差异和管理变量。'
  },
  {
    key: 'ricefish2016nutrient-removal',
    doi: '10.1016/j.ecoleng.2016.06.002',
    category: 'Rice-fish',
    tier: '养分收支',
    note: '养殖塘稻鱼共作的养分去除与经济收益；适合界定水体养分去除项。'
  },
  {
    key: 'ricefish2024phosphorus-stoten',
    doi: '10.1016/j.scitotenv.2024.171642',
    category: 'Rice-fish',
    tier: '磷循环与微生物',
    note: '不施磷条件下稻鱼共作与氨氧化微生物；连接磷管理、氮有效性与微生物机制。'
  },
  {
    key: 'ricefish2024phosphorus-pedosphere',
    doi: '10.1016/j.pedsph.2024.06.002',
    category: 'Rice-fish',
    tier: '磷循环与微生物',
    note: '稻鱼共作的磷组分与碱性磷酸单酯酶编码菌群；适合作为磷流—菌群联合分析依据。'
  },
  {
    key: 'cipangopaludina2014abundance',
    doi: '10.1093/mollus/eyu054',
    category: 'Rice-snail',
    tier: '基础生态',
    note: '稻田环境因子与田螺丰度；适合设计螺密度、存活与环境协变量。'
  },
  {
    key: 'cipangopaludina2016arthropods',
    doi: '10.1007/s13355-016-0458-8',
    category: 'Rice-snail',
    tier: '生物控制',
    note: '田螺对稻田节肢动物丰度的影响；用于生物控制与能量传递假设。'
  },
  {
    key: 'cipangopaludina2017performance',
    doi: '10.1007/s13355-017-0539-3',
    category: 'Rice-snail',
    tier: '稻作表现',
    note: '温度和田螺对水稻表现的影响；提示温度与密度是必须记录的混杂变量。'
  },
  {
    key: 'ricesnail2022microbes',
    doi: '10.7717/peerj.13042',
    category: 'Rice-snail',
    tier: '微生物组',
    note: '成螺与幼螺肠道菌群组成和功能比较；可作为 microeco 螺相关样本的设计参照。'
  },
  {
    key: 'ricesnailcrayfish2024soil',
    doi: '10.3390/agriculture14122133',
    category: 'Rice-snail',
    tier: '复合模式',
    note: '稻—螺—小龙虾系统与土壤微生物群落；与稻螺并非同一处理，只能作近邻证据。'
  },
  {
    key: 'bellamya2026pomacea',
    doi: '10.3389/fmicb.2026.1744121',
    category: 'Rice-snail',
    tier: '微生物互作',
    note: '田螺通过肠道菌群变化缓解福寿螺影响；提示养殖螺与入侵螺须分开鉴定。'
  },
  {
    key: 'pomacea1994pest',
    doi: '10.1080/09670879409371882',
    category: 'Rice-snail',
    tier: '风险边界',
    note: '福寿螺是稻田重要入侵害螺；若项目养殖种为 Pomacea，经济与生态边界必须另列。'
  },
  {
    key: 'oenema2003nutrient-budgets',
    doi: '10.1016/s1161-0301(03)00067-4',
    category: 'Material-flow methods',
    tier: '养分收支 protocol 基础',
    note: '农业养分收支的方法、不确定性与政策含义；适合确定盈余项、损失项和边界。'
  },
  {
    key: 'brunner2004mfa-handbook',
    doi: '10.1201/9780203507209',
    category: 'Material-flow methods',
    tier: 'MFA 手册',
    note: '物质流分析的标准流程：系统定义、库存变化、流量图、质量守恒与不确定性。'
  },
  {
    key: 'brown2004emergy',
    doi: '10.1016/j.ecolmodel.2004.03.002',
    category: 'Energy-flow methods',
    tier: '能值理论',
    note: '能质、能值与转换率的理论基础；仅在有来源的 UEV 数据时启用能值核算。'
  },
  {
    key: 'brown2016emergy-renewables',
    doi: '10.1016/j.ecolmodel.2016.03.010',
    category: 'Energy-flow methods',
    tier: '能值参数',
    note: '全球可再生能源能值评估；提示 UEV 随基准与年份变化，必须版本化。'
  },
  {
    key: 'ulgiati1998monitoring',
    doi: '10.1016/s0304-3800(98)00016-7',
    category: 'Energy-flow methods',
    tier: '系统监测',
    note: '自然与人工生态系统可持续性的能量/能值监测框架；用于选择效率与负荷指标。'
  },
  {
    key: 'murphy2011eroi-protocol',
    doi: '10.3390/su3101888',
    category: 'Energy-flow methods',
    tier: 'EROI protocol',
    note: 'EROI 的初步标准化协议；分析中必须明确分子、分母、直接/间接投入与共产品分配。'
  },
  {
    key: 'nprot2025lca-protocol',
    doi: '10.1038/s41596-025-01206-z',
    category: 'LCA and standards',
    tier: '高水平 protocol',
    note: '系统评估生命周期环境与健康影响的 Nature Protocols 流程；适合扩展外部投入排放。'
  },
  {
    key: 'nprot2025recipe',
    doi: '10.1038/s41596-025-01207-y',
    category: 'LCA and standards',
    tier: '高水平 protocol',
    note: 'ReCiPe 中点/终点影响评价的 Nature Protocols 流程；适合 LCIA 方法版本控制。'
  },
  {
    key: 'prisma2021',
    doi: '10.1136/bmj.n71',
    category: 'LCA and standards',
    tier: '证据综合',
    note: 'PRISMA 2020 报告规范；本项目用其思想记录检索式、纳入标准与检索局限。'
  }
];

async function fetchWork(item) {
  const url = `https://api.openalex.org/works/https://doi.org/${item.doi}?mailto=codex@example.com`;
  let response;
  for (let attempt = 0; attempt < 5; attempt += 1) {
    response = await fetch(url, {
      headers: { 'User-Agent': 'codex-literature/1.0 (mailto:codex@example.com)' }
    });
    if (response.ok) break;
    if (![429, 500, 502, 503, 504].includes(response.status) || attempt === 4) {
      throw new Error(`${response.status} ${item.doi}`);
    }
    await new Promise((resolve) => setTimeout(resolve, 1500 * (attempt + 1)));
  }
  const work = await response.json();
  return {
    ...item,
    title: work.display_name,
    year: item.citationYear ?? work.publication_year,
    openalex_year: work.publication_year,
    venue: work.primary_location?.source?.display_name || '',
    authors: (work.authorships || []).map((x) => x.author.display_name).join('; '),
    cited_by_openalex: work.cited_by_count,
    openalex_id: work.id,
    doi_url: `https://doi.org/${item.doi}`
  };
}

const results = [];
for (let i = 0; i < curated.length; i += 1) {
  results.push(await fetchWork(curated[i]));
  console.log(`FETCHED ${results.length}/${curated.length}`);
  await new Promise((resolve) => setTimeout(resolve, 220));
}

const header = [
  'key', 'category', 'tier', 'year', 'openalex_year', 'title', 'authors', 'venue',
  'doi', 'doi_url', 'cited_by_openalex', 'openalex_id', 'note'
];
const csvEscape = (value) => `"${String(value ?? '').replaceAll('"', '""')}"`;
const csv = [
  header.join(','),
  ...results.map((row) => header.map((key) => csvEscape(row[key])).join(','))
].join('\n');

await fs.mkdir(outDir, { recursive: true });
await fs.mkdir(docsOutDir, { recursive: true });
for (const targetDir of [outDir, docsOutDir]) {
  await fs.writeFile(path.join(targetDir, 'literature.json'), JSON.stringify(results, null, 2) + '\n');
  await fs.writeFile(path.join(targetDir, 'literature.csv'), csv + '\n');
}
console.log(`WROTE ${results.length} entries`);
