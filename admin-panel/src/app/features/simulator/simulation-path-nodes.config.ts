/**
 * Blueprint de nodos del camino formativo SIEP (caso VBG).
 * Fuente única para burbujas, minimapa, tooltips y estados visited/active/locked.
 */

/** Número de nodos por defecto en el blueprint (configurable por caso vía progressMap). */
export const SIMULATION_DEFAULT_NODE_COUNT = 6;

export type SimulationPathNodeState = 'active' | 'visited' | 'locked';

export interface SimulationPathNodeBlueprint {
  id: string;
  stepNumber: number;
  shortLabel: string;
  iconName: string;
  iconColor: string;
  tooltip: string;
  contentSensitive: boolean;
}

export interface SimulationPathNodeView extends SimulationPathNodeBlueprint {
  runtimeLabel: string;
  state: SimulationPathNodeState;
}

/** Alias de vista de nodo para plantillas y componentes del camino. */
export type SimulationNode = SimulationPathNodeView;

export const SIMULATION_PATH_NODES_BLUEPRINT: SimulationPathNodeBlueprint[] = [
  {
    id: 'urgencias-crisis',
    stepNumber: 1,
    shortLabel: 'Urgencias',
    iconName: 'local_hospital',
    iconColor: '#5ce4ff',
    tooltip: 'Sala de urgencias: primera escucha, contención y estabilización emocional.',
    contentSensitive: true,
  },
  {
    id: 'ruta-proteccion',
    stepNumber: 2,
    shortLabel: 'Protección',
    iconName: 'shield',
    iconColor: '#C4B5FD',
    tooltip: 'Revelación de riesgo alto y activación de rutas de protección.',
    contentSensitive: true,
  },
  {
    id: 'informe-integral',
    stepNumber: 3,
    shortLabel: 'Informe',
    iconName: 'description',
    iconColor: '#4338CA',
    tooltip: 'Elaboración del informe psicológico integral con criterio ético.',
    contentSensitive: false,
  },
  {
    id: 'valoracion-comisaria',
    stepNumber: 4,
    shortLabel: 'Comisaría',
    iconName: 'gavel',
    iconColor: '#D97706',
    tooltip: 'Entrevista segura en comisaría y valoración de riesgo estructurado.',
    contentSensitive: true,
  },
  {
    id: 'proteccion-nna',
    stepNumber: 5,
    shortLabel: 'NNA',
    iconName: 'child_care',
    iconColor: '#2563EB',
    tooltip: 'Protección de niños, niñas y adolescentes expuestos a violencia.',
    contentSensitive: true,
  },
  {
    id: 'cierre-seguimiento',
    stepNumber: 6,
    shortLabel: 'Cierre',
    iconName: 'flag',
    iconColor: '#9b3dff',
    tooltip: 'Cierre formativo, seguimiento psicosocial y autocuidado profesional.',
    contentSensitive: false,
  },
];

export const SIMULATION_PATH_NODE_LOOKUP: Record<string, SimulationPathNodeBlueprint> =
  Object.fromEntries(SIMULATION_PATH_NODES_BLUEPRINT.map(node => [node.id, node]));

export function resolvePathNodeState(
  nodeId: string,
  currentNodeKey: string | null | undefined,
  visitedNodeKeys: string[]
): SimulationPathNodeState {
  if (currentNodeKey === nodeId) return 'active';
  if (visitedNodeKeys.includes(nodeId)) return 'visited';
  return 'locked';
}

export function blueprintForNode(
  nodeId: string,
  runtimeLabel: string,
  stepNumber: number
): SimulationPathNodeBlueprint {
  const known = SIMULATION_PATH_NODE_LOOKUP[nodeId];
  if (known) return known;

  const trimmed = runtimeLabel.trim();
  const firstWord = trimmed.split(/\s+/)[0] ?? 'Lugar';
  const shortLabel = firstWord.length > 11 ? `${firstWord.slice(0, 9)}…` : firstWord;

  return {
    id: nodeId,
    stepNumber,
    shortLabel,
    iconName: 'place',
    iconColor: '#C4B5FD',
    tooltip: trimmed || 'Escenario formativo del simulador.',
    contentSensitive: false,
  };
}

export function buildPathNodeViews(
  progressNodes: { key: string; label: string }[],
  currentNodeKey: string,
  visitedNodeKeys: string[]
): SimulationPathNodeView[] {
  return progressNodes.map((node, index) => {
    const blueprint = blueprintForNode(node.key, node.label, index + 1);
    return {
      ...blueprint,
      stepNumber: blueprint.stepNumber || index + 1,
      runtimeLabel: node.label,
      state: resolvePathNodeState(node.key, currentNodeKey, visitedNodeKeys),
    };
  });
}

/** @deprecated Usar blueprint.iconName */
export function pathNodeIcon(key: string): string {
  return SIMULATION_PATH_NODE_LOOKUP[key]?.iconName ?? 'place';
}

/** @deprecated Usar blueprint.shortLabel */
export function pathNodeShortLabel(key: string, label: string): string {
  return blueprintForNode(key, label, 0).shortLabel;
}
