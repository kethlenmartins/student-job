// Motor da bancada: aplica a curadoria (estado de trabalho) sobre a Silver e deriva Gold, indicadores e bloqueadores.
// A publicação vigente nunca é tocada: este estado pertence apenas à versão candidata.
import {regionNames} from '../data.js';
import {silverFor, eligibilityOf, suggestedCanonical, baseCanonicals, areaById, areaIdByName, termCatalog, exclusionReasons, collectionKeywords, fold} from './silver.js';

export const emptyCuration = () => ({titleMap: {}, canonicals: {}, terms: {}});
export const clone = value => JSON.parse(JSON.stringify(value));

// ---- operações de curadoria (puras: devolvem uma nova curadoria) ----
export function canonicalList(curation) {
  const map = {};
  for (const [name, info] of Object.entries(baseCanonicals)) map[name] = {area: info.area, created: false};
  for (const [name, info] of Object.entries(curation.canonicals)) map[name] = {area: info.area ?? '', created: Boolean(info.created) || !(name in baseCanonicals)};
  return map;
}

export const ops = {
  approveTitles(curation, titles, currentOf) {
    const next = clone(curation);
    for (const title of titles) {
      const canonical = currentOf(title);
      if (canonical) next.titleMap[title] = {canonical, state: 'aprovado'};
    }
    return next;
  },
  setCanonical(curation, titles, canonical, state = 'alterado') {
    const next = clone(curation);
    for (const title of titles) next.titleMap[title] = {canonical, state};
    return next;
  },
  createCanonical(curation, name, areaId) {
    const next = clone(curation);
    next.canonicals[name] = {area: areaId, created: !(name in baseCanonicals)};
    return next;
  },
  setArea(curation, canonical, areaId) {
    const next = clone(curation);
    next.canonicals[canonical] = {area: areaId, created: !(canonical in baseCanonicals)};
    return next;
  },
  decideTerms(curation, ids, decision) {
    const next = clone(curation);
    for (const id of ids) {
      if (decision === null) delete next.terms[id];
      else next.terms[id] = decision;
    }
    return next;
  },
};

// ---- contexto derivado ----
export function buildContext(roundId, version, curation) {
  const silver = silverFor(roundId);
  const canonicals = canonicalList(curation);
  const areaOfCanonical = name => canonicals[name]?.area || null;

  const rows = silver.rows.map(raw => {
    const eligibility = eligibilityOf(raw, version);
    const decision = curation.titleMap[raw.title];
    const suggested = suggestedCanonical(raw.title);
    const canonical = eligibility.status === 'excluido' ? null : (decision?.canonical ?? suggested);
    const areaId = canonical ? areaOfCanonical(canonical) : null;
    const status = eligibility.status === 'excluido' ? 'excluido' : canonical ? 'elegivel' : 'pendente';
    return {
      ...raw, eligibility: status, reason: eligibility.reason, reasonLabel: eligibility.reason ? exclusionReasons[eligibility.reason] : '',
      canonical, areaTreated: areaId ? areaById[areaId].nome : null, areaIdTreated: areaId, suggested, titleState: decision?.state ?? (canonical ? 'sugerido' : 'pendente'),
      inGold: status === 'elegivel',
      flags: flagsOf(raw, status, canonical, areaId),
    };
  });
  const eligible = rows.filter(r => r.eligibility !== 'excluido');
  const gold = rows.filter(r => r.inGold);
  const excluded = rows.filter(r => r.eligibility === 'excluido');
  const pendingRows = rows.filter(r => r.eligibility === 'pendente');

  // cargos (títulos originais)
  const titleMap = new Map();
  for (const row of eligible) {
    const entry = titleMap.get(row.title) ?? {title: row.title, count: 0, suggested: row.suggested, canonical: row.canonical, state: row.titleState, hint: row.hintArea ?? null};
    entry.count += 1;
    titleMap.set(row.title, entry);
  }
  const titles = [...titleMap.values()].map(entry => ({...entry, area: entry.canonical ? areaOfCanonical(entry.canonical) : null}))
    .sort((a, b) => (a.canonical ? 1 : 0) - (b.canonical ? 1 : 0) || b.count - a.count || a.title.localeCompare(b.title, 'pt-BR'));
  const canonicalRows = Object.entries(canonicals).map(([name, info]) => ({
    name, area: info.area, created: info.created,
    titles: titles.filter(t => t.canonical === name).length, jobs: gold.filter(r => r.canonical === name).length,
  })).sort((a, b) => b.jobs - a.jobs || a.name.localeCompare(b.name, 'pt-BR'));

  // termos
  const terms = termCatalog.map(def => {
    const decision = curation.terms[def.id] ?? null;
    const withTerm = eligible.filter(r => r.terms.includes(def.id));
    const roles = [...new Set(withTerm.map(r => r.canonical ?? r.title))];
    const areaIds = [...new Set(withTerm.map(r => r.areaIdTreated ?? r.hintArea).filter(Boolean))];
    return {
      ...def, decision, frequency: withTerm.length, roles, areaNames: areaIds.map(id => areaById[id].nome),
      examples: withTerm.slice(0, 2).map(r => 'Procuramos pessoa com experiência em ' + def.term + ', atuando como ' + r.title + '.'),
      undecided: !decision && def.kind !== 'rejeitado',
      rejected: decision?.state === 'rejeitado' || (def.kind === 'rejeitado' && !decision),
    };
  });
  const existingSkills = [...new Set(silver.rows.flatMap(r => [...r.hard.map(h => 'hard:' + h), ...r.soft.map(s => 'soft:' + s)]))].map(k => ({category: k.split(':')[0], name: k.slice(k.indexOf(':') + 1)}));

  const keywordRows = Object.entries(collectionKeywords).flatMap(([areaId, words]) => words.map(word => ({
    keyword: word, area: areaById[areaId].nome,
    records: rows.filter(r => fold(r.title).includes(fold(word)) || fold(r.canonical ?? '').includes(fold(word))).length,
  })));

  const context = {roundId, version, silver, rows, eligible, gold, excluded, pendingRows, titles, canonicals: canonicalRows, canonicalMap: canonicals, terms, existingSkills, keywordRows, curation};
  context.indicators = indicators(context);
  return context;
}

