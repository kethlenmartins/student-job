// Bancada de revisão de rodadas do CDL: curadoria, qualidade e comparação sobre a versão candidata.
// Todos os dados e estados são simulados. O estado de trabalho é separado da publicação vigente.
import {publicationApi, base} from '../../publicacao.js';
import {buildContext, emptyCuration, ops, curationSummary, goldAsFixtureRows, clone} from './curation.js';
import {areaById, exclusionReasons, fold} from './silver.js';
import {historicalData, sections} from '../history.js';
import {comparisonBars} from '../comparison-bars.js';
import {downloadHistoricalCsv} from '../integrated-history.js';
import {escape as esc, snapshot, rounds as fixtureRounds} from '../data.js';

const MODULES = [['visao', 'Visão geral'], ['vagas', 'Base de vagas'], ['cargos', 'Cargos'], ['competencias', 'Competências'], ['qualidade', 'Qualidade'], ['comparacao', 'Comparação']];
const STATUS = {em_revisao: 'Em revisão', revisada: 'Revisada', aprovada: 'Aprovada', publicada: 'Publicada'};
const STEPS = ['em_revisao', 'revisada', 'aprovada', 'publicada'];
const TITLE_STATE = {pendente: 'Pendente', sugerido: 'Sugerido', aprovado: 'Aprovado', alterado: 'Alterado', agrupado: 'Agrupado'};
const FLAGS = {sem_salario: 'Sem salário', sem_senioridade: 'Senioridade não informada', sem_descricao: 'Sem descrição', sem_cargo: 'Sem cargo canônico', sem_area: 'Sem área', inconsistente: 'Inconsistente', sem_municipio: 'Sem município'};
const fmt = n => Number(n).toLocaleString('pt-BR');
const pct = n => String(n).replace('.', ',') + '%';
const money = n => n === null || n === undefined || n === '' ? '—' : 'R$ ' + fmt(n);
const badge = (text, tone = '') => `<span class="wb-badge ${tone}">${esc(text)}</span>`;
const csv = (header, rows, name) => downloadHistoricalCsv([header, ...rows], name);

const COLUMNS = [
  {key: 'id', label: 'ID', get: r => r.id, on: false},
  {key: 'title', label: 'Título original', get: r => r.title, on: true},
  {key: 'canonical', label: 'Cargo normalizado', get: r => r.canonical ?? '', on: true},
  {key: 'company', label: 'Empresa', get: r => r.company, on: true},
  {key: 'area', label: 'Área', get: r => r.areaTreated ?? '', on: true},
  {key: 'level', label: 'Senioridade', get: r => r.level, on: true},
  {key: 'uf', label: 'UF', get: r => r.uf, on: true},
  {key: 'city', label: 'Município', get: r => r.city ?? '', on: false},
  {key: 'mode', label: 'Modalidade', get: r => r.mode, on: false},
  {key: 'industry', label: 'Setor', get: r => r.industry, on: false},
  {key: 'salary', label: 'Salário', get: r => r.salary ?? '', on: false, num: true},
  {key: 'skills', label: 'Competências', get: r => [...r.hard, ...r.soft].join(' | '), on: false},
  {key: 'status', label: 'Situação', get: r => ({elegivel: 'Elegível', pendente: 'Classificação pendente', excluido: 'Excluída'}[r.eligibility]), on: true},
  {key: 'reason', label: 'Motivo de exclusão', get: r => r.reasonLabel, on: false},
];

const registry = new Map();

export async function mountWorkbench(slot, options) {
  const key = options.round.id;
  let controller = registry.get(key);
  if (!controller) {
    controller = createWorkbench(options);
    registry.set(key, controller);
    slot.append(controller.root);
    await controller.load(options.version);
  } else {
    controller.options = options;
    slot.append(controller.root);
    if (options.version !== controller.version) await controller.load(options.version);
    else controller.render();
  }
  return controller;
}

