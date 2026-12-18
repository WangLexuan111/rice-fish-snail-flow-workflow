# 稻鱼与稻螺物质—能量流分析工作流

在线报告与交互图：<https://wanglexuan111.github.io/rice-fish-snail-flow-workflow/>

本仓库保存一个可审计的田间尺度分析工作流，覆盖：

- 稻鱼/稻螺系统的物质流、氮磷收支、内部循环与库存变化；
- 能量载体、净能量和边界明确的 EROI；
- `microeco` 微生物组预处理、α/β 多样性和关联网络接口；
- 34 条经 DOI/OpenAlex 元数据核验的文献与软件文档；
- 从 7 篇文献的正文、表格和补充材料录入的 238 条可追溯数值及其再分析；
- 自建 Codex SKILL、分析脚本、空白字段模板、官方示例验证和调用记录。

## 当前数据状态

创建本仓库时，当前工作区和允许检索的 `Documents/Codex` 数据文件中没有发现本项目的流量、能量或测序原始表。因此：

1. 不对稻鱼/稻螺地块报告氮磷平衡、养分回收率、EROI 或处理效应；
2. 分析脚本在输入缺失或模板只有表头时拒绝生成结果；
3. 页面中的统计图明确来自 R 包 `microeco` 随包官方示例，只用于软件验证；
4. `data/literature_search_log.json` 记录检索式与原始命中数；这是定向检索，不是完整系统综述。

## 文献数据录入与再分析

用户明确要求输入文献中出现的数值后，新增 `data/literature_inputs/`：

- 238 条长表记录、7 篇研究、DOI、表号/摘要位置、单位、均值、SD/SE、`n`、显著性字母和质量标记；
- 只转录文字或表格明确给出的数字，没有从图估数；
- `scripts/analyze_literature_inputs.R` 重新计算能效比、处理均值差、阈值关系与探索性物种相关，输出在 `outputs/literature-analysis/`。

主要发现：

1. 两篇能量论文共 5 个报道能效比均不能由同表输入与输出精确复现。Rahman & Barmon 表 2 水稻分项输入合计 8,491.08 MJ ha⁻¹，比表 3 报道值低 810.47；按分项重算整个 gher 的 EROI 为 1.25，而表 3 报道 1.72。原始值和审计差异均保留。
2. Wu et al. 稻—螺—小龙虾系统中，R-S-C 相对传统施肥稻作 TR 的原文显著差异包括 MBC +113.6%、MBC/MBP +306.7%、过氧化物酶 +316.7%、速效磷 -89.1%、速效钾 -71.5% 与 PLFA α 多样性下降；该研究每组仅 3 个地块，且系统包含小龙虾，不能外推为纯稻螺因果效应。
3. Hu et al. 五种强化稻鱼模式的报道产量均值约为各自水稻不减产阈值的 46.1%-85.5%，但仍有 15%-36% 的农场出现稻谷减产，说明阈值模型不是保证线。
4. 2025 综述的 7 个可用物种汇总值中，鱼密度与终末体重或稻谷产量没有显著探索性单调相关；极端密度按印刷值保留并从敏感性相关中排除。

