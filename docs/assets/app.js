(() => {
  "use strict";

  const GITHUB_BASE = "https://github.com/WangLexuan111/rice-fish-snail-flow-workflow/blob/main";
  const SVG_NS = "http://www.w3.org/2000/svg";
  const GROUP_COLORS = ["var(--teal)", "var(--rust)", "var(--blue)"];
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const fmt = new Intl.NumberFormat("zh-CN", { maximumFractionDigits: 2 });

  const state = {
    literature: [],
    literatureCategory: "全部",
    literatureQuery: "",
    micro: null,
    litAnalysis: null,
    caseAnalysis: null,
    syntheticAnalysis: null,
    caseTab: "energy",
    litTab: "energy",
    soilReference: "TR",
    soilDomain: "all",
    activeTab: "alpha",
    alphaMetric: "Shannon",
    alphaGroups: new Set(),
    betaGroups: new Set(),
    networkModule: "all"
  };

  function svgEl(tag, attrs = {}, text = null) {
    const element = document.createElementNS(SVG_NS, tag);
    for (const [key, value] of Object.entries(attrs)) {
      if (value !== null && value !== undefined) element.setAttribute(key, String(value));
    }
    if (text !== null) element.textContent = text;
    return element;
  }

  function clearElement(element) {
    while (element.firstChild) element.removeChild(element.firstChild);
  }

  function create(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  }

  function quantile(sorted, probability) {
    if (!sorted.length) return NaN;
    const index = (sorted.length - 1) * probability;
    const lower = Math.floor(index);
    const upper = Math.ceil(index);
    if (lower === upper) return sorted[lower];
    return sorted[lower] * (upper - index) + sorted[upper] * (index - lower);
  }

  function linearScale(domain, range) {
    const [d0, d1] = domain;
    const [r0, r1] = range;
    const span = d1 - d0 || 1;
    const map = (value) => r0 + ((value - d0) / span) * (r1 - r0);
    map.domain = domain;
    map.range = range;
    return map;
  }

  function paddedExtent(values, padding = 0.08) {
    const min = Math.min(...values);
    const max = Math.max(...values);
    const span = max - min || Math.abs(max) || 1;
    return [min - span * padding, max + span * padding];
  }

  async function fetchJson(path) {
    const response = await fetch(path, { cache: "no-store" });
    if (!response.ok) throw new Error(`${response.status} ${path}`);
    return response.json();
  }

  function setupTheme() {
    const saved = localStorage.getItem("flow-theme");
    if (saved === "dark" || saved === "light") document.documentElement.dataset.theme = saved;
    $("#themeToggle").addEventListener("click", () => {
      const current = document.documentElement.dataset.theme ||
        (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
      const next = current === "dark" ? "light" : "dark";
      document.documentElement.dataset.theme = next;
      localStorage.setItem("flow-theme", next);
    });
  }

  const layerDefinitions = {
    N: {
      title: "氮流：输入、输出、库存变化",
      description: "跨边界输入包括肥料、饲料和灌溉带入的氮；输出包括籽粒、鱼/螺可食部分、秸秆移除及已测量的气体、径流和渗漏损失。",
      formula: "residual = inputs − outputs − stock_change",
      caveat: "残差不是单一损失。只有分别测到库存变化和损失项时，才能把残差归因给某个过程。",
      nodes: ["water", "soil", "rice", "animal"]
    },
    P: {
      title: "磷流：颗粒、溶解态与产品移除",
      description: "磷可随肥料、饲料和灌溉水进入，随稻谷、鱼/螺、秸秆、沉积物和径流输出。沉积物吸附、再悬浮和底泥累积需要单独记录。",
      formula: "P_surplus = P_inputs − P_products − P_byproducts",
      caveat: "盈余同时可能进入土壤库存、沉积物或水体损失，不能自动等同于环境污染。",
      nodes: ["water", "soil", "rice", "animal"]
    },
    energy: {
      title: "能量流：载体、用途与边界",
      description: "把柴油、电力、机械、饲料、劳动和间接投入分开；产品端区分可食部分、副产物与损失，并说明是否使用燃烧热值。",
      formula: "EROI = gross_useful_output / energy_input",
      caveat: "直接投入、直接+间接投入以及是否含基础设施是不同 EROI；数值不可脱离边界比较。",
      nodes: ["rice", "animal", "soil"]
    },
    microbe: {
      title: "微生物：机制层，不是自动的物质通道",
      description: "微生物群落可帮助解释氮转化、磷活化、肠道发酵或底栖过程，但样本必须通过田块、季节和处理与流量记录显式连接。",
      formula: "association ≠ measured_N_or_P_flux",
      caveat: "相关网络中的边不是氮、磷或能量转移。与流量的关联需考虑样本量、组成数据和混杂因素。",
      nodes: ["microbe", "water", "soil", "rice", "animal"]
    }
  };

  function setupLayerControls() {
    const buttons = $$("[data-layer]");
    const apply = (layer) => {
      const definition = layerDefinitions[layer];
      buttons.forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.layer === layer)));
      $("#layerTitle").textContent = definition.title;
      $("#layerDescription").textContent = definition.description;
      $("#layerFormula").textContent = definition.formula;
      $("#layerCaveat").textContent = definition.caveat;
      $$("[data-node]").forEach((node) => {
        node.classList.toggle("is-active", definition.nodes.includes(node.dataset.node));
      });
    };
    buttons.forEach((button) => button.addEventListener("click", () => apply(button.dataset.layer)));
    apply("N");
  }

  function renderLiteratureCategories() {
    const host = $("#literatureCategories");
    clearElement(host);
    const categories = ["全部", ...new Set(state.literature.map((item) => item.category))];
    categories.forEach((category) => {
      const button = create("button", "", category === "全部" ? "全部主题" : category);
      button.type = "button";
      button.dataset.category = category;
      button.setAttribute("aria-pressed", String(category === state.literatureCategory));
      button.addEventListener("click", () => {
        state.literatureCategory = category;
        $$("button", host).forEach((item) => {
          item.setAttribute("aria-pressed", String(item.dataset.category === category));
        });
        renderLiterature();
      });
      host.appendChild(button);
    });
  }

  function authorSummary(authors) {
    const names = authors.split(";").map((name) => name.trim()).filter(Boolean);
    if (names.length <= 3) return names.join("; ");
    return `${names.slice(0, 3).join("; ")}; 等 ${names.length} 人`;
  }

  function renderLiterature() {
    const host = $("#literatureGrid");
    const query = state.literatureQuery.trim().toLowerCase();
    const filtered = state.literature.filter((item) => {
      const categoryMatch = state.literatureCategory === "全部" || item.category === state.literatureCategory;
      const haystack = [item.title, item.authors, item.venue, item.tier, item.note, item.doi, item.key]
        .join(" ")
        .toLowerCase();
      return categoryMatch && (!query || haystack.includes(query));
    });
    clearElement(host);
    filtered.forEach((item) => {
      const card = create("article", "literature-card");
      card.appendChild(create("div", "literature-year", String(item.year || "")));
      const body = create("div");
      body.appendChild(create("h3", "", item.title));
      body.appendChild(create("p", "literature-meta", `${authorSummary(item.authors)} · ${item.venue}`));
      body.appendChild(create("p", "literature-note-text", item.note));
      const links = create("div", "literature-links");
      links.appendChild(create("span", "tier-label", item.tier));
      const doi = create("a", "", `DOI ${item.doi}`);
      doi.href = item.doi_url;
      doi.target = "_blank";
      doi.rel = "noopener";
      links.appendChild(doi);
      const cited = create("span", "", `OpenAlex 引用 ${fmt.format(item.cited_by_openalex || 0)}`);
      links.appendChild(cited);
      body.appendChild(links);
      card.appendChild(body);
      host.appendChild(card);
    });
    $("#literatureResultCount").textContent = `显示 ${filtered.length} / ${state.literature.length} 条；排序保留主题编排，引用数仅作辅助。`;
  }

  function populateAlphaControls() {
    const host = $("#alphaGroups");
    clearElement(host);
    Object.keys(state.micro.meta.groups).forEach((group) => {
      state.alphaGroups.add(group);
      const button = create("button", "", group);
      button.type = "button";
      button.setAttribute("aria-pressed", "true");
      button.addEventListener("click", () => {
        if (state.alphaGroups.has(group) && state.alphaGroups.size > 1) state.alphaGroups.delete(group);
        else state.alphaGroups.add(group);
        button.setAttribute("aria-pressed", String(state.alphaGroups.has(group)));
        drawAlpha();
      });
      host.appendChild(button);
    });
    $("#alphaMetric").addEventListener("change", (event) => {
      state.alphaMetric = event.target.value;
      drawAlpha();
      updateAlphaReadout();
    });
  }

  function chartFrame(host, height = 390) {
    clearElement(host);
    const width = Math.max(320, Math.floor(host.clientWidth || 720));
    const svg = svgEl("svg", {
      viewBox: `0 0 ${width} ${height}`,
      role: "img",
      "aria-labelledby": "chartTitle"
    });
    host.appendChild(svg);
    return { svg, width, height };
  }

  function drawAlpha() {
    const host = $("#alphaChart");
    const { svg, width, height } = chartFrame(host, 390);
    const margin = { left: 66, right: 22, top: 36, bottom: 52 };
    const innerWidth = width - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;
    const rows = state.micro.alpha.filter((row) => row.Measure === state.alphaMetric && state.alphaGroups.has(row.Group));
    const groups = Object.keys(state.micro.meta.groups).filter((group) => state.alphaGroups.has(group));
    if (!rows.length) return;
    const values = rows.map((row) => Number(row.Value));
    const yScale = linearScale(paddedExtent(values, 0.1), [margin.top + innerHeight, margin.top]);
    svg.appendChild(svgEl("title", { id: "chartTitle" }, `官方 microeco 示例 ${state.alphaMetric} 分组图`));

    for (let i = 0; i <= 4; i += 1) {
      const value = yScale.domain[0] + ((yScale.domain[1] - yScale.domain[0]) * i) / 4;
      const y = yScale(value);
      svg.appendChild(svgEl("line", {
        x1: margin.left, x2: margin.left + innerWidth, y1: y, y2: y, class: "grid-line"
      }));
      svg.appendChild(svgEl("text", {
        x: margin.left - 8, y: y + 4, "text-anchor": "end", class: "axis-label"
      }, fmt.format(value)));
    }
    svg.appendChild(svgEl("line", {
      x1: margin.left, x2: margin.left, y1: margin.top, y2: margin.top + innerHeight, class: "axis-line"
    }));
    svg.appendChild(svgEl("line", {
      x1: margin.left, x2: margin.left + innerWidth, y1: margin.top + innerHeight,
      y2: margin.top + innerHeight, class: "axis-line"
    }));
    svg.appendChild(svgEl("text", {
      x: 16, y: margin.top + innerHeight / 2, transform: `rotate(-90 16 ${margin.top + innerHeight / 2})`,
      "text-anchor": "middle", class: "axis-label"
    }, `${state.alphaMetric} index`));

    const band = innerWidth / groups.length;
    groups.forEach((group, groupIndex) => {
      const groupRows = rows.filter((row) => row.Group === group);
      const groupValues = groupRows.map((row) => Number(row.Value)).sort((a, b) => a - b);
      const center = margin.left + band * (groupIndex + 0.5);
      const color = GROUP_COLORS[Object.keys(state.micro.meta.groups).indexOf(group) % GROUP_COLORS.length];
      const q1 = quantile(groupValues, 0.25);
      const median = quantile(groupValues, 0.5);
      const q3 = quantile(groupValues, 0.75);
      const iqr = q3 - q1;
      const lowerWhisker = groupValues.find((value) => value >= q1 - 1.5 * iqr);
      const upperWhisker = [...groupValues].reverse().find((value) => value <= q3 + 1.5 * iqr);
      const boxWidth = Math.min(72, band * 0.5);

      svg.appendChild(svgEl("line", {
        x1: center, x2: center, y1: yScale(lowerWhisker), y2: yScale(upperWhisker),
        style: `stroke:${color};stroke-width:1.5`
      }));
      [lowerWhisker, upperWhisker].forEach((value) => {
        svg.appendChild(svgEl("line", {
          x1: center - boxWidth / 4, x2: center + boxWidth / 4, y1: yScale(value), y2: yScale(value),
          style: `stroke:${color};stroke-width:1.5`
        }));
      });
      svg.appendChild(svgEl("rect", {
        x: center - boxWidth / 2, y: yScale(q3), width: boxWidth, height: Math.max(1, yScale(q1) - yScale(q3)),
        rx: 3, style: `fill:var(--surface-2);stroke:${color};stroke-width:1.6`
      }));
      svg.appendChild(svgEl("line", {
        x1: center - boxWidth / 2, x2: center + boxWidth / 2, y1: yScale(median), y2: yScale(median),
        style: `stroke:${color};stroke-width:2.5`
      }));
      groupRows.forEach((row, index) => {
        const pattern = ((index % 9) - 4) / 4;
        const x = center + pattern * boxWidth * 0.34 + Math.sin(index * 2.4) * 5;
        const circle = svgEl("circle", {
          cx: x, cy: yScale(Number(row.Value)), r: 4.3, style: `fill:${color};opacity:.68`
        });
        circle.appendChild(svgEl("title", {}, `${row.Sample || row.SampleID} · ${group} · ${state.alphaMetric} ${fmt.format(Number(row.Value))}`));
        svg.appendChild(circle);
      });
      svg.appendChild(svgEl("text", {
        x: center, y: margin.top + innerHeight + 25, "text-anchor": "middle"
      }, group));
    });
  }

  function updateAlphaReadout() {
    const test = state.micro.alpha_test.find((row) => row.Measure === state.alphaMetric);
    $("#alphaReadoutTitle").textContent = `${state.alphaMetric} 指数的三组比较`;
    $("#alphaReadoutText").textContent = test
      ? `Kruskal–Wallis 原始 p = ${Number(test["P.unadj"]).toFixed(3)}，BH 校正 p = ${Number(test["P.adj"]).toFixed(3)}。校正后标签为 ${test.Significance}。`
      : "该指标没有可用的组间检验结果。";
    const host = $("#alphaTestTable");
    clearElement(host);
    const table = create("table");
    const thead = create("thead");
    const headRow = create("tr");
    ["指标", "原始 p", "BH p"].forEach((label) => headRow.appendChild(create("th", "", label)));
    thead.appendChild(headRow);
    table.appendChild(thead);
    const tbody = create("tbody");
    ["Observed", "Chao1", "Shannon", "Simpson"].forEach((metric) => {
      const row = state.micro.alpha_test.find((item) => item.Measure === metric);
      if (!row) return;
      const tr = create("tr");
      [metric, Number(row["P.unadj"]).toFixed(3), Number(row["P.adj"]).toFixed(3)]
        .forEach((value) => tr.appendChild(create("td", "", value)));
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);
    host.appendChild(table);
  }

  function populateBetaControls() {
    const host = $("#betaGroups");
    clearElement(host);
    Object.keys(state.micro.meta.groups).forEach((group) => {
      state.betaGroups.add(group);
      const button = create("button", "", group);
      button.type = "button";
      button.setAttribute("aria-pressed", "true");
      button.addEventListener("click", () => {
        if (state.betaGroups.has(group) && state.betaGroups.size > 1) state.betaGroups.delete(group);
        else state.betaGroups.add(group);
        button.setAttribute("aria-pressed", String(state.betaGroups.has(group)));
        drawBeta();
      });
      host.appendChild(button);
    });
  }

  function drawBeta() {
    const host = $("#pcoaChart");
    const { svg, width, height } = chartFrame(host, 430);
    const margin = { left: 68, right: 25, top: 28, bottom: 62 };
    const innerWidth = width - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;
    const rows = state.micro.pcoa.filter((row) => state.betaGroups.has(row.Group));
    if (!rows.length) return;
    const xScale = linearScale(paddedExtent(rows.map((row) => Number(row.PCo1)), 0.1), [margin.left, margin.left + innerWidth]);
    const yScale = linearScale(paddedExtent(rows.map((row) => Number(row.PCo2)), 0.1), [margin.top + innerHeight, margin.top]);
    svg.appendChild(svgEl("title", { id: "chartTitle" }, "官方 microeco 示例 Bray-Curtis PCoA 图"));

    for (let i = 0; i <= 4; i += 1) {
      const yValue = yScale.domain[0] + ((yScale.domain[1] - yScale.domain[0]) * i) / 4;
      const y = yScale(yValue);
      svg.appendChild(svgEl("line", { x1: margin.left, x2: margin.left + innerWidth, y1: y, y2: y, class: "grid-line" }));
      svg.appendChild(svgEl("text", { x: margin.left - 8, y: y + 4, "text-anchor": "end", class: "axis-label" }, fmt.format(yValue)));
      const xValue = xScale.domain[0] + ((xScale.domain[1] - xScale.domain[0]) * i) / 4;
      const x = xScale(xValue);
      svg.appendChild(svgEl("line", { x1: x, x2: x, y1: margin.top, y2: margin.top + innerHeight, class: "grid-line" }));
      svg.appendChild(svgEl("text", { x, y: margin.top + innerHeight + 22, "text-anchor": "middle", class: "axis-label" }, fmt.format(xValue)));
    }
    svg.appendChild(svgEl("line", {
      x1: margin.left, x2: margin.left, y1: margin.top, y2: margin.top + innerHeight, class: "axis-line"
    }));
    svg.appendChild(svgEl("line", {
      x1: margin.left, x2: margin.left + innerWidth, y1: margin.top + innerHeight,
      y2: margin.top + innerHeight, class: "axis-line"
    }));
    const eig = state.micro.eigenvalues;
    svg.appendChild(svgEl("text", {
      x: margin.left + innerWidth / 2, y: height - 12, "text-anchor": "middle", class: "axis-label"
    }, `PCo1 (${(Number(eig[0].proportion) * 100).toFixed(1)}%)`));
    svg.appendChild(svgEl("text", {
      x: 18, y: margin.top + innerHeight / 2, transform: `rotate(-90 18 ${margin.top + innerHeight / 2})`,
      "text-anchor": "middle", class: "axis-label"
    }, `PCo2 (${(Number(eig[1].proportion) * 100).toFixed(1)}%)`));

    const groupOrder = Object.keys(state.micro.meta.groups);
    const visibleGroups = groupOrder.filter((group) => state.betaGroups.has(group));
    visibleGroups.forEach((group) => {
      const groupRows = rows.filter((row) => row.Group === group);
      const color = GROUP_COLORS[groupOrder.indexOf(group) % GROUP_COLORS.length];
      const meanX = groupRows.reduce((sum, row) => sum + Number(row.PCo1), 0) / groupRows.length;
      const meanY = groupRows.reduce((sum, row) => sum + Number(row.PCo2), 0) / groupRows.length;
      svg.appendChild(svgEl("line", {
        x1: xScale(meanX) - 7, x2: xScale(meanX) + 7, y1: yScale(meanY), y2: yScale(meanY),
        style: `stroke:${color};stroke-width:1.6`
      }));
      svg.appendChild(svgEl("line", {
        x1: xScale(meanX), x2: xScale(meanX), y1: yScale(meanY) - 7, y2: yScale(meanY) + 7,
        style: `stroke:${color};stroke-width:1.6`
      }));
      groupRows.forEach((row) => {
        const circle = svgEl("circle", {
          cx: xScale(Number(row.PCo1)), cy: yScale(Number(row.PCo2)), r: 4.7,
          style: `fill:${color};opacity:.68;stroke:var(--surface);stroke-width:1`
        });
        circle.appendChild(svgEl("title", {}, `${row.Sample || row.SampleID} · ${group} · PCo1 ${Number(row.PCo1).toFixed(3)} · PCo2 ${Number(row.PCo2).toFixed(3)}`));
        svg.appendChild(circle);
      });
    });
  }

  function moduleNumber(module) {
    const match = String(module).match(/(\d+)/);
    return match ? Number(match[1]) : 0;
  }

  function moduleColor(module) {
    const hue = (moduleNumber(module) * 47 + 165) % 360;
    return `hsl(${hue} 50% 48%)`;
  }

  function populateNetworkSelect() {
    const select = $("#networkModule");
    const counts = new Map();
    state.micro.network.nodes.forEach((node) => counts.set(node.module, (counts.get(node.module) || 0) + 1));
    [...counts.entries()]
      .sort((a, b) => moduleNumber(a[0]) - moduleNumber(b[0]))
      .forEach(([module, count]) => {
        const option = document.createElement("option");
        option.value = module;
        option.textContent = `${module} · ${count} 节点`;
        select.appendChild(option);
      });
    select.addEventListener("change", () => {
      state.networkModule = select.value;
      drawNetwork();
      updateNetworkReadout();
    });
  }

  function updateNetworkInfo(node) {
    if (!node) return;
    const genus = String(node.Genus || "").replace(/^g__/, "") || "未分类";
    const phylum = String(node.Phylum || "").replace(/^p__/, "") || "未分类";
    $("#networkInfo").textContent = `${node.name} · ${node.module} · 度 ${node.degree} · ${node.taxa_roles} · 门：${phylum} · 属：${genus}`;
  }

  function drawNetwork() {
    const host = $("#networkChart");
    clearElement(host);
    const width = Math.max(360, Math.floor(host.clientWidth || 760));
    const height = 560;
    const svg = svgEl("svg", { viewBox: `0 0 ${width} ${height}`, role: "img", "aria-labelledby": "chartTitle" });
    host.appendChild(svg);
    const allNodes = state.micro.network.nodes;
    const allEdges = state.micro.network.edges;
    const nodes = state.networkModule === "all" ? allNodes : allNodes.filter((node) => node.module === state.networkModule);
    const nodeNames = new Set(nodes.map((node) => node.name));
    const edges = allEdges.filter((edge) => nodeNames.has(edge.node1) && nodeNames.has(edge.node2));
    svg.appendChild(svgEl("title", { id: "chartTitle" }, `官方 microeco 示例网络，${state.networkModule === "all" ? "全部模块" : state.networkModule}`));

    const padding = 30;
    const xExtent = paddedExtent(nodes.map((node) => Number(node.x)), 0.04);
    const yExtent = paddedExtent(nodes.map((node) => Number(node.y)), 0.04);
    const scale = Math.min((width - padding * 2) / (xExtent[1] - xExtent[0]), (height - padding * 2) / (yExtent[1] - yExtent[0]));
    const contentWidth = (xExtent[1] - xExtent[0]) * scale;
    const contentHeight = (yExtent[1] - yExtent[0]) * scale;
    const offsetX = (width - contentWidth) / 2 - xExtent[0] * scale;
    const offsetY = (height - contentHeight) / 2 + yExtent[1] * scale;
    const px = (node) => Number(node.x) * scale + offsetX;
    const py = (node) => offsetY - Number(node.y) * scale;
    const positions = new Map(nodes.map((node) => [node.name, [px(node), py(node)]]));

    const edgeGroup = svgEl("g", { "aria-hidden": "true" });
    edges.forEach((edge) => {
      const a = positions.get(edge.node1);
      const b = positions.get(edge.node2);
      if (!a || !b) return;
      edgeGroup.appendChild(svgEl("line", {
        x1: a[0], y1: a[1], x2: b[0], y2: b[1],
        style: `stroke:var(--muted);stroke-width:${state.networkModule === "all" ? 0.55 : 0.8};opacity:${state.networkModule === "all" ? 0.16 : 0.32}`
      }));
    });
    svg.appendChild(edgeGroup);

    const nodeGroup = svgEl("g");
    const ranked = [...nodes].sort((a, b) => Number(b.degree) - Number(a.degree));
    const focusable = new Set(ranked.slice(0, 24).map((node) => node.name));
    nodes.forEach((node) => {
      const x = px(node);
      const y = py(node);
      const radius = state.networkModule === "all"
        ? Math.min(7.5, 2.2 + Math.sqrt(Number(node.degree) || 1) * 0.72)
        : Math.min(9, 4 + Math.sqrt(Number(node.degree) || 1) * 0.8);
      const circle = svgEl("circle", {
        cx: x, cy: y, r: radius,
        class: "network-node",
        tabindex: focusable.has(node.name) ? "0" : null,
        "aria-label": `${node.name}，模块 ${node.module}，度 ${node.degree}`,
        style: `fill:${moduleColor(node.module)};opacity:.88;stroke:var(--surface);stroke-width:.8`
      });
      circle.appendChild(svgEl("title", {}, `${node.name} · ${node.module} · 度 ${node.degree} · ${node.taxa_roles}`));
      circle.addEventListener("pointerenter", () => updateNetworkInfo(node));
      circle.addEventListener("focus", () => updateNetworkInfo(node));
      nodeGroup.appendChild(circle);
    });
    svg.appendChild(nodeGroup);
  }

  function updateNetworkReadout() {
    const counts = new Map();
    state.micro.network.nodes.forEach((node) => counts.set(node.module, (counts.get(node.module) || 0) + 1));
    const allCount = state.networkModule === "all";
    const visibleNodes = allCount ? state.micro.network.nodes.length : counts.get(state.networkModule);
    const nodeNames = new Set(
      allCount
        ? state.micro.network.nodes.map((node) => node.name)
        : state.micro.network.nodes.filter((node) => node.module === state.networkModule).map((node) => node.name)
    );
    const visibleEdges = state.micro.network.edges.filter((edge) => nodeNames.has(edge.node1) && nodeNames.has(edge.node2)).length;
    $("#networkReadoutText").textContent = allCount
      ? `全部网络包含 ${visibleNodes} 个节点、${visibleEdges} 条相关边和 ${counts.size} 个模块。切换模块可查看模块内部的关联结构。`
      : `${state.networkModule} 中有 ${visibleNodes} 个节点、${visibleEdges} 条两端都在该模块内的关联边。`;
    const metricLabels = {
      Vertex: "节点", Edge: "边", Average_degree: "平均度", Average_path_length: "平均路径长度",
      Network_diameter: "网络直径", Clustering_coefficient: "聚类系数", Density: "密度",
      Heterogeneity: "异质性", Centralization: "中心化", Modularity: "模块度"
    };
    const host = $("#networkMetrics");
    clearElement(host);
    state.micro.network.attributes.forEach((item) => {
      host.appendChild(create("dt", "", metricLabels[item.metric] || item.metric));
      host.appendChild(create("dd", "", Number(item.value).toFixed(item.metric === "Vertex" || item.metric === "Edge" || item.metric === "Network_diameter" ? 0 : 2)));
    });
  }

  function updateLiteratureDynamics() {
    const lit = state.litAnalysis;
    const failedGher = lit.gher_energy_audit.filter((row) => !row.reported_ratio_rounding_consistent).length;
    const failedRtf = lit.rtf_energy_audit.filter((row) => !row.reported_ratio_rounding_consistent).length;
    const totalAudited = lit.gher_energy_audit.length + lit.rtf_energy_audit.length;
    $("#litRatioAudit").textContent = `${failedGher + failedRtf} / ${totalAudited}`;

    const mbc = lit.rsc_soil_effects.find((row) => row.variable === "MBC" && row.reference === "TR");
    if (mbc) $("#litHeadlineEffect").textContent = `${mbc.percent_change >= 0 ? "+" : ""}${Number(mbc.percent_change).toFixed(1)}%`;

    const gherWhole = lit.gher_energy_audit.find((row) => row.entity === "gher_whole");
    const gherRice = lit.gher_energy_audit.find((row) => row.entity === "rice");
    $("#energyAuditText").textContent =
      `按表 2 分项重算，整个 gher 的 EROI 为 ${Number(gherWhole.recomputed_eroi).toFixed(2)}，而表 3 报道 ${Number(gherWhole.reported_eroi).toFixed(2)}。水稻分项输入比表 3 少 ${fmt.format(Number(gherRice.input_gap_reported_minus_recomputed))} MJ ha⁻¹。两篇论文共 5 个能效比均无法由同表输入与输出复现。`;
    const metrics = $("#energyAuditMetrics");
    clearElement(metrics);
    const rtfText = state.litAnalysis.rtf_energy_audit
      .map((row) => `${row.system}：重算 ${Number(row.recomputed_ratio).toFixed(2)} / 报道 ${Number(row.reported_ratio).toFixed(2)}`)
      .join("；");
    [
      ["gher 作物输入缺口", `${fmt.format(Number(gherRice.input_gap_reported_minus_recomputed))} MJ ha⁻¹`],
      ["gher 重算 EROI", Number(gherWhole.recomputed_eroi).toFixed(2)],
      ["gher 报道 EROI", Number(gherWhole.reported_eroi).toFixed(2)],
      ["RTF / RM 复核", rtfText]
    ].forEach(([label, value]) => {
      metrics.appendChild(create("dt", "", label));
      metrics.appendChild(create("dd", "", value));
    });
    updateSoilReadout();
    drawEnergyAudit();
    drawSoilEffects();
    drawFishScatter();
    updateFishReadout();
  }

  function drawEnergyAudit() {
    const host = $("#energyAuditChart");
    const { svg, width, height } = chartFrame(host, 410);
    const rows = state.litAnalysis.gher_energy_audit;
    const margin = { left: 64, right: 24, top: 54, bottom: 58 };
    const innerWidth = width - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;
    const maxValue = Math.max(...rows.flatMap((row) => [Number(row.recomputed_eroi), Number(row.reported_eroi)]));
    const yScale = linearScale([0, maxValue * 1.14], [margin.top + innerHeight, margin.top]);
    const xGroups = rows.map((row) => row.entity);
    const band = innerWidth / xGroups.length;
    svg.appendChild(svgEl("title", { id: "chartTitle" }, "稻虾鱼系统 Table 2 重算与 Table 3 报道 EROI 对比"));
    const labels = { prawn_fish: "稻虾鱼分项", rice: "水稻分项", gher_whole: "整个 gher" };

    for (let i = 0; i <= 4; i += 1) {
      const value = (maxValue * 1.14 * i) / 4;
      const y = yScale(value);
      svg.appendChild(svgEl("line", { x1: margin.left, x2: margin.left + innerWidth, y1: y, y2: y, class: "grid-line" }));
      svg.appendChild(svgEl("text", { x: margin.left - 8, y: y + 4, "text-anchor": "end", class: "axis-label" }, fmt.format(value)));
    }
    svg.appendChild(svgEl("line", { x1: margin.left, x2: margin.left, y1: margin.top, y2: margin.top + innerHeight, class: "axis-line" }));
    svg.appendChild(svgEl("line", { x1: margin.left, x2: margin.left + innerWidth, y1: margin.top + innerHeight, y2: margin.top + innerHeight, class: "axis-line" }));
    svg.appendChild(svgEl("text", { x: 16, y: margin.top + innerHeight / 2, transform: `rotate(-90 16 ${margin.top + innerHeight / 2})`, "text-anchor": "middle", class: "axis-label" }, "EROI（output / input）"));

    const series = [
      ["重算", "recomputed_eroi", "var(--teal)"],
      ["论文报道", "reported_eroi", "var(--rust)"]
    ];
    let legendX = margin.left;
    series.forEach(([label, , color]) => {
      svg.appendChild(svgEl("rect", { x: legendX, y: 17, width: 12, height: 12, rx: 2, style: `fill:${color}` }));
      svg.appendChild(svgEl("text", { x: legendX + 18, y: 28 }, label));
      legendX += label.length * 14 + 45;
    });

    rows.forEach((row, index) => {
      const center = margin.left + band * (index + 0.5);
      const barWidth = Math.min(46, band * 0.27);
      series.forEach(([label, key, color], seriesIndex) => {
        const value = Number(row[key]);
        const x = center + (seriesIndex === 0 ? -barWidth - 2 : 2);
        const y = yScale(value);
        const bar = svgEl("rect", {
          x, y, width: barWidth, height: Math.max(1, yScale(0) - y), rx: 3, style: `fill:${color}`
        });
        bar.appendChild(svgEl("title", {}, `${labels[row.entity]} · ${label} EROI ${value.toFixed(3)}`));
        svg.appendChild(bar);
        svg.appendChild(svgEl("text", { x: x + barWidth / 2, y: y - 6, "text-anchor": "middle", class: "axis-label" }, value.toFixed(2)));
      });
      svg.appendChild(svgEl("text", { x: center, y: margin.top + innerHeight + 24, "text-anchor": "middle" }, labels[row.entity]));
    });
  }

  function filteredSoilEffects() {
    const lit = state.litAnalysis;
    return lit.rsc_soil_effects
      .filter((row) => row.reference === state.soilReference)
      .filter((row) => state.soilDomain === "all" || row.domain === state.soilDomain)
      .sort((a, b) => Math.abs(Number(b.percent_change)) - Math.abs(Number(a.percent_change)))
      .slice(0, 10);
  }

  function drawSoilEffects() {
    const host = $("#soilEffectChart");
    clearElement(host);
    const rows = filteredSoilEffects();
    const width = Math.max(360, Math.floor(host.clientWidth || 760));
    const rowHeight = 42;
    const height = Math.max(480, 84 + rows.length * rowHeight);
    const svg = svgEl("svg", { viewBox: `0 0 ${width} ${height}`, role: "img", "aria-labelledby": "chartTitle" });
    host.appendChild(svg);
    svg.appendChild(svgEl("title", { id: "chartTitle" }, `R-S-C 相对 ${state.soilReference} 的前十项百分比变化`));
    const margin = { left: Math.min(190, width * 0.34), right: 52, top: 38, bottom: 38 };
    const innerWidth = width - margin.left - margin.right;
    const maxAbs = Math.max(10, ...rows.map((row) => Math.abs(Number(row.percent_change))));
    const xScale = linearScale([-maxAbs * 1.12, maxAbs * 1.12], [margin.left, margin.left + innerWidth]);
    const zeroX = xScale(0);

    [-1, -0.5, 0, 0.5, 1].forEach((fraction) => {
      const xValue = maxAbs * 1.12 * fraction;
      const x = xScale(xValue);
      svg.appendChild(svgEl("line", {
        x1: x, x2: x, y1: margin.top, y2: height - margin.bottom,
        class: fraction === 0 ? "axis-line" : "grid-line"
      }));
      svg.appendChild(svgEl("text", { x, y: height - 13, "text-anchor": "middle", class: "axis-label" }, `${xValue > 0 ? "+" : ""}${fmt.format(xValue)}%`));
    });
    rows.forEach((row, index) => {
      const value = Number(row.percent_change);
      const y = margin.top + index * rowHeight;
      const barY = y + 7;
      const barHeight = 20;
      const x = xScale(value);
      svg.appendChild(svgEl("text", { x: margin.left - 10, y: y + 22, "text-anchor": "end", class: "axis-label" }, row.item));
      const bar = svgEl("rect", {
        x: Math.min(zeroX, x), y: barY, width: Math.max(1, Math.abs(x - zeroX)), height: barHeight,
        rx: 3, class: value >= 0 ? "bar-positive" : "bar-negative"
      });
      bar.appendChild(svgEl("title", {}, `${row.item}：${value >= 0 ? "+" : ""}${value.toFixed(1)}%；原文显著性字母 ${row.rsc_letter} vs ${row.reference_letter}`));
      svg.appendChild(bar);
      const labelX = value >= 0 ? x + 5 : x - 5;
      svg.appendChild(svgEl("text", {
        x: labelX, y: y + 22, "text-anchor": value >= 0 ? "start" : "end"
      }, `${value >= 0 ? "+" : ""}${value.toFixed(1)}%${row.reported_letter_difference ? "*" : ""}`));
    });
  }

  function updateSoilReadout() {
    const lit = state.litAnalysis;
    const all = lit.rsc_soil_effects.filter((row) => row.reference === state.soilReference);
    const significant = all.filter((row) => row.reported_letter_difference);
    const refLabel = state.soilReference === "TR" ? "传统施肥稻作 TR" : "不施肥单作稻 CK";
    $("#soilEffectText").textContent =
      `在 ${all.length} 个已报告指标中，R-S-C 与 ${refLabel} 有 ${significant.length} 个指标的原文显著性字母不同。下图按绝对百分比变化显示当前筛选的前十项；星号表示原文配对字母不同。`;
    const host = $("#soilEffectHighlights");
    clearElement(host);
    const domainLabel = {
      all: "全部类别",
      soil_chemistry_stock_proxy: "土壤化学",
      microbial_biomass_pool: "微生物生物量",
      soil_enzyme_activity: "土壤酶",
      microbial_diversity_plfa: "PLFA 多样性"
    }[state.soilDomain];
    const top = filteredSoilEffects().slice(0, 6);
    top.forEach((row) => {
      const value = Number(row.percent_change);
      host.appendChild(create("li", "", `${row.item}：${value >= 0 ? "+" : ""}${value.toFixed(1)}%${row.reported_letter_difference ? "（原文字母不同）" : "（原文字母相同）"}`));
    });
    if (state.soilDomain === "all") {
      const extra = document.createElement("li");
      extra.textContent = `当前筛选：${domainLabel}；可切换指标类别查看完整分级。`;
      host.appendChild(extra);
    }
  }

  function drawFishScatter() {
    const host = $("#fishScatterChart");
    const { svg, width, height } = chartFrame(host, 440);
    const rows = state.litAnalysis.rice_fish_species.filter((row) => !row.quality_flag && Number.isFinite(Number(row.rice_yield_kg_ha)));
    const allValid = state.litAnalysis.rice_fish_species.filter((row) => !row.quality_flag);
    const margin = { left: 68, right: 36, top: 36, bottom: 64 };
    const innerWidth = width - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;
    const xValues = allValid.map((row) => Math.log10(Number(row.fish_density_ha)));
    const yValues = allValid.map((row) => Number(row.final_weight_g));
    const xScale = linearScale(paddedExtent(xValues, 0.12), [margin.left, margin.left + innerWidth]);
    const yScale = linearScale(paddedExtent(yValues, 0.12), [margin.top + innerHeight, margin.top]);
    svg.appendChild(svgEl("title", { id: "chartTitle" }, "文献物种汇总的鱼密度与终末体重散点图"));

    for (let i = 0; i <= 4; i += 1) {
      const yValue = yScale.domain[0] + ((yScale.domain[1] - yScale.domain[0]) * i) / 4;
      const y = yScale(yValue);
      svg.appendChild(svgEl("line", { x1: margin.left, x2: margin.left + innerWidth, y1: y, y2: y, class: "grid-line" }));
      svg.appendChild(svgEl("text", { x: margin.left - 8, y: y + 4, "text-anchor": "end", class: "axis-label" }, fmt.format(yValue)));
      const xLog = xScale.domain[0] + ((xScale.domain[1] - xScale.domain[0]) * i) / 4;
      const x = xScale(xLog);
      svg.appendChild(svgEl("line", { x1: x, x2: x, y1: margin.top, y2: margin.top + innerHeight, class: "grid-line" }));
      svg.appendChild(svgEl("text", { x, y: margin.top + innerHeight + 23, "text-anchor": "middle", class: "axis-label" }, fmt.format(10 ** xLog)));
    }
    svg.appendChild(svgEl("line", { x1: margin.left, x2: margin.left, y1: margin.top, y2: margin.top + innerHeight, class: "axis-line" }));
    svg.appendChild(svgEl("line", { x1: margin.left, x2: margin.left + innerWidth, y1: margin.top + innerHeight, y2: margin.top + innerHeight, class: "axis-line" }));
    svg.appendChild(svgEl("text", { x: margin.left + innerWidth / 2, y: height - 12, "text-anchor": "middle", class: "axis-label" }, "fish density (fish ha⁻¹, log scale)"));
    svg.appendChild(svgEl("text", { x: 17, y: margin.top + innerHeight / 2, transform: `rotate(-90 17 ${margin.top + innerHeight / 2})`, "text-anchor": "middle", class: "axis-label" }, "final fish weight (g)"));

    allValid.forEach((row) => {
      const x = xScale(Math.log10(Number(row.fish_density_ha)));
      const y = yScale(Number(row.final_weight_g));
      const circle = svgEl("circle", { cx: x, cy: y, r: 6, style: "fill:var(--teal);opacity:.85;stroke:var(--surface);stroke-width:1.5" });
      circle.appendChild(svgEl("title", {}, `${row.species} · density ${fmt.format(Number(row.fish_density_ha))} ha⁻¹ · final weight ${fmt.format(Number(row.final_weight_g))} g · rice yield ${row.rice_yield_kg_ha === null ? "ND" : fmt.format(Number(row.rice_yield_kg_ha)) + " kg ha⁻¹"}`));
      svg.appendChild(circle);
      const parts = String(row.species).split(" ");
      const label = `${parts[0][0]}. ${parts.slice(1).join(" ")}`;
      svg.appendChild(svgEl("text", { x: x + 9, y: y - 8, class: "axis-label" }, label));
    });
  }

  function updateFishReadout() {
    const lit = state.litAnalysis;
    const corrDensityWeight = lit.rice_fish_correlations.find((row) => row.comparison.includes("final weight (extreme"));
    const corrDensityRice = lit.rice_fish_correlations.find((row) => row.comparison.includes("rice yield"));
    $("#fishReadoutText").textContent =
      `排除极端密度后，密度与终末体重无显著单调相关（Spearman ρ=${Number(corrDensityWeight.spearman_rho).toFixed(2)}，p=${Number(corrDensityWeight.p_value).toFixed(3)}，${corrDensityWeight.n} 个物种）；密度与稻谷产量也无显著关联（ρ=${Number(corrDensityRice.spearman_rho).toFixed(2)}，p=${Number(corrDensityRice.p_value).toFixed(3)}，n=${corrDensityRice.n}）。这些是跨研究汇总的探索性相关。`;
    const host = $("#fishThresholdTable");
    clearElement(host);
    const table = create("table");
    const thead = create("thead");
    const head = create("tr");
    ["系统", "均值 / 阈值", "稻谷减产农场"].forEach((label) => head.appendChild(create("th", "", label)));
    thead.appendChild(head);
    table.appendChild(thead);
    const tbody = create("tbody");
    lit.hu_threshold_audit.forEach((row) => {
      const tr = create("tr");
      [
        row.system,
        `${Number(row.fish_yield_below_threshold_t_ha).toFixed(2)} / ${Number(row.threshold_t_ha).toFixed(2)} t ha⁻¹`,
        `${Number(row.farms_rice_yield_lower_percent).toFixed(0)}%`
      ].forEach((value) => tr.appendChild(create("td", "", value)));
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);
    host.appendChild(table);
  }

  function updateCaseDynamics() {
    const caseData = state.caseAnalysis;
    const whole = caseData.energy_case.entities.find((row) => row.entity === "gher_whole");
    $("#caseWholeEroi").textContent = Number(whole.gross_eroi).toFixed(2);
    $("#caseEnergyText").textContent =
      `${caseData.energy_case.conclusion_gross} ${caseData.energy_case.conclusion_boundary}`;
    const energyList = $("#caseEnergyConclusions");
    clearElement(energyList);
    caseData.energy_case.conclusions.filter((row) => row.id.startsWith("CASE-E")).forEach((row) => {
      energyList.appendChild(create("li", "", row.statement));
    });
    $("#caseMaterialText").textContent = caseData.material_case.conclusion;
    const materialList = $("#caseMaterialConclusions");
    clearElement(materialList);
    [
      `输入：${Number(caseData.material_case.inputs_kg_ha).toFixed(0)} kg N ha⁻¹。`,
      `已知产品输出 ${Number(caseData.material_case.outputs_kg_ha).toFixed(0)} kg N ha⁻¹；库存变化 ${Number(caseData.material_case.stock_change_kg_ha).toFixed(0)} kg N ha⁻¹。`,
      `残差 = 输入 - 已知输出 - 库存变化 = ${Number(caseData.material_case.residual_kg_ha).toFixed(0)} kg N ha⁻¹；只能说明账目未闭合。`
    ].forEach((text) => materialList.appendChild(create("li", "", text)));
    const grid = $("#caseConclusionGrid");
    clearElement(grid);
    caseData.energy_case.conclusions.forEach((row) => {
      const card = create("article", "case-conclusion");
      card.appendChild(create("strong", "", row.id));
      card.appendChild(create("p", "", row.statement));
      card.appendChild(create("small", "", `证据范围：${row.scope}`));
      grid.appendChild(card);
    });
    const materialConclusion = {
      id: "CASE-M1",
      statement: "TR 氮案例是未闭合的部分平衡；150 kg N ha⁻¹ 肥料输入不能在缺少输出、库存变化和去向测量时被改写成回收率、损失或污染结论。",
      scope: "稻—螺—小龙虾试验中明确报告的 TR 施肥管理量。"
    };
    const materialCard = create("article", "case-conclusion warning-conclusion");
    materialCard.appendChild(create("strong", "", materialConclusion.id));
    materialCard.appendChild(create("p", "", materialConclusion.statement));
    materialCard.appendChild(create("small", "", `证据范围：${materialConclusion.scope}`));
    grid.appendChild(materialCard);
    drawCaseEnergy();
    drawCaseMaterial();
  }

  function drawCaseEnergy() {
    const host = $("#caseEnergyChart");
    const { svg, width, height } = chartFrame(host, 410);
    const rows = state.caseAnalysis.energy_case.entities;
    const margin = { left: 64, right: 24, top: 54, bottom: 58 };
    const innerWidth = width - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;
    const maxValue = Math.max(...rows.flatMap((row) => [Number(row.gross_eroi), Number(row.edible_only_eroi)]));
    const yScale = linearScale([0, maxValue * 1.14], [margin.top + innerHeight, margin.top]);
    const band = innerWidth / rows.length;
    const labels = { prawn_fish: "对虾+鱼", rice: "水稻", gher_whole: "整个 gher" };
    svg.appendChild(svgEl("title", { id: "chartTitle" }, "可执行案例的毛 EROI 与可食部分 EROI"));
    for (let i = 0; i <= 4; i += 1) {
      const value = (maxValue * 1.14 * i) / 4;
      const y = yScale(value);
      svg.appendChild(svgEl("line", { x1: margin.left, x2: margin.left + innerWidth, y1: y, y2: y, class: "grid-line" }));
      svg.appendChild(svgEl("text", { x: margin.left - 8, y: y + 4, "text-anchor": "end", class: "axis-label" }, fmt.format(value)));
    }
    svg.appendChild(svgEl("line", { x1: margin.left, x2: margin.left, y1: margin.top, y2: margin.top + innerHeight, class: "axis-line" }));
    svg.appendChild(svgEl("line", { x1: margin.left, x2: margin.left + innerWidth, y1: margin.top + innerHeight, y2: margin.top + innerHeight, class: "axis-line" }));
    svg.appendChild(svgEl("text", { x: 16, y: margin.top + innerHeight / 2, transform: `rotate(-90 16 ${margin.top + innerHeight / 2})`, "text-anchor": "middle", class: "axis-label" }, "output / input"));
    const series = [
      ["毛产出", "gross_eroi", "var(--teal)"],
      ["仅可食部分", "edible_only_eroi", "var(--amber)"]
    ];
    let legendX = margin.left;
    series.forEach(([label, , color]) => {
      svg.appendChild(svgEl("rect", { x: legendX, y: 17, width: 12, height: 12, rx: 2, style: `fill:${color}` }));
      svg.appendChild(svgEl("text", { x: legendX + 18, y: 28 }, label));
      legendX += label.length * 14 + 50;
    });
    rows.forEach((row, index) => {
      const center = margin.left + band * (index + 0.5);
      const barWidth = Math.min(48, band * 0.27);
      series.forEach(([label, key, color], seriesIndex) => {
        const value = Number(row[key]);
        const x = center + (seriesIndex === 0 ? -barWidth - 2 : 2);
        const y = yScale(value);
        const bar = svgEl("rect", { x, y, width: barWidth, height: Math.max(1, yScale(0) - y), rx: 3, style: `fill:${color}` });
        bar.appendChild(svgEl("title", {}, `${labels[row.entity]} · ${label} EROI ${value.toFixed(3)}`));
        svg.appendChild(bar);
        svg.appendChild(svgEl("text", { x: x + barWidth / 2, y: y - 6, "text-anchor": "middle", class: "axis-label" }, value.toFixed(2)));
      });
      svg.appendChild(svgEl("text", { x: center, y: margin.top + innerHeight + 25, "text-anchor": "middle" }, labels[row.entity]));
    });
  }

  function drawCaseMaterial() {
    const host = $("#caseMaterialChart");
    const { svg, width, height } = chartFrame(host, 480);
    const data = state.caseAnalysis.material_case;
    const rows = [
      ["肥料 N 输入", Number(data.inputs_kg_ha), "var(--teal)"],
      ["已知产品输出", Number(data.outputs_kg_ha), "var(--rust)"],
      ["库存变化", Number(data.stock_change_kg_ha), "var(--blue)"],
      ["未闭合残差", Number(data.residual_kg_ha), "var(--amber)"]
    ];
    const margin = { left: Math.min(160, width * 0.3), right: 60, top: 46, bottom: 50 };
    const innerWidth = width - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;
    const xScale = linearScale([0, Math.max(...rows.map((row) => row[1])) * 1.15], [margin.left, margin.left + innerWidth]);
    svg.appendChild(svgEl("title", { id: "chartTitle" }, "案例氮输入、已知输出、库存变化与未闭合残差"));
    for (let i = 0; i <= 4; i += 1) {
      const value = (Math.max(...rows.map((row) => row[1])) * 1.15 * i) / 4;
      const x = xScale(value);
      svg.appendChild(svgEl("line", { x1: x, x2: x, y1: margin.top, y2: height - margin.bottom, class: i === 0 ? "axis-line" : "grid-line" }));
      svg.appendChild(svgEl("text", { x, y: height - 16, "text-anchor": "middle", class: "axis-label" }, fmt.format(value)));
    }
    svg.appendChild(svgEl("text", { x: margin.left + innerWidth / 2, y: height - 1, "text-anchor": "middle", class: "axis-label" }, "kg N ha⁻¹"));
    const band = innerHeight / rows.length;
    rows.forEach(([label, value, color], index) => {
      const center = margin.top + band * (index + 0.5);
      svg.appendChild(svgEl("text", { x: margin.left - 10, y: center + 5, "text-anchor": "end", class: "axis-label" }, label));
      if (value > 0) {
        const bar = svgEl("rect", { x: margin.left, y: center - 16, width: Math.max(1, xScale(value) - margin.left), height: 32, rx: 4, style: `fill:${color}` });
        bar.appendChild(svgEl("title", {}, `${label}：${value.toFixed(0)} kg N ha⁻¹`));
        svg.appendChild(bar);
        svg.appendChild(svgEl("text", { x: xScale(value) + 8, y: center + 5 }, fmt.format(value)));
      } else {
        svg.appendChild(svgEl("text", { x: margin.left + 8, y: center + 5, class: "axis-label" }, "0"));
      }
    });
  }

  function updateSyntheticDynamics() {
    const data = state.syntheticAnalysis;
    const nComparison = data.material_comparisons.find((row) => row.substance === "N");
    const pComparison = data.material_comparisons.find((row) => row.substance === "P");
    const fishEnergy = data.energy_summary.find((row) => row.mode === "rice-fish");
    const snailEnergy = data.energy_summary.find((row) => row.mode === "rice-snail");
    $("#syntheticNdiff").textContent = Number(nComparison.mean_difference).toFixed(1);
    $("#syntheticReadout").textContent =
      `合成稻鱼模式的 N、P 残差分别比稻螺高 ${Number(nComparison.mean_difference).toFixed(1)} kg N ha⁻¹ 和 ${Number(pComparison.mean_difference).toFixed(1)} kg P ha⁻¹（n=3，探索性 Wilcoxon p=${Number(nComparison.p_value_wilcox_normal_approx).toFixed(3)}）。稻螺毛 EROI 较高（${snailEnergy.eroi_mean.toFixed(2)} vs ${fishEnergy.eroi_mean.toFixed(2)}），但稻鱼净能量较高（${fmt.format(fishEnergy.net_mean_MJ_per_ha)} vs ${fmt.format(snailEnergy.net_mean_MJ_per_ha)} MJ ha⁻¹）。以上差异均由生成器设定，不是田块发现。`;
    const grid = $("#syntheticConclusionGrid");
    clearElement(grid);
    data.conclusions.forEach((row, index) => {
      const card = create("article", `case-conclusion${index === data.conclusions.length - 1 ? " warning-conclusion" : ""}`);
      card.appendChild(create("strong", "", row.id));
      card.appendChild(create("p", "", row.statement));
      card.appendChild(create("small", "", `证据边界：${row.scope}`));
      grid.appendChild(card);
    });
    drawSyntheticMaterial();
    drawSyntheticEnergy();
  }

  function drawSyntheticMaterial() {
    const host = $("#syntheticMaterialChart");
    const { svg, width, height } = chartFrame(host, 390);
    const data = state.syntheticAnalysis;
    const substances = ["N", "P"];
    const modes = ["rice-fish", "rice-snail"];
    const colors = ["var(--teal)", "var(--rust)"];
    const margin = { left: 58, right: 20, top: 48, bottom: 54 };
    const innerWidth = width - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;
    const maxValue = Math.max(...data.material_summary.map((row) => row.mean_residual + row.sd_residual));
    const yScale = linearScale([0, maxValue * 1.12], [margin.top + innerHeight, margin.top]);
    svg.appendChild(svgEl("title", { id: "chartTitle" }, "合成田块 N 和 P 会计残差均值与标准差"));
    for (let i = 0; i <= 4; i += 1) {
      const value = (maxValue * 1.12 * i) / 4;
      const y = yScale(value);
      svg.appendChild(svgEl("line", { x1: margin.left, x2: margin.left + innerWidth, y1: y, y2: y, class: "grid-line" }));
      svg.appendChild(svgEl("text", { x: margin.left - 8, y: y + 4, "text-anchor": "end", class: "axis-label" }, fmt.format(value)));
    }
    svg.appendChild(svgEl("line", { x1: margin.left, x2: margin.left, y1: margin.top, y2: margin.top + innerHeight, class: "axis-line" }));
    svg.appendChild(svgEl("line", { x1: margin.left, x2: margin.left + innerWidth, y1: margin.top + innerHeight, y2: margin.top + innerHeight, class: "axis-line" }));
    let legendX = margin.left;
    modes.forEach((mode, index) => {
      svg.appendChild(svgEl("rect", { x: legendX, y: 17, width: 11, height: 11, rx: 2, style: `fill:${colors[index]}` }));
      svg.appendChild(svgEl("text", { x: legendX + 17, y: 27 }, mode));
      legendX += 120;
    });
    const band = innerWidth / substances.length;
    substances.forEach((substance, groupIndex) => {
      const center = margin.left + band * (groupIndex + 0.5);
      const barWidth = Math.min(48, band * 0.25);
      modes.forEach((mode, modeIndex) => {
        const row = data.material_summary.find((item) => item.mode === mode && item.substance === substance);
        const value = Number(row.mean_residual);
        const x = center + (modeIndex === 0 ? -barWidth - 2 : 2);
        const y = yScale(value);
        const bar = svgEl("rect", { x, y, width: barWidth, height: yScale(0) - y, rx: 3, style: `fill:${colors[modeIndex]}` });
        bar.appendChild(svgEl("title", {}, `${substance} · ${mode} · ${value.toFixed(1)} ± ${Number(row.sd_residual).toFixed(1)} ${row.unit}`));
        svg.appendChild(bar);
        svg.appendChild(svgEl("line", { x1: x + barWidth / 2, x2: x + barWidth / 2, y1: y, y2: yScale(value + Number(row.sd_residual)), style: "stroke:var(--ink);stroke-width:1.2" }));
        svg.appendChild(svgEl("line", { x1: x + barWidth * 0.35, x2: x + barWidth * 0.65, y1: yScale(value + Number(row.sd_residual)), y2: yScale(value + Number(row.sd_residual)), style: "stroke:var(--ink);stroke-width:1.2" }));
        svg.appendChild(svgEl("text", { x: x + barWidth / 2, y: y - 12, "text-anchor": "middle", class: "axis-label" }, value.toFixed(1)));
      });
      svg.appendChild(svgEl("text", { x: center, y: margin.top + innerHeight + 25, "text-anchor": "middle" }, substance));
    });
  }

  function drawSyntheticEnergy() {
    const host = $("#syntheticEnergyChart");
    const { svg, width, height } = chartFrame(host, 390);
    const rows = state.syntheticAnalysis.energy_summary;
    const margin = { left: 58, right: 24, top: 34, bottom: 58 };
    const innerWidth = width - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;
    const maxValue = Math.max(...rows.map((row) => row.eroi_mean + row.eroi_sd));
    const yScale = linearScale([0, maxValue * 1.14], [margin.top + innerHeight, margin.top]);
    const band = innerWidth / rows.length;
    const colors = ["var(--teal)", "var(--rust)"];
    svg.appendChild(svgEl("title", { id: "chartTitle" }, "合成田块稻鱼与稻螺毛 EROI 均值与标准差"));
    for (let i = 0; i <= 4; i += 1) {
      const value = (maxValue * 1.14 * i) / 4;
      const y = yScale(value);
      svg.appendChild(svgEl("line", { x1: margin.left, x2: margin.left + innerWidth, y1: y, y2: y, class: "grid-line" }));
      svg.appendChild(svgEl("text", { x: margin.left - 8, y: y + 4, "text-anchor": "end", class: "axis-label" }, fmt.format(value)));
    }
    svg.appendChild(svgEl("line", { x1: margin.left, x2: margin.left, y1: margin.top, y2: margin.top + innerHeight, class: "axis-line" }));
    svg.appendChild(svgEl("line", { x1: margin.left, x2: margin.left + innerWidth, y1: margin.top + innerHeight, y2: margin.top + innerHeight, class: "axis-line" }));
    svg.appendChild(svgEl("text", { x: 16, y: margin.top + innerHeight / 2, transform: `rotate(-90 16 ${margin.top + innerHeight / 2})`, "text-anchor": "middle", class: "axis-label" }, "gross EROI"));
    rows.forEach((row, index) => {
      const center = margin.left + band * (index + 0.5);
      const barWidth = Math.min(82, band * 0.42);
      const value = Number(row.eroi_mean);
      const y = yScale(value);
      const bar = svgEl("rect", { x: center - barWidth / 2, y, width: barWidth, height: yScale(0) - y, rx: 4, style: `fill:${colors[index]}` });
      bar.appendChild(svgEl("title", {}, `${row.mode} · EROI ${value.toFixed(2)} ± ${Number(row.eroi_sd).toFixed(2)}`));
      svg.appendChild(bar);
      const upper = yScale(value + Number(row.eroi_sd));
      svg.appendChild(svgEl("line", { x1: center, x2: center, y1: y, y2: upper, style: "stroke:var(--ink);stroke-width:1.2" }));
      svg.appendChild(svgEl("line", { x1: center - 9, x2: center + 9, y1: upper, y2: upper, style: "stroke:var(--ink);stroke-width:1.2" }));
      svg.appendChild(svgEl("text", { x: center, y: y - 12, "text-anchor": "middle", class: "axis-label" }, value.toFixed(2)));
      svg.appendChild(svgEl("text", { x: center, y: margin.top + innerHeight + 25, "text-anchor": "middle" }, row.mode));
    });
  }

  function activateCaseTab(tabName, focus = false) {
    state.caseTab = tabName;
    ["energy", "material"].forEach((name) => {
      const button = $(`#case-tab-${name}`);
      const panel = $(`#case-panel-${name}`);
      const selected = name === tabName;
      button.setAttribute("aria-selected", String(selected));
      button.tabIndex = selected ? 0 : -1;
      panel.hidden = !selected;
      if (selected && focus) button.focus();
    });
    requestAnimationFrame(() => {
      if (tabName === "energy") drawCaseEnergy();
      if (tabName === "material") drawCaseMaterial();
    });
  }

  function setupCaseTabs() {
    const names = ["energy", "material"];
    names.forEach((name) => {
      const button = $(`#case-tab-${name}`);
      button.addEventListener("click", () => activateCaseTab(name));
      button.addEventListener("keydown", (event) => {
        if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
        event.preventDefault();
        let index = names.indexOf(name);
        if (event.key === "ArrowRight") index = (index + 1) % names.length;
        if (event.key === "ArrowLeft") index = (index - 1 + names.length) % names.length;
        if (event.key === "Home") index = 0;
        if (event.key === "End") index = names.length - 1;
        activateCaseTab(names[index], true);
      });
    });
    activateCaseTab("energy");
  }

  function activateLiteratureTab(tabName, focus = false) {
    state.litTab = tabName;
    ["energy", "soil", "fish"].forEach((name) => {
      const button = $(`#lit-tab-${name}`);
      const panel = $(`#lit-panel-${name}`);
      const selected = name === tabName;
      button.setAttribute("aria-selected", String(selected));
      button.tabIndex = selected ? 0 : -1;
      panel.hidden = !selected;
      if (selected && focus) button.focus();
    });
    requestAnimationFrame(() => {
      if (tabName === "energy") drawEnergyAudit();
      if (tabName === "soil") drawSoilEffects();
      if (tabName === "fish") drawFishScatter();
    });
  }

  function setupLiteratureTabs() {
    const names = ["energy", "soil", "fish"];
    names.forEach((name) => {
      const button = $(`#lit-tab-${name}`);
      button.addEventListener("click", () => activateLiteratureTab(name));
      button.addEventListener("keydown", (event) => {
        if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
        event.preventDefault();
        let index = names.indexOf(name);
        if (event.key === "ArrowRight") index = (index + 1) % names.length;
        if (event.key === "ArrowLeft") index = (index - 1 + names.length) % names.length;
        if (event.key === "Home") index = 0;
        if (event.key === "End") index = names.length - 1;
        activateLiteratureTab(names[index], true);
      });
    });
    $("#soilReference").addEventListener("change", (event) => {
      state.soilReference = event.target.value;
      drawSoilEffects();
      updateSoilReadout();
    });
    $("#soilDomain").addEventListener("change", (event) => {
      state.soilDomain = event.target.value;
      drawSoilEffects();
      updateSoilReadout();
    });
    activateLiteratureTab("energy");
  }

  function activateTab(tabName, focus = false) {
    state.activeTab = tabName;
    ["alpha", "beta", "network"].forEach((name) => {
      const button = $(`#tab-${name}`);
      const panel = $(`#panel-${name}`);
      const selected = name === tabName;
      button.setAttribute("aria-selected", String(selected));
      button.tabIndex = selected ? 0 : -1;
      panel.hidden = !selected;
      if (selected && focus) button.focus();
    });
    requestAnimationFrame(() => {
      if (tabName === "alpha") drawAlpha();
      if (tabName === "beta") drawBeta();
      if (tabName === "network") drawNetwork();
    });
  }

  function setupTabs() {
    const names = ["alpha", "beta", "network"];
    names.forEach((name) => {
      const button = $(`#tab-${name}`);
      button.addEventListener("click", () => activateTab(name));
      button.addEventListener("keydown", (event) => {
        if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
        event.preventDefault();
        let index = names.indexOf(name);
        if (event.key === "ArrowRight") index = (index + 1) % names.length;
        if (event.key === "ArrowLeft") index = (index - 1 + names.length) % names.length;
        if (event.key === "Home") index = 0;
        if (event.key === "End") index = names.length - 1;
        activateTab(names[index], true);
      });
    });
    activateTab("alpha");
  }

  function setupResize() {
    let queued = false;
    const observer = new ResizeObserver(() => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => {
        queued = false;
        if (state.activeTab === "alpha") drawAlpha();
        if (state.activeTab === "beta") drawBeta();
        if (state.activeTab === "network") drawNetwork();
        if (state.litTab === "energy") drawEnergyAudit();
        if (state.litTab === "soil") drawSoilEffects();
        if (state.litTab === "fish") drawFishScatter();
        if (state.caseTab === "energy") drawCaseEnergy();
        if (state.caseTab === "material") drawCaseMaterial();
        drawSyntheticMaterial();
        drawSyntheticEnergy();
      });
    });
    ["#alphaChart", "#pcoaChart", "#networkChart", "#energyAuditChart", "#soilEffectChart", "#fishScatterChart", "#caseEnergyChart", "#caseMaterialChart", "#syntheticMaterialChart", "#syntheticEnergyChart"].forEach((selector) => observer.observe($(selector)));
  }

  function updateDynamics() {
    const alphaAdjusted = state.micro.alpha_test
      .map((row) => Number(row["P.adj"]))
      .filter(Number.isFinite);
    const minAlpha = Math.min(...alphaAdjusted);
    const anosim = Array.isArray(state.micro.beta_test) ? state.micro.beta_test[0] : state.micro.beta_test;
    const attrs = Object.fromEntries(state.micro.network.attributes.map((item) => [item.metric, Number(item.value)]));
    const eig = state.micro.eigenvalues;
    $("#heroMicroSamples").textContent = `${state.micro.meta.samples_after} 样本`;
    $("#heroMicroVersion").textContent = state.micro.meta.package_version;
    $("#statSkill").textContent = "通过";
    $("#alphaReadoutText").textContent = state.micro.alpha_test.find((row) => row.Measure === state.alphaMetric)
      ? `Kruskal–Wallis 原始 p = ${Number(state.micro.alpha_test.find((row) => row.Measure === state.alphaMetric)["P.unadj"]).toFixed(3)}，BH 校正 p = ${Number(state.micro.alpha_test.find((row) => row.Measure === state.alphaMetric)["P.adj"]).toFixed(3)}。`
      : "该指标没有组间检验结果。";
    $("#pcoaReadoutText").textContent =
      `前两主坐标轴分别解释 ${(Number(eig[0].proportion) * 100).toFixed(1)}% 与 ${(Number(eig[1].proportion) * 100).toFixed(1)}% 的排序变异。`;
    $("#anosimR").textContent = `R = ${Number(anosim["statistic.R"]).toFixed(3)}`;
    $("#anosimP").textContent = `p = ${Number(anosim["p.value"]).toFixed(3)} · ${anosim.permutations} 次置换`;
    $("#conclusionAlpha").textContent =
      `官方示例中各项 α 指标的 BH 校正 p 值均未达到 0.05，最小校正 p = ${minAlpha.toFixed(3)}。这是示例数据的结果，不是稻鱼/稻螺处理结果。`;
    $("#conclusionBeta").textContent =
      `Bray–Curtis ANOSIM：R = ${Number(anosim["statistic.R"]).toFixed(3)}，p = ${Number(anosim["p.value"]).toFixed(3)}（${anosim.permutations} 次置换）。PCoA 前两轴合计解释 ${(Number(eig[0].proportion + eig[1].proportion) * 100).toFixed(1)}%。`;
    $("#conclusionNetwork").textContent =
      `官方示例网络有 ${attrs.Vertex} 个节点、${attrs.Edge} 条边、平均度 ${attrs.Average_degree.toFixed(2)}、模块度 ${attrs.Modularity.toFixed(2)}。`;
    updateAlphaReadout();
    updateNetworkReadout();
  }

  async function initialize() {
    setupTheme();
    setupLayerControls();
    $$("[data-github-link]").forEach((link) => {
      link.href = `${GITHUB_BASE}/${link.dataset.githubLink}`;
    });
    try {
      const [literature, micro, projectStatus, litAnalysis, caseAnalysis, syntheticAnalysis] = await Promise.all([
        fetchJson("data/literature.json"),
        fetchJson("data/microeco_official.json"),
        fetchJson("data/project_status.json"),
        fetchJson("data/literature_analysis.json"),
        fetchJson("data/case_analysis.json"),
        fetchJson("data/synthetic_case_analysis.json")
      ]);
      state.literature = literature;
      state.micro = micro;
      state.litAnalysis = litAnalysis;
      state.caseAnalysis = caseAnalysis;
      state.syntheticAnalysis = syntheticAnalysis;
      $("#heroLiterature").textContent = `${literature.length} 条`;
      $("#heroLiteratureRows").textContent = `${litAnalysis.meta.rows} 条`;
      $("#litRowsStat").textContent = String(litAnalysis.meta.rows);
      $("#litStudiesStat").textContent = String(litAnalysis.meta.studies);
      $("#literatureCount").textContent = String(literature.length);
      $("#heroProjectRows").textContent = projectStatus.project_flow_observations;
      $("#statFlowRows").textContent = projectStatus.project_flow_observations;
      $("#statEnergyRows").textContent = projectStatus.project_energy_observations;
      $("#statMicrobiome").textContent = projectStatus.project_microbiome_tables_found ? "已发现" : "未发现";
      if (!projectStatus.project_raw_data_found) {
        $("#statusExplanation").textContent =
          "仓库已分析 7 篇研究的 238 条已发表数值，覆盖能量算术审计、稻—螺—小龙虾土壤/微生物均值差、稻鱼产量阈值与物种生长；文献移植案例和合成田块作为独立可执行演示保留，其中合成数据不具备科研证据效力。";
      }

      renderLiteratureCategories();
      $("#literatureSearch").addEventListener("input", (event) => {
        state.literatureQuery = event.target.value;
        renderLiterature();
      });
      renderLiterature();

      populateAlphaControls();
      populateBetaControls();
      populateNetworkSelect();
      updateDynamics();
      updateLiteratureDynamics();
      updateCaseDynamics();
      updateSyntheticDynamics();
      setupTabs();
      setupLiteratureTabs();
      setupCaseTabs();
      setupResize();
    } catch (error) {
      console.error(error);
      $("#statusExplanation").textContent =
        "交互数据加载失败。请通过 GitHub Pages 或本地 HTTP 服务打开本页；直接双击 HTML 时，浏览器可能禁止读取 JSON 文件。";
    }
  }

  initialize();
})();
