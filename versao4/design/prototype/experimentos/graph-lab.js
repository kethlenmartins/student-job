// Laboratório de grafos (LAB-03): conjuntos sintéticos de vários tamanhos e comparação histórica por rodada.
// Nenhuma relação aqui representa dado real: são fixtures deterministas, rotuladas como sintéticas.
import {createKnowledgeGraph} from '../grafo/knowledge-graph.js';
import {areaGraph, allAreasGraph, nodeTypes, relationTypes} from '../grafo/data.js';
import {areas} from '../fontes.js';
import {rounds, snapshot} from './data.js';

const e = value => String(value).replace(/[&<>"']/g, ch => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[ch]));
const SEED = 20260;

function prng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function syntheticGraph(size, degree) {
  const random = prng(SEED + size);
  const areaCount = Math.max(3, Math.round(size / 60)), roleCount = Math.max(6, Math.round(size / 5));
  const skillCount = Math.max(8, size - areaCount - roleCount);
  const nodes = [], edges = [], pad = (n, w) => String(n).padStart(w, '0');
  for (let i = 0; i < areaCount; i++) nodes.push({id: 'a' + i, label: 'Área ' + pad(i + 1, 2), type: 'Área', initial: true});
  for (let i = 0; i < roleCount; i++) {
    nodes.push({id: 'c' + i, label: 'Cargo ' + pad(i + 1, 3), type: 'Cargo', initial: true});
    edges.push({source: 'a' + (i % areaCount), target: 'c' + i, rel: 'inclui', weight: 1});
  }
  const skillDegree = [];
  for (let i = 0; i < skillCount; i++) {
    const hard = i % 5 < 3;
    nodes.push({id: 's' + i, label: (hard ? 'Hard ' : 'Soft ') + pad(i + 1, 4), type: hard ? 'Hard skill' : 'Soft skill', initial: true});
    skillDegree.push(1);
  }
  const total = () => skillDegree.reduce((sum, v) => sum + v, 0);
  for (let c = 0; c < roleCount; c++) {
    const chosen = new Set();
    for (let k = 0; k < degree && chosen.size < skillCount; k++) {
      let pick = random() * total(), s = 0;
      while (s < skillCount - 1 && (pick -= skillDegree[s]) > 0) s++;
      if (chosen.has(s)) continue;
      chosen.add(s); skillDegree[s]++;
      const hard = s % 5 < 3;
      edges.push({source: 'c' + c, target: 's' + s, rel: hard ? 'exige' : 'valoriza', weight: Math.round((0.3 + 0.7 * random()) * 20) / 20});
    }
  }
  // toda habilidade fica ligada a ao menos um cargo, para o conjunto não ter nós isolados
  const linked = new Set(edges.filter(edge => edge.target.startsWith('s')).map(edge => edge.target));
  for (let s = 0; s < skillCount; s++) {
    if (linked.has('s' + s)) continue;
    const hard = s % 5 < 3;
    edges.push({source: 'c' + Math.floor(random() * roleCount), target: 's' + s, rel: hard ? 'exige' : 'valoriza', weight: Math.round((0.3 + 0.7 * random()) * 20) / 20});
  }
  return {id: 'sint-' + size, title: 'rede sintética de ' + size + ' nós', source: 'Sintético · semente ' + (SEED + size) + ' · apenas para testar desempenho',
    types: nodeTypes, relations: relationTypes, nodes, edges: edges.map((edge, i) => ({...edge, id: 'e' + i}))};
}

export function historicalGraph(areaId, roundA, roundB) {
  const area = areas.find(item => item.id === areaId);
  const pick = id => { const r = rounds.find(item => item.id === id); return snapshot(r.id, r.versions[1]).filter(row => row.area === area.nome); };
  const rows = {A: pick(roundA), B: pick(roundB)};
  const weights = new Map();
  const note = (key, source, target, rel, side, value) => {
    const entry = weights.get(key) ?? {source, target, rel};
    entry[side] = value;
    weights.set(key, entry);
  };
  const nodes = new Map([['area:' + area.id, {id: 'area:' + area.id, label: area.nome, type: 'Área', initial: true}]]);
  for (const side of ['A', 'B']) {
    const list = rows[side];
    const byRole = Map.groupBy(list, row => row.role);
    for (const [role, roleRows] of byRole) {
      const roleId = 'c:' + role;
      nodes.set(roleId, nodes.get(roleId) ?? {id: roleId, label: role, type: 'Cargo', initial: true});
      note('inclui|' + roleId, 'area:' + area.id, roleId, 'inclui', side, roleRows.length / list.length);
      for (const [kind, field, rel] of [['Hard skill', 'hard', 'exige'], ['Soft skill', 'soft', 'valoriza']]) {
        const counts = new Map();
        roleRows.forEach(row => row[field].forEach(skill => counts.set(skill, (counts.get(skill) ?? 0) + 1)));
        for (const [skill, count] of counts) {
          const id = field + ':' + skill;
          nodes.set(id, nodes.get(id) ?? {id, label: skill, type: kind, initial: true});
          note(rel + '|' + roleId + '|' + id, roleId, id, rel, side, count / roleRows.length);
        }
      }
    }
  }
  const round = id => rounds.find(item => item.id === id).name;
  const edges = [...weights.values()].map((entry, i) => {
    const a = entry.A, b = entry.B;
    const change = a === undefined ? 'new' : b === undefined ? 'removed' : Math.abs(b - a) < 0.04 ? 'same' : b > a ? 'up' : 'down';
    return {id: 'e' + i, source: entry.source, target: entry.target, rel: entry.rel, weight: Math.round((b ?? a) * 100) / 100, change};
  });
  return {id: 'hist-' + area.id, title: area.nome + ' · ' + round(roundA) + ' × ' + round(roundB),
    source: 'Fixtures sintéticas · peso na ' + round(roundB) + ' (na ' + round(roundA) + ' para relações removidas)',
    types: nodeTypes, relations: relationTypes, root: 'area:' + area.id, nodes: [...nodes.values()], edges};
}

const datasets = {
  area: {label: 'Área Dados · fixtures', size: 'pequeno', build: () => areaGraph(areas.find(a => a.id === 'dados'), {expandRoles: true}), layout: 'concentric'},
  areas: {label: 'Todas as áreas · fixtures', size: 'médio', build: () => allAreasGraph(areas), layout: 'fcose'},
  s150: {label: 'Sintético · 150 nós', size: '150', build: s => syntheticGraph(150, s.density), layout: 'fcose', density: true},
  s600: {label: 'Sintético · 600 nós', size: '600', build: s => syntheticGraph(600, s.density), layout: 'concentric', density: true},
  s1500: {label: 'Sintético · 1.500 nós', size: '1500', build: s => syntheticGraph(1500, s.density), layout: 'concentric', density: true},
  historico: {label: 'Comparação histórica', size: 'histórico', build: s => historicalGraph(s.area, s.roundA, s.roundB), layout: 'concentric', history: true},
};

let lab;
export async function mountGraphLab(slot) {
  if (!lab) lab = createLab();
  slot.append(lab.root);
  if (!lab.ready) { lab.ready = true; await lab.load(); }
  else lab.controller?.cy.resize();
}

function createLab() {
  const state = {dataset: 'area', density: 3, area: 'dev', roundA: 'c', roundB: 'd', sizeBy: 'tipo', weighted: true, labels: 'todos'};
  const root = document.createElement('div');
  root.className = 'kg-lab';
  const options = (items, current) => items.map(([value, label]) => '<option value="' + e(value) + '"' + (value === current ? ' selected' : '') + '>' + e(label) + '</option>').join('');
  root.innerHTML =
    '<form class="lab-fields kg-lab-controls" data-lab-form>' +
      '<label>Conjunto<select data-lab="dataset">' + options(Object.entries(datasets).map(([k, v]) => [k, v.label]), state.dataset) + '</select></label>' +
      '<label data-lab-only="density">Densidade<select data-lab="density">' + options([1, 2, 3, 4, 6].map(n => [String(n), n + ' relações por cargo']), String(state.density)) + '</select></label>' +
      '<label data-lab-only="history">Área<select data-lab="area">' + options(areas.map(a => [a.id, a.nome]), state.area) + '</select></label>' +
      '<label data-lab-only="history">Rodada de referência<select data-lab="roundA">' + options(rounds.map(r => [r.id, r.name]), state.roundA) + '</select></label>' +
      '<label data-lab-only="history">Rodada de comparação<select data-lab="roundB">' + options(rounds.map(r => [r.id, r.name]), state.roundB) + '</select></label>' +
      '<label>Tamanho dos nós<select data-lab="sizeBy">' + options([['tipo', 'Por tipo'], ['grau', 'Por conexões'], ['fixo', 'Fixo']], state.sizeBy) + '</select></label>' +
      '<label>Rótulos<select data-lab="labels">' + options([['todos', 'Todos'], ['selecionados', 'Selecionados'], ['nenhum', 'Nenhum']], state.labels) + '</select></label>' +
      '<label class="kg-check"><input type="checkbox" data-lab="weighted" checked> Espessura por peso</label>' +
    '</form>' +
    '<p class="kg-metrics" data-lab-metrics role="status"></p>' +
    '<div class="kg-lab-host" data-lab-host></div>';
  const host = root.querySelector('[data-lab-host]');
  const out = {root, ready: false, controller: null, state};

  const showMetrics = metrics => {
    const frame = metrics.frameMs === null ? '' : ' · quadro ' + String(metrics.frameMs).replace('.', ',') + ' ms';
    root.querySelector('[data-lab-metrics]').innerHTML = e(metrics.nodes.toLocaleString('pt-BR') + ' nós · ' + metrics.edges.toLocaleString('pt-BR') + ' relações · construção ' + metrics.buildMs + ' ms · layout ' + metrics.layoutMs + ' ms' + frame) +
      ' <button type="button" class="action" data-lab-bench>Medir quadros</button>';
  };
  const sync = () => {
    const def = datasets[state.dataset];
    root.querySelectorAll('[data-lab-only]').forEach(el => { el.hidden = !def[el.dataset.labOnly]; });
  };
  out.load = async () => {
    sync();
    out.controller?.destroy();
    host.textContent = 'Carregando…';
    const def = datasets[state.dataset];
    host.textContent = '';
    const dataset = def.build(state);
    out.controller = await createKnowledgeGraph(host, dataset, {
      mode: 'lab', layout: def.layout, sizeBy: state.sizeBy, labels: state.labels, weightedEdges: state.weighted,
      onMetrics: showMetrics,
    });
    showMetrics(out.controller.metrics);
  };
  root.addEventListener('change', event => {
    const key = event.target.dataset.lab;
    if (!key) return;
    const value = event.target.type === 'checkbox' ? event.target.checked : event.target.value;
    state[key] = key === 'density' ? Number(value) : value;
    if (key === 'sizeBy') out.controller?.setSizeBy(value);
    else if (key === 'labels') out.controller?.setLabels(value);
    else if (key === 'weighted') out.controller?.setWeightedEdges(value);
    else out.load();
  });
  root.addEventListener('click', event => {
    if (event.target.closest('[data-lab-bench]')) { out.controller?.benchmark(); showMetrics(out.controller.metrics); }
  });
  root.addEventListener('submit', event => event.preventDefault());
  return out;
}