function createWorkbench(initial) {
  const root = document.createElement('section');
  root.className = 'wb';
  root.dataset.wb = '';
  const ui = {
    module: 'visao', message: '', saving: false, loading: true,
    vagas: {q: '', f: {}, sort: {key: 'title', dir: 1}, page: 0, size: 25, cols: new Set(COLUMNS.filter(c => c.on).map(c => c.key)), selected: new Set(), inspect: null},
    cargos: {q: '', status: '', area: '', selected: new Set(), newName: '', newArea: ''},
    termos: {q: '', facet: '', selected: new Set()},
    comparacao: {against: 'vigente'},
  };
  const published = new Map();
  const self = {root, options: initial, version: initial.version, work: null, curation: emptyCuration(), ctx: null, ui};
  let queue = Promise.resolve();

  const ro = () => self.work?.published || self.work?.status === 'publicada';
  const roundKey = () => self.options.round.id + ':' + self.version;

  function rebuild() { self.ctx = buildContext(self.options.round.id, self.version, self.curation); }

  self.load = async version => {
    self.version = version;
    ui.loading = true; self.render();
    const work = await publicationApi('cdl/work?round=' + encodeURIComponent(self.options.round.id) + '&version=' + encodeURIComponent(version));
    self.work = work;
    self.curation = {...emptyCuration(), ...clone(work.curation || {})};
    ui.vagas.selected.clear(); ui.cargos.selected.clear(); ui.termos.selected.clear(); ui.vagas.inspect = null; ui.vagas.page = 0;
    rebuild();
    ui.loading = false; ui.message = '';
    self.render();
  };

  // ---- persistência do estado de trabalho (sequencial) ----
  function commit(next, successMessage = '') {
    if (ro()) return;
    self.curation = next; rebuild(); ui.saving = true; ui.message = successMessage; self.render();
    const body = {round: self.options.round.id, version: self.version, curation: next, blockers: self.ctx.indicators.blockers.length};
    queue = queue.then(() => publicationApi('cdl/work', body)).then(result => {
      self.work = {...self.work, status: result.status, rev: result.rev};
      ui.saving = false;
      if (result.invalidated) ui.message = 'A alteração invalidou a revisão ou a aprovação anterior desta versão. Revise novamente.';
      self.options.onChange?.();
      self.render();
    }).catch(error => { ui.saving = false; ui.message = error.message; self.render(); });
  }
  async function transition(path, body, message) {
    try {
      const result = await publicationApi(path, {round: self.options.round.id, version: self.version, ...body});
      void result;
      self.work = await publicationApi('cdl/work?round=' + encodeURIComponent(self.options.round.id) + '&version=' + encodeURIComponent(self.version));
      ui.message = message;
      self.options.onChange?.();
    } catch (error) { ui.message = error.message; }
    self.render();
  }

  // ---- filtros da base de vagas ----
  function filteredRows() {
    const {q, f} = ui.vagas;
    const needle = fold(q.trim());
    const rows = self.ctx.rows.filter(r => {
      if (f.status && r.eligibility !== f.status) return false;
      if (f.reason && r.reason !== f.reason) return false;
      if (f.area && r.areaTreated !== f.area) return false;
      if (f.level && r.level !== f.level) return false;
      if (f.uf && r.uf !== f.uf) return false;
      if (f.mode && r.mode !== f.mode) return false;
      if (f.flag && !r.flags.includes(f.flag)) return false;
      if (f.title && r.title !== f.title) return false;
      if (f.canonical && r.canonical !== f.canonical) return false;
      if (needle && !fold([r.title, r.canonical, r.company, r.areaTreated, r.uf, r.city, r.industry, r.description].join(' ')).includes(needle)) return false;
      return true;
    });
    const col = COLUMNS.find(c => c.key === ui.vagas.sort.key) ?? COLUMNS[1];
    return rows.sort((a, b) => {
      const x = col.get(a), y = col.get(b);
      const result = col.num ? (Number(x || -1) - Number(y || -1)) : String(x).localeCompare(String(y), 'pt-BR');
      return result * ui.vagas.sort.dir || a.id.localeCompare(b.id);
    });
  }

  // ---- renderização ----
  self.render = () => {
    const focus = document.activeElement?.closest?.('[data-wb]') === root ? document.activeElement : null;
    const field = focus?.dataset?.wbField;
    const caret = focus?.selectionStart;
    root.innerHTML = ui.loading ? '<p class="muted">Carregando revisão…</p>' : `${head()}${tabs()}<div class="wb-body">${panel()}</div>${dialogs()}`;
    if (field) {
      const again = root.querySelector(`[data-wb-field="${field}"]`);
      if (again) { again.focus({preventScroll: true }); if (caret !== undefined && again.setSelectionRange) try { again.setSelectionRange(caret, caret); } catch { /* input sem seleção */ } }
    }
  };

  function head() {
    const {round} = self.options;
    const status = self.work.status, readOnly = ro();
    const blockers = self.ctx.indicators.blockers;
    const versions = round.versions;
    const previewHref = `${base}/?preview=1&round=${encodeURIComponent(round.id)}&version=${encodeURIComponent(self.version)}`;
    const steps = STEPS.map((step, i) => `<li${step === status ? ' aria-current="step"' : ''} class="${STEPS.indexOf(status) > i ? 'done' : ''}">${STATUS[step]}</li>`).join('');
    const actions = readOnly ? '' : {
      em_revisao: `<button class="action" data-wb-act="mark"${blockers.length ? ' disabled' : ''}>Marcar como revisada</button>`,
      revisada: '<button class="action primary" data-wb-act="approve-open">Aprovar</button><button class="action" data-wb-act="reopen">Reabrir revisão</button>',
      aprovada: '<button class="action primary" data-wb-act="publish-open">Publicar</button><button class="action" data-wb-act="reopen">Reabrir revisão</button>',
    }[status] || '';
    return `<header class="wb-head">
      <div class="wb-head-row"><a href="#/publicacoes">← Publicações</a>
        <h2>${esc(round.name)}</h2>
        <label>Versão<select data-wb-version aria-label="Versão em revisão"${readOnly ? ' disabled' : ''}>${versions.map(v => `<option${v === self.version ? ' selected' : ''}>${esc(v)}</option>`).join('')}</select></label>
        <span class="wb-saving" role="status">${ui.saving ? 'Salvando…' : ''}</span></div>
      <div class="wb-head-row wb-bar"><ol class="wb-steps" aria-label="Fluxo da revisão">${steps}</ol>
        <div class="wb-actions"><a class="action" href="${previewHref}" target="_blank" rel="noopener">Pré-visualizar</a>
          <button class="action" data-wb-act="export-gold">Exportar Gold</button>${actions}</div></div>
      ${!readOnly && status === 'em_revisao' && blockers.length ? `<p class="wb-hint">${blockers.length} ${blockers.length === 1 ? 'bloqueador impede' : 'bloqueadores impedem'} a revisão: ${blockers.map(b => `<button class="text-button" data-wb-act="goto" data-module="${b.target.module}" data-filter="${b.target.filter ?? ''}">${esc(b.label)} (${b.count})</button>`).join(', ')}.</p>` : ''}
      ${readOnly ? '<p class="wb-hint">Versão publicada: somente leitura.</p>' : ''}
      <p class="wb-message" role="status">${esc(ui.message)}</p></header>`;
  }

  const tabs = () => `<nav class="wb-tabs" aria-label="Módulos da revisão">${MODULES.map(([id, label]) =>
    `<button type="button" data-wb-act="module" data-module="${id}"${ui.module === id ? ' aria-current="page"' : ''}>${label}${id === 'cargos' && self.ctx.indicators.pendingTitles ? ` ${badge(self.ctx.indicators.pendingTitles, 'warn')}` : ''}${id === 'competencias' && self.ctx.indicators.waitingTerms ? ` ${badge(self.ctx.indicators.waitingTerms)}` : ''}</button>`).join('')}</nav>`;

  function panel() {
    switch (ui.module) {
      case 'vagas': return vagas();
      case 'cargos': return cargos();
      case 'competencias': return competencias();
      case 'qualidade': return qualidade();
      case 'comparacao': return comparacao();
      default: return visao();
    }
  }

  // ---- Visão geral ----
  function visao() {
    const i = self.ctx.indicators, {round} = self.options;
    const facts = [['Rodada', round.name], ['Versão', self.version], ['Status', STATUS[self.work.status]], ['Período de coleta', self.ctx.silver.period + ' · sintético'],
      ['Registros na Silver', fmt(i.silver)], ['Elegíveis', fmt(i.eligible)], ['Excluídos', fmt(i.excluded)], ['Vagas na Gold', fmt(i.gold)], ['Cargos normalizados', fmt(i.canonicalCount)], ['Pendências', fmt(i.blockers.reduce((s, b) => s + b.count, 0) + i.waitingTerms)]];
    const byArea = Object.entries(self.ctx.gold.reduce((acc, r) => ({...acc, [r.areaTreated ?? 'Sem área']: (acc[r.areaTreated ?? 'Sem área'] ?? 0) + 1}), {})).sort((a, b) => b[1] - a[1]);
    const max = Math.max(1, ...byArea.map(a => a[1]));
    return `<div class="wb-grid">
      <dl class="wb-facts">${facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
      <section class="wb-card"><h3>Pendências</h3>${i.blockers.length ? `<ul class="wb-list">${i.blockers.map(b => `<li>${badge('Bloqueador', 'bad')} <button class="text-button" data-wb-act="goto" data-module="${b.target.module}" data-filter="${b.target.filter ?? ''}">${esc(b.label)}</button> <strong>${b.count}</strong></li>`).join('')}</ul>` : '<p class="muted">Nenhum bloqueador.</p>'}
        ${i.info.length ? `<ul class="wb-list">${i.info.map(b => `<li>${badge('Informativo')} <button class="text-button" data-wb-act="investigate" data-id="${b.id}">${esc(b.label)}</button> <strong>${fmt(b.count)}</strong></li>`).join('')}</ul>` : ''}</section>
      <section class="wb-card"><h3>Cobertura</h3><ul class="wb-cover">${i.coverage.map(c => `<li><button class="text-button" data-wb-act="cover" data-label="${esc(c.label)}"${c.filter && c.count < c.total ? '' : ' disabled'}><span>${esc(c.label)}</span><i style="--w:${c.pct}%"></i><strong>${pct(c.pct)}</strong></button></li>`).join('')}</ul></section>
      <section class="wb-card"><h3>Vagas na Gold por área</h3><ul class="wb-bars">${byArea.map(([name, n]) => `<li><span>${esc(name)}</span><i style="--w:${n / max * 100}%"></i><strong>${fmt(n)}</strong></li>`).join('')}</ul></section>
    </div>`;
  }

  // ---- Base de vagas ----
  function vagas() {
    const v = ui.vagas, rows = filteredRows();
    const pages = Math.max(1, Math.ceil(rows.length / v.size));
    v.page = Math.min(v.page, pages - 1);
    const slice = rows.slice(v.page * v.size, (v.page + 1) * v.size);
    const cols = COLUMNS.filter(c => v.cols.has(c.key));
    const opts = (items, current) => `<option value="">Todos</option>${items.map(([val, label]) => `<option value="${esc(val)}"${val === current ? ' selected' : ''}>${esc(label)}</option>`).join('')}`;
    const uniq = key => [...new Set(self.ctx.rows.map(r => r[key]).filter(Boolean))].sort((a, b) => String(a).localeCompare(String(b), 'pt-BR'));
    const filter = (name, label, items) => `<label>${label}<select data-wb-filter="${name}">${opts(items, v.f[name])}</select></label>`;
    const active = Object.entries(v.f).filter(([, val]) => val);
    const inspected = v.inspect && self.ctx.rows.find(r => r.id === v.inspect);
    return `<div class="wb-layout${inspected ? ' with-side' : ''}"><div>
      <div class="wb-toolbar">
        <label class="wb-search">Buscar<input type="search" data-wb-field="vagas-q" data-wb-input="vagas-q" value="${esc(v.q)}"></label>
        ${filter('status', 'Situação', [['elegivel', 'Elegível'], ['pendente', 'Classificação pendente'], ['excluido', 'Excluída']])}
        ${filter('reason', 'Motivo', Object.entries(exclusionReasons))}
        ${filter('area', 'Área', uniq('areaTreated').map(a => [a, a]))}
        ${filter('level', 'Senioridade', uniq('level').map(a => [a, a]))}
        ${filter('uf', 'UF', uniq('uf').map(a => [a, a]))}
        ${filter('mode', 'Modalidade', uniq('mode').map(a => [a, a]))}
        ${filter('flag', 'Indicador', Object.entries(FLAGS))}
        <details class="wb-columns"><summary>Colunas</summary><div>${COLUMNS.map(c => `<label><input type="checkbox" data-wb-col="${c.key}"${v.cols.has(c.key) ? ' checked' : ''}> ${c.label}</label>`).join('')}</div></details>
      </div>
      ${active.length ? `<p class="wb-chips">${active.map(([k, val]) => badge(`${k === 'flag' ? FLAGS[val] : k === 'reason' ? exclusionReasons[val] : val}`)).join(' ')} <button class="text-button" data-wb-act="clear-vagas">Limpar filtros</button></p>` : ''}
      <div class="wb-bulk"><strong>${fmt(rows.length)}</strong> de ${fmt(self.ctx.rows.length)} registros${v.selected.size ? ` · ${v.selected.size} selecionados` : ''}
        <button class="action" data-wb-act="export-selected"${v.selected.size ? '' : ' disabled'}>Exportar selecionados</button>
        <button class="action" data-wb-act="export-filtered">Exportar filtrados</button>
        ${v.selected.size ? '<button class="action" data-wb-act="clear-selection">Limpar seleção</button>' : ''}</div>
      <div class="scroll"><table class="wb-table"><caption class="sr">Base de vagas</caption><thead><tr><th scope="col"><input type="checkbox" aria-label="Selecionar a página" data-wb-act="select-page"${slice.length && slice.every(r => v.selected.has(r.id)) ? ' checked' : ''}></th>
        ${cols.map(c => `<th scope="col" aria-sort="${v.sort.key === c.key ? (v.sort.dir > 0 ? 'ascending' : 'descending') : 'none'}"><button class="text-button" data-wb-act="sort" data-key="${c.key}">${c.label}${v.sort.key === c.key ? (v.sort.dir > 0 ? ' ▲' : ' ▼') : ''}</button></th>`).join('')}</tr></thead>
        <tbody>${slice.map(r => `<tr class="${r.eligibility}${r.id === v.inspect ? ' current' : ''}"><td><input type="checkbox" aria-label="Selecionar ${esc(r.id)}" data-wb-select="${esc(r.id)}"${v.selected.has(r.id) ? ' checked' : ''}></td>
          ${cols.map(c => c.key === 'title' ? `<td><button class="text-button" data-wb-act="inspect" data-id="${esc(r.id)}">${esc(r.title)}</button></td>` : c.key === 'status' ? `<td>${badge(c.get(r), r.eligibility === 'excluido' ? 'bad' : r.eligibility === 'pendente' ? 'warn' : '')}</td>` : c.key === 'salary' ? `<td>${money(r.salary)}</td>` : `<td>${esc(c.get(r))}</td>`).join('')}</tr>`).join('') || `<tr><td colspan="${cols.length + 1}">Nenhum registro com esses filtros.</td></tr>`}</tbody></table></div>
      <div class="wb-pager"><button class="action" data-wb-act="page" data-dir="-1"${v.page === 0 ? ' disabled' : ''}>Anterior</button><span>Página ${v.page + 1} de ${pages}</span><button class="action" data-wb-act="page" data-dir="1"${v.page >= pages - 1 ? ' disabled' : ''}>Próxima</button>
        <label>Linhas<select data-wb-size>${[25, 50, 100].map(n => `<option${n === v.size ? ' selected' : ''}>${n}</option>`).join('')}</select></label></div>
    </div>${inspected ? inspector(inspected) : ''}</div>`;
  }

  function inspector(r) {
    const rowsOf = [['Título', r.title, r.canonical ?? '—'], ['Área', r.areaOriginal ?? '—', r.areaTreated ?? '—'], ['Senioridade', r.level, r.level], ['UF', r.uf, r.uf], ['Município', r.city ?? '—', r.city ?? '—'],
      ['Modalidade', r.mode, r.mode], ['Setor', r.industry, r.industry], ['Salário', money(r.salary), money(r.salary)]];
    return `<aside class="wb-side" aria-label="Detalhe da vaga"><div class="wb-side-head"><h3>${esc(r.id)}</h3><button class="action" data-wb-act="close-inspect">Fechar</button></div>
      <p>${badge({elegivel: 'Elegível', pendente: 'Classificação pendente', excluido: 'Excluída'}[r.eligibility], r.eligibility === 'excluido' ? 'bad' : r.eligibility === 'pendente' ? 'warn' : '')}${r.reasonLabel ? ' ' + esc(r.reasonLabel) : ''}</p>
      <table class="wb-table"><thead><tr><th scope="col">Atributo</th><th scope="col">Original</th><th scope="col">Tratado</th></tr></thead><tbody>
        ${rowsOf.map(([k, a, b]) => `<tr${a !== b ? ' class="changed"' : ''}><th scope="row">${k}</th><td>${esc(a)}</td><td>${esc(b)}</td></tr>`).join('')}
        <tr><th scope="row">Empresa</th><td colspan="2">${esc(r.company)}</td></tr></tbody></table>
      <h4>Competências</h4><p>${[...r.hard, ...r.soft].map(s => badge(s)).join(' ') || '<span class="muted">Nenhuma</span>'}</p>
      <h4>Descrição <span class="muted">(sintética)</span></h4><p>${r.description ? esc(r.description) : '<span class="muted">Ausente</span>'}</p>
      ${r.eligibility !== 'excluido' ? `<button class="action" data-wb-act="open-title" data-title="${esc(r.title)}">Ver título em Cargos</button>` : ''}</aside>`;
  }

  // ---- Cargos ----
  function cargos() {
    const c = ui.cargos, {titles, canonicals, canonicalMap} = self.ctx;
    const needle = fold(c.q.trim());
    const list = titles.filter(t => (!needle || fold(t.title + ' ' + (t.canonical ?? '')).includes(needle)) &&
      (!c.status || (c.status === 'sem_area' ? t.canonical && !t.area : (t.canonical ? t.state : 'pendente') === c.status)) && (!c.area || t.area === c.area));
    const names = Object.keys(canonicalMap).sort((a, b) => a.localeCompare(b, 'pt-BR'));
    const editable = !ro();
    const canonicalSelect = (value, attrs) => `<select ${attrs} aria-label="Cargo canônico"><option value="">Selecionar…</option>${names.map(n => `<option${n === value ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select>`;
    const areaSelect = (value, attrs) => `<select ${attrs} aria-label="Área"><option value="">Sem área</option>${Object.values(areaById).map(a => `<option value="${a.id}"${a.id === value ? ' selected' : ''}>${esc(a.nome)}</option>`).join('')}</select>`;
    return `<div class="wb-toolbar">
        <label class="wb-search">Buscar título<input type="search" data-wb-field="cargos-q" data-wb-input="cargos-q" value="${esc(c.q)}"></label>
        <label>Situação<select data-wb-cargos-filter="status"><option value="">Todas</option>${['pendente', 'sugerido', 'aprovado', 'alterado', 'agrupado'].map(s => `<option value="${s}"${c.status === s ? ' selected' : ''}>${TITLE_STATE[s]}</option>`).join('')}<option value="sem_area"${c.status === 'sem_area' ? ' selected' : ''}>Sem área</option></select></label>
        <label>Área<select data-wb-cargos-filter="area"><option value="">Todas</option>${Object.values(areaById).map(a => `<option${c.area === a.nome ? ' selected' : ''}>${esc(a.nome)}</option>`).join('')}</select></label></div>
      ${editable ? `<div class="wb-bulk"><strong>${c.selected.size}</strong> selecionados
        <button class="action" data-wb-act="approve-titles"${c.selected.size ? '' : ' disabled'}>Aprovar selecionados</button>
        ${canonicalSelect('', 'data-wb-group-target')}<button class="action" data-wb-act="group-titles"${c.selected.size ? '' : ' disabled'}>Agrupar em…</button></div>` : ''}
      <div class="scroll"><table class="wb-table"><caption class="sr">Títulos originais e cargos canônicos</caption><thead><tr><th scope="col"></th><th scope="col">Título original</th><th scope="col">Vagas</th><th scope="col">Sugestão</th><th scope="col">Cargo canônico</th><th scope="col">Área</th><th scope="col">Situação</th><th scope="col">Ações</th></tr></thead>
        <tbody>${list.map(t => `<tr class="${t.canonical ? '' : 'pendente'}"><td>${editable ? `<input type="checkbox" aria-label="Selecionar ${esc(t.title)}" data-wb-title-select="${esc(t.title)}"${c.selected.has(t.title) ? ' checked' : ''}>` : ''}</td>
          <td>${esc(t.title)}</td><td>${fmt(t.count)}</td><td>${t.suggested ? esc(t.suggested) : '<span class="muted">Sem sugestão</span>'}</td>
          <td>${editable ? canonicalSelect(t.canonical ?? '', `data-wb-title-canonical="${esc(t.title)}"`) : esc(t.canonical ?? '—')}</td>
          <td>${t.area ? esc(areaById[t.area].nome) : badge('Sem área', t.canonical ? 'bad' : '')}</td><td>${badge(TITLE_STATE[t.canonical ? t.state : 'pendente'], t.canonical ? '' : 'warn')}</td>
          <td><div class="wb-row-actions">${editable && t.canonical && t.state === 'sugerido' ? `<button class="action" data-wb-act="approve-title" data-title="${esc(t.title)}">Aprovar</button>` : ''}<button class="action" data-wb-act="view-title" data-title="${esc(t.title)}">Ver vagas</button></div></td></tr>`).join('') || '<tr><td colspan="8">Nenhum título com esses filtros.</td></tr>'}</tbody></table></div>
      <h3>Cargos canônicos</h3>
      ${editable ? `<form class="wb-create" data-wb-create><label>Novo cargo canônico<input data-wb-field="cargos-new" data-wb-input="cargos-new" value="${esc(c.newName)}" required></label>${areaSelect(c.newArea, 'data-wb-new-area')}
        <button class="action" type="submit">Criar</button><button class="action" type="submit" data-wb-and-group${c.selected.size ? '' : ' disabled'}>Criar e agrupar selecionados</button></form>` : ''}
      <div class="scroll"><table class="wb-table"><caption class="sr">Cargos canônicos</caption><thead><tr><th scope="col">Cargo</th><th scope="col">Área</th><th scope="col">Origem</th><th scope="col">Títulos</th><th scope="col">Vagas</th><th scope="col"></th></tr></thead>
        <tbody>${canonicals.map(k => `<tr><td>${esc(k.name)}</td><td>${editable ? areaSelect(k.area, `data-wb-canonical-area="${esc(k.name)}"`) : esc(k.area ? areaById[k.area].nome : '—')}</td><td>${k.created ? 'Criado na revisão' : 'Base'}</td><td>${k.titles}</td><td>${fmt(k.jobs)}</td>
          <td><button class="action" data-wb-act="view-canonical" data-name="${esc(k.name)}">Ver vagas</button></td></tr>`).join('')}</tbody></table></div>`;
  }

  // ---- Competências ----
  const TERM_FACETS = [['', 'Todos'], ['aguardando', 'Aguardando revisão'], ['candidato', 'Candidatos'], ['sinonimo', 'Possíveis sinônimos'], ['ambiguo', 'Ambíguos'], ['rejeitado', 'Rejeitados']];
  function competencias() {
    const t = ui.termos, editable = !ro();
    const needle = fold(t.q.trim());
    const list = self.ctx.terms.filter(term => (!needle || fold(term.term).includes(needle)) && (
      !t.facet || (t.facet === 'aguardando' ? term.undecided : t.facet === 'rejeitado' ? term.rejected : term.kind === t.facet)));
    const decisionLabel = term => !term.decision ? (term.kind === 'rejeitado' ? badge('Rejeitado', 'muted') : badge('Aguardando', 'warn'))
      : term.decision.state === 'novo' ? badge('Nova competência', 'ok') : term.decision.state === 'associado' ? badge('Associado a ' + term.decision.target, 'ok') : badge('Rejeitado', 'muted');
    const kindLabel = {sinonimo: 'Possível sinônimo', ambiguo: 'Ambíguo', candidato: 'Candidato', rejeitado: 'Rejeitado'};
    const skillOptions = self.ctx.existingSkills.map(s => `<option value="${esc(s.category + ':' + s.name)}">${esc(s.name)}</option>`).join('');
    return `<section class="wb-card"><h3>Palavras-chave da coleta</h3>
        <div class="scroll"><table class="wb-table"><caption class="sr">Palavras-chave usadas nas buscas</caption><thead><tr><th scope="col">Palavra-chave</th><th scope="col">Área</th><th scope="col">Registros</th></tr></thead>
        <tbody>${self.ctx.keywordRows.map(k => `<tr><td>${esc(k.keyword)}</td><td>${esc(k.area)}</td><td>${fmt(k.records)}</td></tr>`).join('')}</tbody></table></div></section>
      <h3>Competências identificadas nas descrições</h3>
      <div class="wb-toolbar"><label class="wb-search">Buscar termo<input type="search" data-wb-field="termos-q" data-wb-input="termos-q" value="${esc(t.q)}"></label>
        <div class="wb-facets" role="group" aria-label="Situação do termo">${TERM_FACETS.map(([id, label]) => `<button class="action" type="button" data-wb-act="term-facet" data-facet="${id}" aria-pressed="${t.facet === id}">${label}</button>`).join('')}</div></div>
      ${editable ? `<div class="wb-bulk"><strong>${t.selected.size}</strong> selecionados <button class="action" data-wb-act="terms-approve"${t.selected.size ? '' : ' disabled'}>Aprovar selecionados</button><button class="action" data-wb-act="terms-reject"${t.selected.size ? '' : ' disabled'}>Rejeitar selecionados</button></div>` : ''}
      <div class="scroll"><table class="wb-table"><caption class="sr">Termos candidatos a competência</caption><thead><tr><th scope="col"></th><th scope="col">Termo</th><th scope="col">Tipo</th><th scope="col">Situação</th><th scope="col">Vagas</th><th scope="col">Cargos</th><th scope="col">Áreas</th><th scope="col">Ações</th></tr></thead>
        <tbody>${list.map(term => `<tr><td>${editable ? `<input type="checkbox" aria-label="Selecionar ${esc(term.term)}" data-wb-term-select="${term.id}"${t.selected.has(term.id) ? ' checked' : ''}>` : ''}</td>
          <td><strong>${esc(term.term)}</strong>${term.note ? `<br><span class="muted">${esc(term.note)}</span>` : ''}<details><summary>Contexto</summary>${term.examples.map(x => `<p class="wb-example">${esc(x)} <span class="muted">Exemplo sintético</span></p>`).join('') || '<p class="muted">Sem ocorrências.</p>'}</details></td>
          <td>${kindLabel[term.kind]}${term.target ? `<br><span class="muted">sugere ${esc(term.target)}</span>` : ''}</td><td>${decisionLabel(term)}</td><td>${fmt(term.frequency)}</td>
          <td>${esc(term.roles.slice(0, 3).join(', '))}${term.roles.length > 3 ? ` +${term.roles.length - 3}` : ''}</td><td>${esc(term.areaNames.join(', '))}</td>
          <td>${editable ? `<div class="wb-row-actions">${term.decision ? `<button class="action" data-wb-act="term-undo" data-id="${term.id}">Desfazer</button>` : `
            <button class="action" data-wb-act="term-approve" data-id="${term.id}">Aprovar</button>
            <button class="action" data-wb-act="term-reject" data-id="${term.id}">Rejeitar</button>
            <select data-wb-term-link="${term.id}" aria-label="Associar ${esc(term.term)} a uma competência"><option value="">Associar a…</option>${skillOptions}</select>`}</div>` : ''}</td></tr>`).join('') || '<tr><td colspan="8">Nenhum termo com esses filtros.</td></tr>'}</tbody></table></div>
      <details><summary>Competências existentes (${self.ctx.existingSkills.length})</summary><p>${self.ctx.existingSkills.map(s => badge(s.name)).join(' ')}</p></details>`;
  }

  // ---- Qualidade ----
  function qualidade() {
    const i = self.ctx.indicators;
    const row = (item, kind) => `<li>${badge(kind === 'bad' ? 'Bloqueador' : 'Informativo', kind)} <strong>${esc(item.label)}</strong> <span>${fmt(item.count)}</span>${item.detail ? ` <span class="muted">${esc(item.detail)}</span>` : ''}
      <button class="action" data-wb-act="${kind === 'bad' ? 'goto' : 'investigate'}" data-id="${item.id}" data-module="${item.target.module}" data-filter="${item.target.filter ?? ''}">${kind === 'bad' ? 'Resolver' : 'Investigar'}</button></li>`;
    return `<div class="wb-grid">
      <section class="wb-card"><h3>Bloqueadores</h3>${i.blockers.length ? `<ul class="wb-list">${i.blockers.map(b => row(b, 'bad')).join('')}</ul>` : '<p class="muted">Nenhum bloqueador.</p>'}</section>
      <section class="wb-card"><h3>Informativos</h3><ul class="wb-list">${i.info.map(b => row(b, '')).join('')}</ul><p class="muted">A ausência de salário não é erro nem bloqueia a aprovação.</p></section>
      <section class="wb-card"><h3>Cobertura por atributo</h3><ul class="wb-cover">${i.coverage.map(c => `<li><button class="text-button" data-wb-act="cover" data-label="${esc(c.label)}"${c.filter && c.count < c.total ? '' : ' disabled'}><span>${esc(c.label)}</span><i style="--w:${c.pct}%"></i><strong>${pct(c.pct)}</strong></button></li>`).join('')}</ul></section>
      <section class="wb-card"><h3>Registros excluídos</h3><ul class="wb-list">${i.reasons.map(r => `<li><strong>${esc(r.label)}</strong> <span>${fmt(r.count)}</span> ${r.count ? `<button class="action" data-wb-act="reason" data-key="${r.key}">Investigar</button>` : ''}</li>`).join('')}</ul></section>
      <section class="wb-card"><h3>Geografia e salário</h3><dl class="wb-facts"><div><dt>UFs cobertas</dt><dd>${i.geo.ufs} de ${i.geo.total}</dd></div><div><dt>Sem município</dt><dd>${fmt(i.geo.noCity)}</dd></div><div><dt>Cobertura salarial</dt><dd>${pct(i.salary.pct)}</dd></div></dl>
        <button class="action" data-wb-act="investigate" data-id="sem_salario">Ver vagas sem salário</button></section></div>`;
  }

  // ---- Comparação ----
  const COMPARE_KEYS = ['panorama', 'areas', 'cargos', 'senioridade', 'hard', 'soft', 'ingles', 'ia', 'remuneracao', 'geografia', 'modalidade'];
  function comparisonOptions() {
    const options = [['vigente', 'Publicação vigente']];
    for (const round of self.options.getCatalog().rounds.filter(r => ['alfa', 'beta'].includes(r.id))) {
      for (const version of round.versions) if (!(round.id === self.options.round.id && version === self.version)) options.push([round.id + ':' + version, round.name + ' · ' + version]);
    }
    return options;
  }
  function candidateSnapshot() {
    const gold = self.ctx.gold, total = gold.length || 1;
    const by = list => list.reduce((m, k) => m.set(k, (m.get(k) ?? 0) + 1), new Map());
    const softs = by(gold.flatMap(r => r.soft));
    return {schema: 'publicacao-hipotetica-v1', synthetic: true, edition: 'Candidata', population: gold.length,
      areas: [...by(gold.map(r => r.areaTreated).filter(Boolean))].map(([nome, n]) => ({nome, pct: n / total * 100})),
      softMarket: [...softs].map(([n, c]) => ({n, p: c / total * 100})), englishLevels: [['Exigido', gold.filter(r => r.english === 'Exigido').length / total * 100]]};
  }
  function comparacao() {
    const against = ui.comparacao.against, name = self.options.round.name + ' · ' + self.version + ' (curada)';
    const options = comparisonOptions();
    let content;
    if (against === 'vigente') {
      const current = self.options.getCatalog().current;
      const key = current.round + ':' + current.version;
      if (!published.has(key)) {
        published.set(key, null);
        publicationApi(`cdl/rounds/${encodeURIComponent(current.round)}?version=${encodeURIComponent(current.version)}`).then(data => { published.set(key, data); if (ui.module === 'comparacao') self.render(); });
      }
      const pub = published.get(key);
      content = pub ? COMPARE_KEYS.map(k => section(k, historicalData(k, {source: 'publication', snapshots: [candidateSnapshot(), pub], versions: [self.version, current.version]}))).join('') : '<p class="muted">Carregando a publicação vigente…</p>';
    } else {
      const [roundId, version] = against.split(':');
      const fixture = roundId === 'alfa' ? 'a' : 'b';
      const other = snapshot(fixture, fixture + version.at(-1));
      const label = options.find(o => o[0] === against)?.[1] ?? against;
      const context = {source: 'fixture', rounds: [fixtureRounds[0].id, fixtureRounds[0].id], versions: [self.version, version], sets: [goldAsFixtureRows(self.ctx), other], seriesNames: [name, label]};
      content = COMPARE_KEYS.map(k => section(k, historicalData(k, context))).join('');
    }
    return `<div class="wb-toolbar"><label>Comparar com<select data-wb-compare>${options.map(([v, l]) => `<option value="${esc(v)}"${v === against ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select></label></div>${content}`;
  }
  function section(key, data) {
    const label = sections[key][0];
    const rows = data.rows.length > 14 ? [...data.rows].sort((a, b) => (b.values.find(Number.isFinite) ?? 0) - (a.values.find(Number.isFinite) ?? 0)).slice(0, 14) : data.rows;
    const body = rows.length ? comparisonBars(data, rows) + (data.rows.length > rows.length ? `<p class="muted">Mostrando ${rows.length} de ${data.rows.length}.</p>` : '') : '<p class="muted">Indicador indisponível para esta comparação.</p>';
    return `<details class="wb-compare"${key === 'areas' ? ' open' : ''}><summary><span>${label}</span> ${badge(data.status ?? '', /^Não/.test(data.status ?? '') ? 'bad' : /ressalva|Pendente/.test(data.status ?? '') ? 'warn' : 'ok')}</summary><p class="muted">${esc(data.reason ?? '')}</p>${body}</details>`;
  }

  // ---- diálogos (aprovação e publicação) ----
  function dialogs() {
    const summary = curationSummary(self.curation), i = self.ctx.indicators;
    const base = buildContext(self.options.round.id, self.version, emptyCuration()).indicators.gold;
    const changes = [
      ['Títulos aprovados', summary.titles.aprovado], ['Títulos alterados', summary.titles.alterado], ['Títulos agrupados', summary.titles.agrupado],
      ['Cargos criados', summary.createdCanonicals], ['Áreas revisadas', summary.areaChanges],
      ['Competências novas', summary.terms.novo], ['Termos associados', summary.terms.associado], ['Termos rejeitados', summary.terms.rejeitado]].filter(([, n]) => n);
    const pending = i.info.map(x => `<li>${esc(x.label)} · ${fmt(x.count)}</li>`).join('');
    return `<dialog class="wb-dialog" data-wb-dialog="approve" aria-labelledby="wb-approve-title"><h3 id="wb-approve-title">Aprovar ${esc(self.options.round.name)} · ${esc(self.version)}</h3>
        <p>Vagas na Gold: <strong>${fmt(i.gold)}</strong>${i.gold !== base ? ` (${i.gold > base ? '+' : ''}${fmt(i.gold - base)} em relação à versão sem curadoria)` : ''}</p>
        <h4>Alterações do CDL</h4>${changes.length ? `<ul>${changes.map(([k, n]) => `<li>${k}: <strong>${n}</strong></li>`).join('')}</ul>` : '<p class="muted">Nenhuma alteração: as sugestões foram mantidas.</p>'}
        <h4>Pendências informativas</h4>${pending ? `<ul>${pending}</ul>` : '<p class="muted">Nenhuma.</p>'}
        <div class="wb-dialog-actions"><button class="action" data-wb-act="close-dialog">Cancelar</button><button class="action primary" data-wb-act="approve">Aprovar versão</button></div></dialog>
      <dialog class="wb-dialog" data-wb-dialog="publish" aria-labelledby="wb-publish-title"><h3 id="wb-publish-title">Publicar ${esc(self.options.round.name)}</h3>
        <p>A versão <strong>${esc(self.version)}</strong> passará a ser a publicação vigente do Viewer. As publicações anteriores permanecem preservadas.</p>
        <div class="wb-dialog-actions"><button class="action" data-wb-act="close-dialog">Cancelar</button><button class="action primary" data-wb-act="publish">Publicar rodada</button></div></dialog>`;
  }

  // ---- eventos ----
  const go = (module, patch = {}) => {
    ui.module = module;
    if (module === 'vagas') { ui.vagas.f = {...patch}; ui.vagas.q = ''; ui.vagas.page = 0; ui.vagas.inspect = null; }
    if (module === 'cargos') { ui.cargos.status = patch.status ?? ''; ui.cargos.q = patch.q ?? ''; ui.cargos.area = ''; }
    if (module === 'competencias') ui.termos.facet = patch.facet ?? '';
    self.render();
    root.scrollIntoView?.({block: 'start'});
  };
  const infoTarget = {sem_salario: {flag: 'sem_salario'}, sem_senioridade: {flag: 'sem_senioridade'}, duplicidade: {reason: 'duplicidade'}, inconsistente: {flag: 'inconsistente'}, sem_municipio: {flag: 'sem_municipio'}, termos: null};
  const currentOf = title => self.ctx.titles.find(t => t.title === title)?.canonical ?? null;
  const dialog = name => root.querySelector(`[data-wb-dialog="${name}"]`);

  root.addEventListener('click', event => {
    const el = event.target.closest('[data-wb-act]');
    if (!el || el.disabled) return;
    const d = el.dataset;
    switch (d.wbAct) {
      case 'module': go(d.module); break;
      case 'goto':
        if (d.module === 'cargos') go('cargos', {status: d.filter === 'sem_area' ? 'sem_area' : d.filter === 'pendente' ? 'pendente' : ''});
        else if (d.module === 'competencias') go('competencias', {facet: d.filter});
        else go(d.module);
        break;
      case 'investigate': {
        if (d.id === 'termos') { go('competencias', {facet: 'aguardando'}); break; }
        go('vagas', infoTarget[d.id] ?? {});
        break;
      }
      case 'cover': { const c = self.ctx.indicators.coverage.find(x => x.label === d.label); go('vagas', {flag: c.filter.flag}); break; }
      case 'reason': go('vagas', {reason: d.key}); break;
      case 'clear-vagas': ui.vagas.f = {}; ui.vagas.q = ''; ui.vagas.page = 0; self.render(); break;
      case 'sort': ui.vagas.sort = {key: d.key, dir: ui.vagas.sort.key === d.key ? -ui.vagas.sort.dir : 1}; self.render(); break;
      case 'page': ui.vagas.page = Math.max(0, ui.vagas.page + Number(d.dir)); self.render(); break;
      case 'inspect': ui.vagas.inspect = d.id; self.render(); break;
      case 'close-inspect': ui.vagas.inspect = null; self.render(); break;
      case 'clear-selection': ui.vagas.selected.clear(); self.render(); break;
      case 'select-page': {
        const rows = filteredRows().slice(ui.vagas.page * ui.vagas.size, (ui.vagas.page + 1) * ui.vagas.size);
        rows.forEach(r => el.checked ? ui.vagas.selected.add(r.id) : ui.vagas.selected.delete(r.id));
        self.render(); break;
      }
      case 'export-selected': case 'export-filtered': {
        const cols = COLUMNS.filter(c => ui.vagas.cols.has(c.key));
        const rows = (d.wbAct === 'export-selected' ? self.ctx.rows.filter(r => ui.vagas.selected.has(r.id)) : filteredRows());
        csv(cols.map(c => c.label), rows.map(r => cols.map(c => c.get(r))), `${self.options.round.id}-${self.version}-vagas.csv`);
        break;
      }
      case 'export-gold': {
        const header = ['ID', 'Título original', 'Cargo normalizado', 'Área', 'UF', 'Município', 'Senioridade', 'Modalidade', 'Setor', 'Mês', 'Inglês', 'IA', 'Salário mensal (R$)', 'Hard skills', 'Soft skills'];
        csv(header, self.ctx.gold.map(r => [r.id, r.title, r.canonical, r.areaTreated, r.uf, r.city, r.level, r.mode, r.industry, r.month, r.english, r.ai, r.salary ?? '', r.hard.join(' | '), r.soft.join(' | ')]), `${self.options.round.id}-${self.version}.csv`);
        break;
      }
      case 'open-title': case 'view-title': go(d.wbAct === 'view-title' ? 'vagas' : 'cargos', d.wbAct === 'view-title' ? {title: d.title} : {q: d.title}); break;
      case 'view-canonical': go('vagas', {canonical: d.name}); break;
      case 'approve-title': commit(ops.approveTitles(self.curation, [d.title], currentOf), 'Sugestão aprovada.'); break;
      case 'approve-titles': commit(ops.approveTitles(self.curation, [...ui.cargos.selected], currentOf), 'Sugestões aprovadas.'); ui.cargos.selected.clear(); break;
      case 'group-titles': {
        const target = root.querySelector('[data-wb-group-target]').value;
        if (!target) { ui.message = 'Escolha o cargo canônico do grupo.'; self.render(); break; }
        commit(ops.setCanonical(self.curation, [...ui.cargos.selected], target, 'agrupado'), `${ui.cargos.selected.size} títulos agrupados em ${target}.`); ui.cargos.selected.clear(); break;
      }
      case 'term-facet': ui.termos.facet = d.facet; self.render(); break;
      case 'term-approve': { const term = self.ctx.terms.find(t => t.id === d.id); commit(ops.decideTerms(self.curation, [d.id], {state: 'novo', target: term.term, category: term.category}), term.term + ' aprovado como nova competência.'); break; }
      case 'term-reject': commit(ops.decideTerms(self.curation, [d.id], {state: 'rejeitado'}), 'Termo rejeitado.'); break;
      case 'term-undo': commit(ops.decideTerms(self.curation, [d.id], null), 'Decisão desfeita.'); break;
      case 'terms-approve': {
        let next = self.curation;
        for (const id of ui.termos.selected) { const term = self.ctx.terms.find(t => t.id === id); next = ops.decideTerms(next, [id], {state: 'novo', target: term.term, category: term.category}); }
        commit(next, 'Termos aprovados.'); ui.termos.selected.clear(); break;
      }
      case 'terms-reject': commit(ops.decideTerms(self.curation, [...ui.termos.selected], {state: 'rejeitado'}), 'Termos rejeitados.'); ui.termos.selected.clear(); break;
      case 'mark': transition('cdl/review', {action: 'mark', blockers: self.ctx.indicators.blockers.length}, 'Versão marcada como revisada.'); break;
      case 'reopen': transition('cdl/review', {action: 'reopen'}, 'Revisão reaberta.'); break;
      case 'approve-open': dialog('approve').showModal(); break;
      case 'publish-open': dialog('publish').showModal(); break;
      case 'close-dialog': el.closest('dialog').close(); break;
      case 'approve': el.closest('dialog').close(); transition('cdl/approve', {}, 'Versão aprovada. A publicação é uma ação separada.'); break;
      case 'publish': el.closest('dialog').close(); transition('cdl/publish', {}, 'Rodada publicada na simulação. O Viewer recebeu a nova edição vigente.'); break;
      default: break;
    }
  });
  root.addEventListener('change', event => {
    const t = event.target, d = t.dataset;
    if ('wbVersion' in d) { self.options.onVersion?.(t.value); self.load(t.value); }
    else if (d.wbFilter) { ui.vagas.f = {...ui.vagas.f, [d.wbFilter]: t.value}; ui.vagas.page = 0; self.render(); }
    else if ('wbCol' in d) { t.checked ? ui.vagas.cols.add(d.wbCol) : ui.vagas.cols.delete(d.wbCol); self.render(); root.querySelector('.wb-columns')?.setAttribute('open', ''); }
    else if ('wbSize' in d) { ui.vagas.size = Number(t.value); ui.vagas.page = 0; self.render(); }
    else if ('wbSelect' in d) { t.checked ? ui.vagas.selected.add(d.wbSelect) : ui.vagas.selected.delete(d.wbSelect); self.render(); }
    else if (d.wbCargosFilter) { ui.cargos[d.wbCargosFilter] = t.value; self.render(); }
    else if ('wbTitleSelect' in d) { t.checked ? ui.cargos.selected.add(d.wbTitleSelect) : ui.cargos.selected.delete(d.wbTitleSelect); self.render(); }
    else if ('wbTitleCanonical' in d) { if (t.value) commit(ops.setCanonical(self.curation, [d.wbTitleCanonical], t.value, 'alterado'), `Cargo de “${d.wbTitleCanonical}” alterado para ${t.value}.`); }
    else if ('wbCanonicalArea' in d) commit(ops.setArea(self.curation, d.wbCanonicalArea, t.value), `Área de ${d.wbCanonicalArea} revisada.`);
    else if ('wbNewArea' in d) ui.cargos.newArea = t.value;
    else if ('wbTermSelect' in d) { t.checked ? ui.termos.selected.add(d.wbTermSelect) : ui.termos.selected.delete(d.wbTermSelect); self.render(); }
    else if ('wbTermLink' in d) {
      if (!t.value) return;
      const [category, ...name] = t.value.split(':');
      commit(ops.decideTerms(self.curation, [d.wbTermLink], {state: 'associado', target: name.join(':'), category}), 'Termo associado a ' + name.join(':') + '.');
    } else if ('wbCompare' in d) { ui.comparacao.against = t.value; self.render(); }
  });
  root.addEventListener('input', event => {
    const field = event.target.dataset.wbInput;
    if (!field) return;
    if (field === 'vagas-q') { ui.vagas.q = event.target.value; ui.vagas.page = 0; }
    else if (field === 'cargos-q') ui.cargos.q = event.target.value;
    else if (field === 'termos-q') ui.termos.q = event.target.value;
    else if (field === 'cargos-new') { ui.cargos.newName = event.target.value; return; }
    self.render();
  });
  root.addEventListener('submit', event => {
    if (!event.target.matches('[data-wb-create]')) return;
    event.preventDefault();
    const name = ui.cargos.newName.trim(), areaId = ui.cargos.newArea;
    if (!name) return;
    let next = ops.createCanonical(self.curation, name, areaId);
    const group = event.submitter?.hasAttribute('data-wb-and-group');
    if (group) next = ops.setCanonical(next, [...ui.cargos.selected], name, 'agrupado');
    ui.cargos.newName = ''; if (group) ui.cargos.selected.clear();
    commit(next, `Cargo canônico “${name}” criado${group ? ' e títulos agrupados' : ''}.`);
  });
  return self;
}