function flagsOf(raw, status, canonical, areaId) {
  const flags = [];
  if (status === 'excluido') return flags;
  if (raw.salary === null) flags.push('sem_salario');
  if (raw.level === 'Não informado') flags.push('sem_senioridade');
  if (!raw.description) flags.push('sem_descricao');
  if (!canonical) flags.push('sem_cargo');
  else if (!areaId) flags.push('sem_area');
  if (raw.kind === 'inconsistente') flags.push('inconsistente');
  if (!raw.city) flags.push('sem_municipio');
  return flags;
}

const pctOf = (n, d) => d ? Math.round(n / d * 1000) / 10 : 0;

function indicators(ctx) {
  const {rows, eligible, gold, excluded, pendingRows, terms, titles, canonicals} = ctx;
  const reasons = Object.keys(exclusionReasons).map(key => ({key, label: exclusionReasons[key], count: excluded.filter(r => r.reason === key).length}));
  const pendingTitles = titles.filter(t => !t.canonical);
  const undecidedAmbiguous = terms.filter(t => t.kind === 'ambiguo' && t.undecided);
  const waiting = terms.filter(t => t.undecided);
  const noAreaCanonicals = canonicals.filter(c => !c.area);
  const coverageOf = (label, predicate, filter) => {
    const n = eligible.filter(predicate).length;
    return {key: label, label, count: n, total: eligible.length, pct: pctOf(n, eligible.length), filter};
  };
  const coverage = [
    coverageOf('Título original', r => Boolean(r.title)),
    coverageOf('Cargo normalizado', r => Boolean(r.canonical), {flag: 'sem_cargo'}),
    coverageOf('Área', r => Boolean(r.areaTreated), {flag: 'sem_cargo'}),
    coverageOf('Senioridade', r => r.level !== 'Não informado', {flag: 'sem_senioridade'}),
    coverageOf('UF', r => Boolean(r.uf)),
    coverageOf('Município', r => Boolean(r.city), {flag: 'sem_municipio'}),
    coverageOf('Modalidade', r => Boolean(r.mode)),
    coverageOf('Setor', r => Boolean(r.industry)),
    coverageOf('Salário', r => r.salary !== null, {flag: 'sem_salario'}),
    coverageOf('Descrição', r => Boolean(r.description), {flag: 'sem_descricao'}),
    coverageOf('Competências', r => r.hard.length + r.soft.length > 0),
  ];
  const ufs = new Set(eligible.map(r => r.uf));
  const brazilian = Object.keys(regionNames);
  const blockers = [
    {id: 'titulos', label: 'Títulos sem cargo canônico', count: pendingTitles.length, detail: pendingRows.length + ' vagas aguardando classificação', target: {module: 'cargos', filter: 'pendente'}},
    {id: 'area', label: 'Cargos canônicos sem área', count: noAreaCanonicals.length, detail: '', target: {module: 'cargos', filter: 'sem_area'}},
    {id: 'ambiguos', label: 'Termos ambíguos sem decisão', count: undecidedAmbiguous.length, detail: undecidedAmbiguous.map(t => t.term).join(', '), target: {module: 'competencias', filter: 'ambiguo'}},
  ].filter(item => item.count > 0);
  const info = [
    {id: 'sem_salario', label: 'Vagas sem salário', count: eligible.filter(r => r.flags.includes('sem_salario')).length, detail: 'Ausência esperada; não bloqueia a aprovação.', target: {module: 'vagas', flag: 'sem_salario'}},
    {id: 'sem_senioridade', label: 'Senioridade não informada', count: eligible.filter(r => r.flags.includes('sem_senioridade')).length, detail: '', target: {module: 'vagas', flag: 'sem_senioridade'}},
    {id: 'duplicidade', label: 'Possíveis duplicidades', count: excluded.filter(r => r.reason === 'duplicidade').length, detail: 'Fora desta versão Gold até serem revisadas.', target: {module: 'vagas', reason: 'duplicidade'}},
    {id: 'inconsistente', label: 'Inconsistências', count: eligible.filter(r => r.flags.includes('inconsistente')).length, detail: 'Júnior com salário muito acima da faixa.', target: {module: 'vagas', flag: 'inconsistente'}},
    {id: 'sem_municipio', label: 'Vagas sem município', count: eligible.filter(r => r.flags.includes('sem_municipio')).length, detail: '', target: {module: 'vagas', flag: 'sem_municipio'}},
    {id: 'termos', label: 'Termos aguardando revisão', count: waiting.length, detail: '', target: {module: 'competencias', filter: 'aguardando'}},
  ].filter(item => item.count > 0);
  return {
    silver: rows.length, eligible: eligible.length, excluded: excluded.length, gold: gold.length, pending: pendingRows.length,
    pendingTitles: pendingTitles.length, canonicalCount: new Set(gold.map(r => r.canonical)).size,
    waitingTerms: waiting.length, reasons, coverage, blockers, info,
    geo: {ufs: [...ufs].filter(uf => brazilian.includes(uf)).length, total: brazilian.length, noCity: eligible.filter(r => !r.city).length},
    salary: {with: eligible.filter(r => r.salary !== null).length, total: eligible.length, pct: pctOf(eligible.filter(r => r.salary !== null).length, eligible.length)},
  };
}

