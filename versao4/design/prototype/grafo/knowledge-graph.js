// Componente reutilizável de Knowledge Graph sobre a Cytoscape.js (vendor/, sem bundler).
//
// Princípios:
// - Selecionar, filtrar, expandir ou recolher só altera classes e visibilidade; nenhum layout é executado.
// - O layout roda na criação, ao trocar de layout e em "Restaurar layout".
// - A instância é reaproveitável: attach() move o componente para outro contêiner sem perder posições.
//
// Dataset: {id, title, source, types:{tipo:{color,level,size}}, relations:{rel:{label,style}},
//   nodes:[{id,label,type,details?,initial?}], edges:[{id?,source,target,rel,weight,change?}], root?}

const VENDOR = ['cytoscape.min.js', 'layout-base.js', 'cose-base.js', 'cytoscape-fcose.js', 'dagre.min.js', 'cytoscape-dagre.js'];
let engine;

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = src;
    script.onload = resolve;
    script.onerror = () => reject(new Error('Não foi possível carregar ' + src));
    document.head.append(script);
  });
}

export function loadEngine() {
  engine ??= (async () => {
    for (const file of VENDOR) await loadScript(new URL('../vendor/' + file, import.meta.url).href);
    return window.cytoscape;
  })();
  return engine;
}

