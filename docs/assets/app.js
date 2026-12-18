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
      });
    });
    ["#alphaChart", "#pcoaChart", "#networkChart"].forEach((selector) => observer.observe($(selector)));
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
      const [literature, micro, projectStatus] = await Promise.all([
        fetchJson("data/literature.json"),
        fetchJson("data/microeco_official.json"),
        fetchJson("data/project_status.json")
      ]);
      state.literature = literature;
      state.micro = micro;
      $("#heroLiterature").textContent = `${literature.length} 条`;
      $("#literatureCount").textContent = String(literature.length);
      $("#heroProjectRows").textContent = projectStatus.project_flow_observations;
      $("#statFlowRows").textContent = projectStatus.project_flow_observations;
      $("#statEnergyRows").textContent = projectStatus.project_energy_observations;
      $("#statMicrobiome").textContent = projectStatus.project_microbiome_tables_found ? "已发现" : "未发现";
      if (!projectStatus.project_raw_data_found) {
        $("#statusExplanation").textContent =
          "当前工作区和允许检索的工作文档中没有发现稻鱼/稻螺项目的原始流量、能量或测序数据。本站统计图全部来自 microeco 官方包示例，仅用于证明软件流程可运行。";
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
      setupTabs();
      setupResize();
    } catch (error) {
      console.error(error);
      $("#statusExplanation").textContent =
        "交互数据加载失败。请通过 GitHub Pages 或本地 HTTP 服务打开本页；直接双击 HTML 时，浏览器可能禁止读取 JSON 文件。";
    }
  }

  initialize();
})();