// Resumo das decisões do CDL, usado na aprovação.
export function curationSummary(curation) {
  const titleStates = Object.values(curation.titleMap).reduce((acc, entry) => ({...acc, [entry.state]: (acc[entry.state] ?? 0) + 1}), {});
  const termStates = Object.values(curation.terms).reduce((acc, entry) => ({...acc, [entry.state]: (acc[entry.state] ?? 0) + 1}), {});
  return {
    titles: titleStates, terms: termStates,
    createdCanonicals: Object.values(curation.canonicals).filter(c => c.created).length,
    areaChanges: Object.entries(curation.canonicals).filter(([name, c]) => !c.created && baseCanonicals[name] && baseCanonicals[name].area !== c.area).length,
    total: Object.keys(curation.titleMap).length + Object.keys(curation.terms).length + Object.keys(curation.canonicals).length,
  };
}

// Linhas Gold no formato das fixtures históricas, para reaproveitar a comparação existente.
export function goldAsFixtureRows(ctx) {
  return ctx.gold.map(r => ({
    id: r.id, round: ctx.silver.fixture, area: r.areaTreated, role: r.canonical, title: r.title, level: r.level, uf: r.uf, city: r.city,
    mode: r.mode, industry: r.industry, english: r.english, ai: r.ai, salary: r.salary, month: r.month, hard: r.hard, soft: r.soft,
  }));
}

export {areaById, areaIdByName};