网页 [“文献数据再分析”](https://wanglexuan111.github.io/rice-fish-snail-flow-workflow/#literature-data) 已加入可交互的能量审计、土壤/微生物效应与稻鱼生长图。

## 文献移植的可执行案例项目

为让项目流量脚本产生具体数值结论，`data/case_projects/literature_transplant/` 将已核验文献值转换为标准输入，并明确标为“文献移植案例，非用户田块原始数据”：

- `flow_records.csv`：1 条 TR 氮输入记录。Wu et al. 报道 10×20 m 小区施 20 kg 复合肥、N 含量 15%，即 3 kg N/0.02 ha = 150 kg N ha⁻¹；
- `energy_records.csv`：Rahman & Barmon 表 2 的 28 条 gher 输入/产出均值，`n=90`；
- 已实际运行 SKILL 的 `analyze_flows.R`，输出在 `outputs/literature-transplant-case/`。

案例结论：

1. 对虾+鱼分项毛 EROI 为 0.095、净能量 -62,310.04 MJ ha⁻¹；水稻分项毛 EROI 为 10.61、净能量 81,630.01 MJ ha⁻¹。水稻能量盈余抵消了养殖分项亏损。
2. 整个 gher 按表 2 分项的毛 EROI 为 1.25、净能量 19,319.97 MJ ha⁻¹。该值来自可审计分项加总，不替代论文冲突的 1.72 头条值。
3. 若只计 Prawn、Fish 和 HYV rice 三个可食产出，整个系统 EROI 降为 0.86；是否计稻糠和秸秆会改变正负判断。
4. TR 氮案例的 150 kg N ha⁻¹ 只是已录入输入；输出、库存变化和去向量未录入，因此残差 150 是“账目未闭合”，不能推断为 150 kg N ha⁻¹ 环境损失或污染。

交互结论见网页 [“可执行案例项目”](https://wanglexuan111.github.io/rice-fish-snail-flow-workflow/#case-project)。

## 合成演示田块

按用户明确要求，仓库还保留一个**故意合成、明确标注且不得用于科研决策**的虚拟田块试验：`data/case_projects/synthetic_field/`。

- 稻鱼与稻螺各 3 个 0.1-ha 虚拟小区；
- 120 条 N/P 输入、输出、损失、库存变化与内部循环记录；
- 48 条能量记录；
- 由 `scripts/generate_synthetic_field.mjs` 可重复生成，清单记录“全部数值为合成演示”。

标准工作流实际运行得到的演示结论包括：合成稻鱼 N/P 残差分别比稻螺高 23.8 kg N ha⁻¹ 与 6.2 kg P ha⁻¹（n=3，探索性 Wilcoxon p=0.081）；合成稻螺毛 EROI 较高（9.47 vs 8.78），但稻鱼净能量较高（102,493 vs 97,117 MJ ha⁻¹）。这些差异来自生成器设定，不是田块发现。网页 [“合成田块”](https://wanglexuan111.github.io/rice-fish-snail-flow-workflow/#synthetic-field) 以斜纹警示区、`SYNTHETIC` 标签和非经验效力结论展示。

## microeco 官方示例实测

环境为 R 4.6.2、CRAN `microeco` 2.5.0。官方 `dataset` 有 90 个样本、404 个特征、三组各 30 个样本，且每样本已为 1000 reads。

- α 多样性 Kruskal–Wallis 检验后，各项 BH 校正 p 值均大于 0.05；最小校正 p 为 0.434。
- Bray–Curtis PCoA 前两轴解释 15.8% 和 12.3%；ANOSIM R = 0.643，p = 0.001（999 次置换）。
- 官方 Pearson 相关网络示例经官方过滤与阈值产生 319 个节点、1070 条边、20 个模块；这是统计关联，不是物质流。

这些数字属于官方示例数据，不属于本项目田间试验。

## 目录

```text
docs/                                  GitHub Pages 网站与交互数据
data/literature.json|csv               完整文献元数据与用途说明
data/literature_inputs/                 从论文表格录入的长表数据与来源哈希
data/templates/                        空白数据模板，无虚构观测
reports/analysis_report.md             可复现分析报告
scripts/run_official_microeco_example.R 官方示例实测
scripts/build_literature.mjs           从 DOI/OpenAlex 重建文献表
skills/rice-fish-snail-flows/          自建 SKILL、参考与脚本
docs/upstream/MICROECO_PROVENANCE.md   官方克隆与提交记录
```

## 运行

### 1. 项目物质与能量数据

将实测数据保存为 `data/raw/flow_records.csv` 和/或 `data/raw/energy_records.csv`，字段参照 `data/templates/`。

```powershell
Rscript skills/rice-fish-snail-flows/scripts/analyze_flows.R `
  --flows data/raw/flow_records.csv `
  --energy data/raw/energy_records.csv `
  --out outputs/flow-analysis
```

脚本输出逐行归一化记录、地块平衡、组摘要、探索性组间差异、EROI 和含输入 MD5 的运行清单。

### 2. 项目 microeco 数据

将丰度表、样本表和分类表保存到 `data/raw/`，提供根据测序深度与设计确定的 `--depth`。

```powershell
Rscript skills/rice-fish-snail-flows/scripts/microeco_pipeline.R `
  --otu data/raw/otu_table.csv `
  --sample data/raw/sample_table.csv `
  --tax data/raw/taxonomy_table.csv `
  --group Group --depth 10000 `
  --out outputs/microeco-analysis
```

`10000` 是语法示例，不是默认科学参数。相关性网络需显式加 `--network`。

### 3. 重建本页

```powershell
node scripts/build_literature.mjs
node scripts/build_literature_inputs.mjs
Rscript scripts/analyze_literature_inputs.R
node scripts/build_site_data.mjs
```

官方示例脚本：

```powershell
Rscript scripts/run_official_microeco_example.R
```

## SKILL

入口为 [`skills/rice-fish-snail-flows/SKILL.md`](skills/rice-fish-snail-flows/SKILL.md)。它固定了边界、守恒、单位、统计独立单元、证据等级、小样本和 microeco 官方 API 约束，并已通过 `skill-creator` 的 `quick_validate.py`。

## 文献与软件

- `microeco` 教程：<https://chiliubio.github.io/microeco_tutorial/>
- Nature Protocols 工作流代码：<https://github.com/ChiLiubio/microeco_protocol_v1>
- MFA：Brunner & Rechberger，<https://doi.org/10.1201/9780203507209>
- 养分收支不确定性：Oenema et al.，<https://doi.org/10.1016/s1161-0301(03)00067-4>
- EROI 协议：Murphy et al.，<https://doi.org/10.3390/su3101888>
- 2025 Nature Protocols 生命周期评价流程：<https://doi.org/10.1038/s41596-025-01206-z>
- 完整清单见 [`data/literature.csv`](data/literature.csv) 和网页“文献与标准”部分。

## 上游文档本地克隆

教程、包源码、系统 protocol、network protocol 和 `meconetcomp` 已以浅克隆固定在本地 `work/upstream-*`；提交号、文件索引和重建命令见 [`docs/upstream/MICROECO_PROVENANCE.md`](docs/upstream/MICROECO_PROVENANCE.md)。大型上游图片和测试资产不重复提交到本仓库。
