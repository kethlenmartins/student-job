// Datasets do Knowledge Graph derivados das fixtures públicas (fixtures.js). Todas as relações são sintéticas.
import {titulos} from '../fixtures.js';

export const nodeTypes = {
  'Área': {color: '--primary', level: 3, size: 46},
  'Cargo': {color: '--chart-2', level: 2, size: 32},
  'Hard skill': {color: '--chart-3', level: 1, size: 22},
  'Soft skill': {color: '--sj-gray-300', level: 1, size: 22},
};
export const relationTypes = {
  inclui: {label: 'Inclui cargo'},
  exige: {label: 'Exige hard skill'},
  valoriza: {label: 'Valoriza soft skill', style: 'dashed'},
};
export const graphSource = 'Relações sintéticas · pesos ilustrativos';
const hardWeights = [0.9, 0.7, 0.5];
const softWeights = [0.6, 0.4];

function addArea(area, nodes, edges, {expandRoles = false} = {}) {
  const areaId = 'area:' + area.id;
  nodes.set(areaId, {id: areaId, label: area.nome, type: 'Área', initial: true});
  for (const role of titulos[area.id]) {
    const roleId = 'r' + area.id + ':' + role.id;
    nodes.set(roleId, {id: roleId, label: role.nome, type: 'Cargo', details: role.descricao, initial: true, open: 'Abrir cargo', area: area.id, roleId: role.id});
    edges.push({source: areaId, target: roleId, rel: 'inclui', weight: 1});
    role.hard.forEach((skill, i) => {
      const id = 'hard:' + skill;
      nodes.set(id, nodes.get(id) ?? {id, label: skill, type: 'Hard skill', initial: expandRoles});
      edges.push({source: roleId, target: id, rel: 'exige', weight: hardWeights[i] ?? 0.4});
    });
    role.soft.forEach((skill, i) => {
      const id = 'soft:' + skill;
      nodes.set(id, nodes.get(id) ?? {id, label: skill, type: 'Soft skill', initial: expandRoles});
      edges.push({source: roleId, target: id, rel: 'valoriza', weight: softWeights[i] ?? 0.3});
    });
  }
}

export function areaGraph(area, options = {}) {
  const nodes = new Map(), edges = [];
  addArea(area, nodes, edges, options);
  return {id: 'area-' + area.id, title: area.nome, source: graphSource, types: nodeTypes, relations: relationTypes,
    root: 'area:' + area.id, nodes: [...nodes.values()], edges: edges.map((e, i) => ({...e, id: 'e' + i}))};
}

export function allAreasGraph(areas) {
  const nodes = new Map(), edges = [];
  areas.forEach(area => addArea(area, nodes, edges));
  return {id: 'todas-areas', title: 'todas as áreas', source: graphSource, types: nodeTypes, relations: relationTypes,
    nodes: [...nodes.values()], edges: edges.map((e, i) => ({...e, id: 'e' + i}))};
}