const esc = value => String(value).replace(/[&<>"']/g, ch => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[ch]));
const fold = text => String(text).normalize('NFD').replace(/[̀-ͯ]/g, '').toLocaleLowerCase('pt-BR');
const token = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

export const layoutCatalog = {
  concentric: {label: 'Concêntrico', kind: 'hub'},
  dagre: {label: 'Hierárquico · Dagre', kind: 'tree'},
  breadthfirst: {label: 'Hierárquico · árvore', kind: 'tree'},
  fcose: {label: 'Força · fCoSE', kind: 'force'},
  cose: {label: 'Força · CoSE', kind: 'force'},
  circle: {label: 'Circular', kind: 'hub'},
};

function layoutOptions(name, ctx, animate) {
  const base = {animate, animationDuration: 350, fit: false, padding: 36};
  switch (name) {
    case 'concentric':
      return {...base, name, concentric: node => node.data('level'), levelWidth: () => 1, minNodeSpacing: 34, spacingFactor: 1.2};
    case 'dagre':
      return {...base, name, rankDir: 'TB', nodeSep: 28, rankSep: 70};
    case 'breadthfirst':
      return {...base, name, directed: true, roots: ctx.roots, spacingFactor: 1.15};
    case 'fcose':
      return {...base, name, quality: 'default', randomize: true, nodeRepulsion: () => 9000, idealEdgeLength: () => 90};
    case 'cose':
      return {...base, name, nodeRepulsion: () => 9000, idealEdgeLength: () => 90, randomize: true};
    default:
      return {...base, name};
  }
}

export async function createKnowledgeGraph(host, dataset, options = {}) {
  const cytoscape = await loadEngine();
  const mode = options.mode || 'viewer';
  const full = mode !== 'viewer';
  const uid = 'kg' + Math.random().toString(36).slice(2, 8);
  const types = dataset.types;
  const relations = dataset.relations || {};
  const typeNames = Object.keys(types);
  const relNames = Object.keys(relations);
  const layoutNames = options.layouts || (mode === 'lab' ? Object.keys(layoutCatalog) : ['concentric', 'dagre', 'fcose', 'cose']);
  const state = {
    layout: options.layout || 'concentric', selected: null, selectedEdge: null, table: false, minWeight: 0,
    hiddenTypes: new Set(), hiddenRels: new Set(), labels: options.labels || 'todos', sizeBy: options.sizeBy || 'tipo',
    weightedEdges: options.weightedEdges ?? true,
  };
  const sources = new Map();   // nó -> conjunto de nós que o revelaram ('init' = visível desde o início)
  const home = new Map();      // posição de origem de cada nó (layout inicial ou primeira revelação)
  const placed = new Set();
  const metrics = {nodes: dataset.nodes.length, edges: dataset.edges.length, layoutMs: 0, buildMs: 0, frameMs: null};
  const t0 = performance.now();

  const root = document.createElement('section');
  root.className = 'kg';
  root.dataset.kg = '';
  root.dataset.mode = mode;
  root.setAttribute('aria-label', 'Knowledge graph · ' + dataset.title);
  const canvasId = uid + '-canvas';
  root.innerHTML =
    '<div class="kg-toolbar" role="toolbar" aria-label="Controles do grafo">' +
      '<label class="kg-search"><span>Buscar entidade</span><input type="search" list="' + uid + '-list" data-kg-search autocomplete="off"></label>' +
      '<datalist id="' + uid + '-list">' + dataset.nodes.map(n => '<option value="' + esc(n.label) + '">').join('') + '</datalist>' +
      '<div class="kg-group" role="group" aria-label="Vista">' +
        '<button type="button" class="action" data-kg-act="center">Centralizar</button>' +
        '<button type="button" class="action" data-kg-act="fit">Ajustar</button>' +
        (full ? '<button type="button" class="action" data-kg-act="restore">Restaurar layout</button>' : '') +
        '<button type="button" class="action" data-kg-act="full" aria-pressed="false">Tela cheia</button>' +
        '<button type="button" class="action" data-kg-act="table" aria-pressed="false">Tabela</button>' +
      '</div>' +
      (full ? '<label class="kg-field"><span>Layout</span><select data-kg-layout>' +
        layoutNames.map(name => '<option value="' + name + '"' + (name === state.layout ? ' selected' : '') + '>' + layoutCatalog[name].label + '</option>').join('') + '</select></label>' : '') +
      (full ? '<details class="kg-filters"><summary>Filtros</summary><div class="kg-filter-body">' +
        '<fieldset><legend>Tipos de nó</legend>' + typeNames.map(t => '<label><input type="checkbox" data-kg-type="' + esc(t) + '" checked> ' + esc(t) + '</label>').join('') + '</fieldset>' +
        (relNames.length ? '<fieldset><legend>Relações</legend>' + relNames.map(r => '<label><input type="checkbox" data-kg-rel="' + esc(r) + '" checked> ' + esc(relations[r].label) + '</label>').join('') + '</fieldset>' : '') +
        '<label class="kg-weight">Peso mínimo <output data-kg-weight-out>0,00</output><input type="range" min="0" max="1" step="0.05" value="0" data-kg-weight aria-label="Peso mínimo das relações"></label>' +
      '</div></details>' : '') +
    '</div>' +
    '<div class="kg-body">' +
      '<div class="kg-stage"><div class="kg-canvas" id="' + canvasId + '" role="img" aria-label="Rede de ' + esc(dataset.title) + '. Use a tabela para a versão textual."></div>' +
        '<div class="kg-zoom" role="group" aria-label="Zoom"><button type="button" data-kg-act="zoom-in" aria-label="Ampliar">+</button><button type="button" data-kg-act="zoom-out" aria-label="Reduzir">−</button></div></div>' +
      '<aside class="kg-panel" aria-live="polite" data-kg-panel></aside>' +
    '</div>' +
    '<div class="kg-legend" aria-label="Legenda">' + typeNames.map(t => '<span><i style="--kg-color:var(' + types[t].color + ')"></i>' + esc(t) + '</span>').join('') +
      (relNames.length ? relNames.map(r => '<span class="kg-rel kg-rel--' + esc(relations[r].style || 'solid') + '"><i></i>' + esc(relations[r].label) + '</span>').join('') : '') +
      (dataset.edges.some(e => e.change) ? [['up', 'Aumentou'], ['down', 'Diminuiu'], ['new', 'Nova'], ['removed', 'Removida'], ['same', 'Estável']].map(([k, l]) => '<span class="kg-chg kg-chg--' + k + '"><i></i>' + l + '</span>').join('') : '') + '</div>' +
    '<div class="kg-table" data-kg-table hidden></div>' +
    '<p class="kg-status" role="status" data-kg-status></p>';
  const $ = selector => root.querySelector(selector);
  const status = text => { $('[data-kg-status]').textContent = text; };

  const colors = {fg: token('--foreground'), muted: token('--muted'), border: token('--border'), accent: token('--accent'),
    primary: token('--primary'), success: token('--success'), danger: token('--danger'), surface: token('--surface')};
  const typeColor = type => token(types[type].color) || colors.primary;

  host.append(root);
  const cy = cytoscape({
    container: $('.kg-canvas'),
    elements: [
      ...dataset.nodes.map(n => ({group: 'nodes', data: {id: n.id, label: n.label, type: n.type, color: typeColor(n.type), level: types[n.type].level ?? 1, size: types[n.type].size ?? 22}, classes: n.id === dataset.root ? 'root' : ''})),
      ...dataset.edges.map((e, i) => ({group: 'edges', data: {id: e.id || 'e' + i, source: e.source, target: e.target, rel: e.rel, weight: e.weight ?? 1, change: e.change || '', w: 2}})),
    ],
    layout: {name: 'preset'},
    minZoom: 0.15, maxZoom: 3.5, boxSelectionEnabled: false,
    style: [
      {selector: 'node', style: {'background-color': 'data(color)', width: 'data(size)', height: 'data(size)', label: 'data(label)', 'font-family': 'Manrope, sans-serif',
        'font-size': 11, color: colors.fg, 'text-valign': 'bottom', 'text-margin-y': 5, 'text-wrap': 'ellipsis', 'text-max-width': 96,
        'border-width': 1.5, 'border-color': colors.primary, 'min-zoomed-font-size': 6, 'text-background-color': colors.surface, 'text-background-opacity': 0.8, 'text-background-padding': 1}},
      {selector: 'node.root', style: {'font-weight': 700}},
      {selector: 'node.nolabel', style: {label: ''}},
      {selector: 'node.pinned', style: {'border-style': 'double', 'border-width': 5}},
      {selector: 'node.dim', style: {opacity: 0.3}},
      {selector: 'node.sel', style: {'border-color': colors.accent, 'border-width': 4}},
      {selector: 'edge', style: {width: 'data(w)', 'line-color': colors.border, 'curve-style': 'bezier', opacity: 0.85}},
      {selector: 'edge[rel = "valoriza"], edge[rel = "dashed"]', style: {'line-style': 'dashed'}},
      {selector: 'edge[rel = "coocorre"]', style: {'line-style': 'dotted'}},
      {selector: 'edge[change = "up"]', style: {'line-color': colors.success}},
      {selector: 'edge[change = "down"]', style: {'line-color': colors.danger}},
      {selector: 'edge[change = "new"]', style: {'line-color': colors.success, 'line-style': 'dashed'}},
      {selector: 'edge[change = "removed"]', style: {'line-color': colors.danger, 'line-style': 'dashed'}},
      {selector: 'edge.dim', style: {opacity: 0.12}},
      {selector: 'edge.nbr', style: {'line-color': colors.primary, opacity: 1}},
      {selector: 'edge.sel', style: {'line-color': colors.accent, width: 5, opacity: 1}},
      {selector: '.off', style: {display: 'none'}},
    ],
  });

  const nodeIndex = new Map(dataset.nodes.map(n => [n.id, n]));
  const isOff = ele => ele.hasClass('off');
  const visibleNodes = () => cy.nodes().filter(n => !isOff(n));
  const visibleEdges = () => cy.edges().filter(e => !isOff(e));

  // --- visibilidade (sem layout) ---
  function applyVisibility() {
    cy.batch(() => {
      cy.nodes().forEach(n => {
        const on = (sources.get(n.id())?.size > 0) && !state.hiddenTypes.has(n.data('type'));
        n.toggleClass('off', !on);
      });
      cy.edges().forEach(e => {
        const on = !isOff(e.source()) && !isOff(e.target()) && !state.hiddenRels.has(e.data('rel')) && e.data('weight') >= state.minWeight;
        e.toggleClass('off', !on);
      });
    });
  }
  function updateSizes() {
    const base = id => types[nodeIndex.get(id).type].size ?? 22;
    cy.batch(() => cy.nodes().forEach(n => {
      const size = state.sizeBy === 'grau' ? 14 + 5 * Math.sqrt(n.degree(false)) : state.sizeBy === 'fixo' ? 20 : base(n.id());
      n.data('size', Math.round(size));
    }));
  }
  function updateEdgeWidths() {
    cy.batch(() => cy.edges().forEach(e => e.data('w', state.weightedEdges ? Math.round((1 + 4 * e.data('weight')) * 10) / 10 : 2)));
  }
  function updateLabels() {
    cy.batch(() => cy.nodes().forEach(n => n.toggleClass('nolabel', state.labels === 'nenhum' || (state.labels === 'selecionados' && !n.hasClass('sel') && !n.hasClass('root')))));
  }

  // --- expansão e recolhimento (preserva posições) ---
  const neighborsOf = id => cy.getElementById(id).neighborhood('node').map(n => n.id());
  function expand(id) {
    const parent = cy.getElementById(id);
    const fresh = [];
    for (const nid of neighborsOf(id)) {
      const set = sources.get(nid) ?? new Set();
      if (!set.size) fresh.push(nid);
      set.add(id);
      sources.set(nid, set);
    }
    expanded.add(id);
    const toPlace = fresh.filter(nid => !placed.has(nid));
    if (toPlace.length) {
      const visible = visibleNodes().filter(n => !fresh.includes(n.id()));
      const centroid = visible.length ? visible.boundingBox() : null;
      const cx = centroid ? (centroid.x1 + centroid.x2) / 2 : 0, cyy = centroid ? (centroid.y1 + centroid.y2) / 2 : 0;
      const p = parent.position();
      const away = Math.hypot(p.x - cx, p.y - cyy) < 4 ? -Math.PI / 2 : Math.atan2(p.y - cyy, p.x - cx);
      const spread = Math.min(Math.PI * 1.7, 0.55 * toPlace.length + 0.3);
      const radius = 80 + 7 * toPlace.length;
      toPlace.forEach((nid, i) => {
        const angle = away - spread / 2 + (toPlace.length === 1 ? spread / 2 : spread * i / (toPlace.length - 1));
        const position = {x: p.x + radius * Math.cos(angle), y: p.y + radius * Math.sin(angle)};
        cy.getElementById(nid).position(position);
        home.set(nid, {...position});
        placed.add(nid);
      });
    }
    applyVisibility();
  }
  function collapse(id) {
    expanded.delete(id);
    for (const nid of neighborsOf(id)) {
      const set = sources.get(nid);
      if (!set || !set.has(id)) continue;
      set.delete(id);
      if (!set.size) { sources.delete(nid); if (expanded.has(nid)) collapse(nid); }
    }
    applyVisibility();
  }
  const expanded = new Set();
  const hiddenNeighbors = id => neighborsOf(id).filter(nid => isOff(cy.getElementById(nid)));

  // --- seleção e painel ---
  function select(id) {
    const node = cy.getElementById(id);
    if (!node.nonempty()) return;
    state.selected = id; state.selectedEdge = null;
    cy.elements().removeClass('sel nbr dim');
    node.addClass('sel');
    node.connectedEdges().addClass('nbr');
    cy.elements().not(node.closedNeighborhood()).addClass('dim');
    if (state.labels === 'selecionados') updateLabels();
    renderPanel();
    status('Selecionado: ' + nodeIndex.get(id).label);
  }
  function selectEdge(edge) {
    state.selectedEdge = edge.id(); state.selected = null;
    cy.elements().removeClass('sel nbr dim');
    edge.addClass('sel');
    renderPanel();
    status('Relação selecionada.');
  }
  function clearSelection() {
    state.selected = state.selectedEdge = null;
    cy.elements().removeClass('sel nbr dim');
    renderPanel();
  }
  function renderPanel() {
    const panel = $('[data-kg-panel]');
    if (state.selectedEdge) {
      const edge = cy.getElementById(state.selectedEdge);
      const rel = relations[edge.data('rel')]?.label || edge.data('rel');
      panel.innerHTML = '<div class="crumb">Relação</div><h3>' + esc(rel) + '</h3><p>' + esc(nodeIndex.get(edge.source().id()).label) + ' → ' + esc(nodeIndex.get(edge.target().id()).label) + '</p>' +
        '<dl class="kg-facts"><dt>Peso</dt><dd>' + String(edge.data('weight')).replace('.', ',') + '</dd>' + (edge.data('change') ? '<dt>Variação</dt><dd>' + esc({up: 'Aumentou', down: 'Diminuiu', new: 'Nova', removed: 'Removida', same: 'Estável'}[edge.data('change')] || edge.data('change')) + '</dd>' : '') + '</dl>' +
        '<p class="muted">' + esc(dataset.source) + '</p>';
      return;
    }
    if (!state.selected) {
      panel.innerHTML = '<div class="crumb">Detalhes</div><p class="muted">' + visibleNodes().length + ' nós · ' + visibleEdges().length + ' relações</p>';
      return;
    }
    const id = state.selected, node = cy.getElementById(id), meta = nodeIndex.get(id);
    const visibleLinks = node.connectedEdges().filter(e => !isOff(e));
    const hidden = hiddenNeighbors(id).length;
    const pinned = node.locked();
    panel.innerHTML = '<div class="crumb">' + esc(meta.type) + '</div><h3>' + esc(meta.label) + '</h3>' +
      (meta.details ? '<p>' + esc(meta.details) + '</p>' : '') +
      '<p class="muted">' + visibleLinks.length + ' relações visíveis' + (hidden ? ' · ' + hidden + ' ocultas' : '') + '</p>' +
      '<div class="kg-actions">' +
        (hidden || expanded.has(id) ? '<button type="button" class="action" data-kg-act="' + (hidden ? 'expand' : 'collapse') + '">' + (hidden ? 'Expandir' : 'Recolher') + ' vizinhança</button>' : '') +
        (full ? '<button type="button" class="action" data-kg-act="pin" aria-pressed="' + pinned + '">' + (pinned ? 'Liberar nó' : 'Fixar nó') + '</button>' : '') +
        '<button type="button" class="action" data-kg-act="focus">Centralizar nó</button>' +
        (options.onOpen && meta.open ? '<button type="button" class="action" data-kg-act="open">' + esc(meta.open) + '</button>' : '') +
      '</div>' +
      (visibleLinks.length ? '<h4>Vizinhos visíveis</h4><ul class="kg-neighbors">' + visibleLinks.map(e => {
        const other = e.source().id() === id ? e.target() : e.source();
        return '<li><button type="button" class="text-button" data-kg-node="' + esc(other.id()) + '">' + esc(nodeIndex.get(other.id()).label) + '</button></li>';
      }).join('') + '</ul>' : '');
  }

  // --- layout ---
  function runLayout(name, eles, animate) {
    const started = performance.now();
    const pinned = cy.nodes('.pinned').map(n => [n, {...n.position()}]);
    const layout = eles.layout(layoutOptions(name, {roots: dataset.root ? '#' + CSS.escape(dataset.root) : undefined}, animate));
    return new Promise(resolve => {
      layout.one('layoutstop', () => {
        pinned.forEach(([n, p]) => n.position(p));
        eles.nodes().forEach(n => home.set(n.id(), {...n.position()}));
        eles.nodes().forEach(n => placed.add(n.id()));
        metrics.layoutMs = Math.round(performance.now() - started);
        options.onMetrics?.(metrics);
        resolve();
      });
      layout.run();
    });
  }
  const currentEles = () => cy.elements().filter(e => !isOff(e));
  // Centraliza pelos próprios nós (cy.center inclui os rótulos, que ficam abaixo, e deslocaria o centro).
  function centerOn(eles) {
    const box = eles.boundingBox({includeLabels: false, includeOverlays: false});
    const z = cy.zoom();
    cy.pan({x: cy.width() / 2 - z * (box.x1 + box.x2) / 2, y: cy.height() / 2 - z * (box.y1 + box.y2) / 2});
  }
  // Ajusta à tela sem ampliar demais grafos pequenos.
  function fitView() {
    const eles = visibleNodes();
    if (!eles.length) return;
    cy.fit(eles, 36);
    if (cy.zoom() > 1.3) { cy.zoom(1.3); centerOn(eles); }
  }

  // --- ações ---
  const controller = {
    cy, root, metrics, state, dataset,
    attach(slot) {
      slot.append(root);
      cy.resize();
    },
    destroy() { cy.destroy(); root.remove(); },
    select, selectEdge, expand, collapse,
    toggleExpand(id) { hiddenNeighbors(id).length ? expand(id) : collapse(id); renderPanel(); renderTable(); },
    pin(id, on = !cy.getElementById(id).locked()) {
      const node = cy.getElementById(id);
      node.toggleClass('pinned', on);
      on ? node.lock() : node.unlock();
      renderPanel();
    },
    center(id) {
      const node = cy.getElementById(id ?? state.selected ?? '');
      const target = node.nonempty() && !isOff(node) ? node : visibleNodes();
      if (target === node && cy.zoom() < 1) cy.zoom(1);
      centerOn(target);
    },
    fit() { fitView(); },
    restore() {
      cy.nodes().forEach(n => { n.unlock(); n.removeClass('pinned'); const h = home.get(n.id()); if (h) n.position(h); });
      fitView();
      renderPanel();
      status('Layout restaurado.');
    },
    async setLayout(name) {
      state.layout = name;
      await runLayout(name, currentEles(), true);
      fitView();
      status('Layout: ' + layoutCatalog[name].label + '.');
    },
    setTypeVisible(type, on) { on ? state.hiddenTypes.delete(type) : state.hiddenTypes.add(type); applyVisibility(); afterFilter(); },
    setRelationVisible(rel, on) { on ? state.hiddenRels.delete(rel) : state.hiddenRels.add(rel); applyVisibility(); afterFilter(); },
    setMinWeight(value) { state.minWeight = value; applyVisibility(); afterFilter(); },
    setLabels(value) { state.labels = value; updateLabels(); },
    setSizeBy(value) { state.sizeBy = value; updateSizes(); },
    setWeightedEdges(value) { state.weightedEdges = value; updateEdgeWidths(); },
    reveal(id) {
      if (!isOff(cy.getElementById(id))) return true;
      // busca em largura a partir dos nós visíveis; expande o caminho até a entidade
      const seen = new Map(visibleNodes().map(n => [n.id(), null]));
      const queue = [...seen.keys()];
      while (queue.length) {
        const current = queue.shift();
        if (current === id) break;
        for (const next of neighborsOf(current)) if (!seen.has(next)) { seen.set(next, current); queue.push(next); }
      }
      if (!seen.has(id)) return false;
      const path = [];
      for (let at = seen.get(id); at; at = seen.get(at)) path.unshift(at);
      path.forEach(expand);
      return !isOff(cy.getElementById(id));
    },
    search(term) {
      const needle = fold(term.trim());
      if (!needle) return null;
      const hit = dataset.nodes.find(n => fold(n.label) === needle) || dataset.nodes.find(n => fold(n.label).includes(needle));
      if (!hit) { status('Nenhuma entidade encontrada.'); return null; }
      if (state.hiddenTypes.has(hit.type)) { status(hit.label + ' está oculta pelo filtro de tipos.'); return null; }
      controller.reveal(hit.id);
      select(hit.id); controller.center(hit.id); renderTable();
      return hit.id;
    },
    snapshot() {
      return {layout: state.layout, selected: state.selected, expanded: [...expanded], pinned: cy.nodes('.pinned').map(n => n.id()),
        visible: visibleNodes().map(n => n.id()), visibleNodes: visibleNodes().length, visibleEdges: visibleEdges().length, zoom: cy.zoom(), pan: cy.pan(),
        positions: Object.fromEntries(cy.nodes().map(n => [n.id(), n.position()]))};
    },
    benchmark(frames = 30) {
      const start = performance.now();
      for (let i = 0; i < frames; i++) { cy.panBy({x: i % 2 ? -4 : 4, y: 0}); cy.forceRender(); }
      metrics.frameMs = Math.round((performance.now() - start) / frames * 10) / 10;
      options.onMetrics?.(metrics);
      return metrics.frameMs;
    },
    apply({expandIds = [], selectId} = {}) {
      expandIds.filter(id => nodeIndex.has(id) && !expanded.has(id)).forEach(id => { controller.reveal(id); expand(id); });
      if (selectId && nodeIndex.has(selectId)) { controller.reveal(selectId); select(selectId); }
      renderTable();
    },
  };

  function afterFilter() {
    if (state.selected && isOff(cy.getElementById(state.selected))) clearSelection();
    renderPanel(); renderTable();
  }

  // --- tabela acessível ---
  function renderTable() {
    const el = $('[data-kg-table]');
    if (el.hidden) return;
    const nodes = visibleNodes().map(n => nodeIndex.get(n.id()));
    const edges = visibleEdges();
    const limit = 120;
    el.innerHTML = '<div class="scroll"><table><caption>Entidades visíveis · ' + esc(dataset.source) + '</caption><thead><tr><th scope="col">Entidade</th><th scope="col">Tipo</th><th scope="col">Relações visíveis</th></tr></thead><tbody>' +
      nodes.slice(0, limit).map(n => '<tr><td><button type="button" class="text-button" data-kg-node="' + esc(n.id) + '" aria-pressed="' + (n.id === state.selected) + '">' + esc(n.label) + '</button></td><td>' + esc(n.type) + '</td><td>' + cy.getElementById(n.id).connectedEdges().filter(e => !isOff(e)).length + '</td></tr>').join('') +
      '</tbody></table></div>' + (nodes.length > limit ? '<p class="muted">Mostrando ' + limit + ' de ' + nodes.length + ' entidades. Use a busca para localizar as demais.</p>' : '') +
      '<div class="scroll"><table><caption>Relações visíveis</caption><thead><tr><th scope="col">Origem</th><th scope="col">Relação</th><th scope="col">Destino</th><th scope="col">Peso</th></tr></thead><tbody>' +
      edges.slice(0, limit).map(e => '<tr><td>' + esc(nodeIndex.get(e.source().id()).label) + '</td><td>' + esc(relations[e.data('rel')]?.label || e.data('rel')) + '</td><td>' + esc(nodeIndex.get(e.target().id()).label) + '</td><td>' + String(e.data('weight')).replace('.', ',') + '</td></tr>').join('') +
      '</tbody></table></div>' + (edges.length > limit ? '<p class="muted">Mostrando ' + limit + ' de ' + edges.length + ' relações.</p>' : '');
  }

  // Enter e o "change" nativo (ao sair do campo ou escolher na lista) dispararam duas buscas; cada termo roda uma vez.
  let lastTerm = '';
  function runSearch(term) {
    if (term === lastTerm) return;
    lastTerm = term;
    controller.search(term);
  }

  // --- eventos de interface ---
  root.addEventListener('click', event => {
    const act = event.target.closest('[data-kg-act]')?.dataset.kgAct;
    const nodeButton = event.target.closest('[data-kg-node]');
    if (nodeButton) { controller.reveal(nodeButton.dataset.kgNode); select(nodeButton.dataset.kgNode); renderTable(); return; }
    if (!act) return;
    const id = state.selected;
    if (act === 'center') controller.center();
    else if (act === 'fit') controller.fit();
    else if (act === 'restore') controller.restore();
    else if (act === 'zoom-in') cy.zoom({level: Math.min(cy.maxZoom(), cy.zoom() * 1.25), renderedPosition: {x: cy.width() / 2, y: cy.height() / 2}});
    else if (act === 'zoom-out') cy.zoom({level: Math.max(cy.minZoom(), cy.zoom() / 1.25), renderedPosition: {x: cy.width() / 2, y: cy.height() / 2}});
    else if (act === 'full') toggleFull();
    else if (act === 'table') {
      const el = $('[data-kg-table]');
      el.hidden = !el.hidden;
      event.target.closest('button').setAttribute('aria-pressed', String(!el.hidden));
      renderTable();
    } else if (act === 'expand' && id) { expand(id); renderPanel(); renderTable(); }
    else if (act === 'collapse' && id) { collapse(id); renderPanel(); renderTable(); }
    else if (act === 'pin' && id) controller.pin(id);
    else if (act === 'focus' && id) controller.center(id);
    else if (act === 'open' && id) options.onOpen?.(nodeIndex.get(id));
  });
  root.addEventListener('change', event => {
    const t = event.target;
    if (t.matches('[data-kg-search]')) runSearch(t.value);
    else if (t.matches('[data-kg-layout]')) controller.setLayout(t.value);
    else if (t.matches('[data-kg-type]')) controller.setTypeVisible(t.dataset.kgType, t.checked);
    else if (t.matches('[data-kg-rel]')) controller.setRelationVisible(t.dataset.kgRel, t.checked);
  });
  root.addEventListener('input', event => {
    if (event.target.matches('[data-kg-weight]')) {
      const value = Number(event.target.value);
      $('[data-kg-weight-out]').textContent = value.toFixed(2).replace('.', ',');
      controller.setMinWeight(value);
    }
  });
  root.addEventListener('keydown', event => {
    if (event.target.matches('[data-kg-search]') && event.key === 'Enter') { event.preventDefault(); runSearch(event.target.value); }
    if (event.key === 'Escape' && root.classList.contains('kg--full')) toggleFull();
  });
  // A Cytoscape guarda a posição do contêiner em cache. Se algo acima do canvas mudar de altura (filtros, tabela, mensagens),
  // o cache fica velho e os cliques erram o alvo; por isso é invalidado a cada nova interação.
  for (const type of ['pointerdown', 'mouseenter', 'touchstart', 'wheel']) {
    $('.kg-canvas').addEventListener(type, () => cy.renderer().invalidateContainerClientCoordsCache(), {capture: true, passive: true});
  }
  cy.on('tap', 'node', event => { select(event.target.id()); renderTable(); });
  cy.on('tap', 'edge', event => selectEdge(event.target));
  cy.on('tap', event => { if (event.target === cy) clearSelection(); });

  function toggleFull() {
    const button = $('[data-kg-act="full"]');
    const natively = root.requestFullscreen && document.fullscreenEnabled;
    const entering = !(document.fullscreenElement === root || root.classList.contains('kg--full'));
    if (natively) {
      (entering ? root.requestFullscreen() : document.exitFullscreen()).catch(() => root.classList.toggle('kg--full', entering));
    } else root.classList.toggle('kg--full', entering);
    button.setAttribute('aria-pressed', String(entering));
    setTimeout(() => cy.resize(), 120);
  }
  document.addEventListener('fullscreenchange', () => {
    const on = document.fullscreenElement === root;
    root.classList.toggle('kg--is-full', on);
    $('[data-kg-act="full"]').setAttribute('aria-pressed', String(on));
    cy.resize();
  });

  // --- inicialização ---
  const initial = new Set(dataset.nodes.filter(n => n.initial || n.id === dataset.root).map(n => n.id));
  if (!initial.size) dataset.nodes.forEach(n => initial.add(n.id));
  initial.forEach(id => sources.set(id, new Set(['init'])));
  applyVisibility(); updateSizes(); updateEdgeWidths(); updateLabels();
  await runLayout(state.layout, currentEles(), false);
  fitView();
  renderPanel();
  metrics.buildMs = Math.round(performance.now() - t0);
  root.__kg = controller;
  return controller;
}
