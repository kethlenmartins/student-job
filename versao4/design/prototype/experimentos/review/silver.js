// Camada Silver sintética de uma rodada em revisão: registros da rodada (fixtures) mais registros que só existem na Silver.
// Tudo é gerado de forma determinística e rotulado como sintético; nada aqui representa dados reais de pesquisa.
import {jobs, regionNames} from '../data.js';
import {areas} from '../../fontes.js';
import {titulos} from '../../fixtures.js';

const fixtureOf = {alfa: 'a', beta: 'b'};
export const reviewRounds = Object.keys(fixtureOf);
const fullstackAliases = ['dev fullstack', 'fullstack', 'desenvolvedor fullstack'];
const pad = (n, w) => String(n).padStart(w, '0');
export const fold = text => String(text ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLocaleLowerCase('pt-BR');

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

export const areaById = Object.fromEntries(areas.map(a => [a.id, a]));
export const areaIdByName = Object.fromEntries(areas.map(a => [a.nome, a.id]));
// Cargos canônicos de partida: os perfis das fixtures, com a área a que pertencem.
export const baseCanonicals = Object.fromEntries(Object.entries(titulos).flatMap(([areaId, roles]) =>
  roles.map(role => [role.nome, {area: areaId, builtin: true}])));
const canonicalOfTitle = new Map(Object.values(titulos).flat().flatMap(role => role.variantes.map(v => [v, role.nome])));
fullstackAliases.forEach(alias => canonicalOfTitle.set(alias, 'Desenvolvedor Full-Stack'));

const pendingTitles = [
  ['Especialista em Soluções Digitais', 'dev'], ['Engenheiro de Plataforma', 'infra'], ['Profissional de Dados Pleno', 'dados'],
  ['Consultor de TI', 'infra'], ['Analista Tech Pleno', 'dev'], ['Coordenador de Entregas Digitais', 'projetos'],
  ['Analista de Garantia Digital', 'testes'], ['Especialista em Risco Cibernético', 'seg'],
];
const nonTechTitles = ['Vendedor Externo', 'Auxiliar Administrativo', 'Motorista Entregador', 'Atendente de Loja', 'Operador de Caixa'];

export const exclusionReasons = {
  duplicidade: 'Possível duplicidade',
  nao_tech: 'Fora do escopo tech',
  exterior: 'Localização fora do Brasil',
  sem_descricao: 'Descrição ausente',
};

// Termos candidatos a competência. "kind" é a sugestão inicial; a decisão do CDL fica na curadoria.
export const termCatalog = [
  {id: 'reactjs', term: 'ReactJS', kind: 'sinonimo', target: 'React', category: 'hard', areas: ['dev']},
  {id: 'react-js', term: 'React.js', kind: 'sinonimo', target: 'React', category: 'hard', areas: ['dev']},
  {id: 'js', term: 'JS', kind: 'sinonimo', target: 'JavaScript', category: 'hard', areas: ['dev']},
  {id: 'powerbi', term: 'PowerBI', kind: 'sinonimo', target: 'Power BI', category: 'hard', areas: ['dados']},
  {id: 'postgresql', term: 'PostgreSQL', kind: 'sinonimo', target: 'SQL', category: 'hard', areas: ['dev', 'dados']},
  {id: 'go', term: 'Go', kind: 'ambiguo', note: 'Linguagem de programação ou verbo comum', category: 'hard', areas: ['dev', 'infra']},
  {id: 'r', term: 'R', kind: 'ambiguo', note: 'Linguagem estatística ou letra isolada', category: 'hard', areas: ['dados']},
  {id: 'spring', term: 'Spring', kind: 'ambiguo', note: 'Framework Java ou estação do ano', category: 'hard', areas: ['dev']},
  {id: 'dbt', term: 'dbt', kind: 'candidato', category: 'hard', areas: ['dados']},
  {id: 'airflow', term: 'Airflow', kind: 'candidato', category: 'hard', areas: ['dados']},
  {id: 'fastapi', term: 'FastAPI', kind: 'candidato', category: 'hard', areas: ['dev']},
  {id: 'langchain', term: 'LangChain', kind: 'candidato', category: 'hard', areas: ['dados', 'dev']},
  {id: 'prompts', term: 'Engenharia de prompts', kind: 'candidato', category: 'hard', areas: ['dados', 'dev']},
  {id: 'proatividade', term: 'Proatividade', kind: 'candidato', category: 'soft', areas: ['dev', 'infra', 'projetos', 'testes']},
  {id: 'ambiente', term: 'Ótimo ambiente de trabalho', kind: 'rejeitado', note: 'Benefício, não competência', category: 'soft', areas: ['dev', 'infra', 'dados', 'projetos']},
  {id: 'office', term: 'Pacote Office', kind: 'rejeitado', note: 'Genérico; use Excel quando específico', category: 'hard', areas: ['infra', 'projetos']},
  {id: 'ingles', term: 'Inglês fluente', kind: 'rejeitado', note: 'Medido no indicador de inglês', category: 'soft', areas: ['dev', 'dados', 'infra']},
];

export const collectionKeywords = {
  dev: ['desenvolvedor', 'programador', 'full stack', 'back-end', 'front-end'],
  infra: ['suporte', 'infraestrutura', 'help desk', 'devops'],
  dados: ['analista de bi', 'dados', 'inteligência artificial', 'ia'],
  projetos: ['projetos', 'scrum', 'agile'],
  testes: ['qa', 'testes', 'qualidade'],
  seg: ['segurança', 'cyber', 'devsecops'],
  auto: ['rpa', 'automação', 'sistemas'],
};

const cache = new Map();

export function silverFor(roundId) {
  if (cache.has(roundId)) return cache.get(roundId);
  const fixture = fixtureOf[roundId];
  const random = prng(7000 + fixture.charCodeAt(0));
  let fullstack = 0;
  const base = jobs.filter(row => row.round === fixture).map((row, i) => {
    const title = row.role === 'Desenvolvedor Full-Stack' ? fullstackAliases[fullstack++ % fullstackAliases.length] : row.title;
    return {
      id: row.id, source: 'base', kind: 'ok', title, area: row.area, areaId: areaIdByName[row.area], level: row.level, uf: row.uf, city: row.city,
      mode: row.mode, industry: row.industry, salary: row.salary, hard: row.hard, soft: row.soft, english: row.english, ai: row.ai,
      month: row.month, experience: row.experience, versions: row.versions, company: 'Empresa ' + pad((i * 7) % 40 + 1, 3),
    };
  });
  const extras = [];
  const template = k => base[(k * 13 + 5) % base.length];
  const extra = (kind, k, patch) => {
    const t = template(k);
    extras.push({...t, id: fixture + '-x' + pad(extras.length + 1, 3), source: 'extra', kind, versions: [], company: 'Empresa ' + pad((extras.length * 11) % 40 + 1, 3), ...patch});
  };
  const scale = base.length / 210;
  const count = n => Math.max(2, Math.round(n * scale));
  for (let k = 0; k < count(10); k++) extra('nao_tech', k, {title: nonTechTitles[k % nonTechTitles.length], area: null, areaId: null, hard: [], soft: ['Comunicação']});
  for (let k = 0; k < count(6); k++) extra('exterior', k + 20, {uf: 'EX', city: ['Lisboa', 'Dublin', 'Madri'][k % 3], salary: null});
  for (let k = 0; k < count(8); k++) extra('sem_descricao', k + 40, {});
  for (let k = 0; k < count(6); k++) extra('inconsistente', k + 60, {level: 'Júnior', experience: 0, salary: 24000 + k * 500});
  for (let k = 0; k < count(14); k++) {
    const [title, hint] = pendingTitles[k % pendingTitles.length];
    const sample = base.filter(row => row.areaId === hint)[k % 7];
    extra('pendente', k + 80, {title, area: null, areaId: null, hintArea: hint, hard: sample.hard, soft: sample.soft, level: sample.level, salary: random() < 0.3 ? null : sample.salary});
  }
  const rows = [...base, ...extras].map(row => ({...row, areaOriginal: row.area}));
  rows.forEach(row => {
    row.description = row.kind === 'sem_descricao' ? '' : describe(row);
  });
  for (const row of rows) {
    row.terms = termCatalog.filter(term => appearsIn(row, term)).map(term => term.id);
    if (row.description && row.terms.length) {
      row.description += ' ' + row.terms.map(id => 'Desejável: ' + termCatalog.find(t => t.id === id).term + '.').join(' ');
    }
  }
  const result = {round: roundId, fixture, rows, period: 'Janeiro a março · ciclo hipotético ' + (roundId === 'alfa' ? 1 : 2), baseCount: base.length};
  cache.set(roundId, result);
  return result;
}

function describe(row) {
  const parts = ['Vaga sintética para ' + row.title + '.'];
  if (row.hard.length) parts.push('Requisitos: ' + row.hard.join(', ') + '.');
  if (row.soft.length) parts.push('Comportamentais: ' + row.soft.join(', ') + '.');
  return parts.join(' ');
}

function hash(text) {
  let h = 2166136261;
  for (const ch of text) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return h >>> 0;
}

function appearsIn(row, term) {
  if (!row.description) return false;
  const areaId = row.areaId ?? row.hintArea;
  if (!areaId || !term.areas.includes(areaId)) return false;
  return hash(row.id + term.id) % (term.kind === 'ambiguo' ? 4 : 5) === 0;
}

export function eligibilityOf(row, version) {
  if (row.kind === 'nao_tech') return {status: 'excluido', reason: 'nao_tech'};
  if (row.kind === 'exterior') return {status: 'excluido', reason: 'exterior'};
  if (row.kind === 'sem_descricao') return {status: 'excluido', reason: 'sem_descricao'};
  if (row.source === 'base' && !row.versions.includes(row.id.split('-')[0] + version.at(-1))) return {status: 'excluido', reason: 'duplicidade'};
  return {status: 'elegivel', reason: null};
}

export function suggestedCanonical(title) {
  return canonicalOfTitle.get(title) ?? null;
}

export {regionNames};
