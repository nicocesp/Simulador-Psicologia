import type { MapObjectState } from '../../core/models/simulation.model';

/** Sistema de coordenadas de la oficina a escala 1:1 (`.oficina--full`). */
export const OFICINA_SCENE_REF = {
  width: 400,
  height: 720,
} as const;

export type SceneInteractiveKind = 'npc' | 'object' | 'tool';
export type SceneInteractiveState = 'inactive' | 'active' | 'interactable';
export type SceneInteractiveAnimation = 'none' | 'glow' | 'pulse' | 'float';

export interface SceneInteractiveRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface SceneInteractiveDefinition extends SceneInteractiveRect {
  id: string;
  kind: SceneInteractiveKind;
  state: SceneInteractiveState;
  label?: string;
  tooltip?: string;
  animation?: SceneInteractiveAnimation;
  /** Clave de `MapObjectState` del backend cuando exista vinculo. */
  mapObjectKey?: string;
}

export interface SceneInteractiveElement extends SceneInteractiveDefinition {
  /** Posicion en % respecto a `OFICINA_SCENE_REF` (para CSS absoluto). */
  leftPct: number;
  topPct: number;
  widthPct: number;
  heightPct: number;
}

/** Zonas ocupadas por muebles fijos: los hotspots no deben solaparse. */
export const OFFICE_FURNITURE_ZONES: ReadonlyArray<SceneInteractiveRect & { id: string }> = [
  { id: 'escritorio', x: 72, y: 358, width: 256, height: 118 },
  { id: 'silla', x: 318, y: 298, width: 72, height: 100 },
  { id: 'cpu', x: 28, y: 358, width: 52, height: 96 },
  { id: 'maceta', x: 18, y: 528, width: 108, height: 158 },
  { id: 'estanteria', x: 218, y: 358, width: 188, height: 148 },
  { id: 'sofa', x: 218, y: 518, width: 188, height: 118 },
];

/** Hotspots sobre la oficina. Todos quedan fuera de zonas de muebles. */
export const OFFICE_SCENE_INTERACTIVE_BLUEPRINT: SceneInteractiveDefinition[] = [
  {
    id: 'npc-escucha-segura',
    kind: 'npc',
    x: 148,
    y: 108,
    width: 52,
    height: 72,
    state: 'inactive',
    label: 'Escucha',
    tooltip: 'Acercarse a la consultante para contencion inicial',
    animation: 'float',
    mapObjectKey: 'escucha-segura',
  },
  {
    id: 'warning-riesgo-inicial',
    kind: 'object',
    x: 236,
    y: 214,
    width: 48,
    height: 42,
    state: 'inactive',
    label: 'Riesgo',
    tooltip: 'Revisar alerta contextual del escenario',
    animation: 'glow',
    mapObjectKey: 'aviso-policial',
  },
  {
    id: 'route-vbg',
    kind: 'object',
    x: 48,
    y: 220,
    width: 54,
    height: 44,
    state: 'inactive',
    label: 'Ruta',
    tooltip: 'Activar ruta institucional disponible en el nodo',
    animation: 'glow',
    mapObjectKey: 'ruta-vbg',
  },
  {
    id: 'warning-mediacion',
    kind: 'object',
    x: 108,
    y: 186,
    width: 54,
    height: 42,
    state: 'inactive',
    label: 'Alerta',
    tooltip: 'Interaccion riesgosa o contraindicada',
    animation: 'glow',
    mapObjectKey: 'mediacion-prohibida',
  },
  {
    id: 'object-informe',
    kind: 'object',
    x: 246,
    y: 226,
    width: 50,
    height: 38,
    state: 'inactive',
    label: 'Informe',
    tooltip: 'Documentacion tecnica del caso',
    animation: 'pulse',
    mapObjectKey: 'informe-integral',
  },
  {
    id: 'route-nna',
    kind: 'object',
    x: 52,
    y: 104,
    width: 54,
    height: 44,
    state: 'inactive',
    label: 'NNA',
    tooltip: 'Ruta de proteccion para ninos, ninas y adolescentes',
    animation: 'float',
    mapObjectKey: 'ruta-nna',
  },
  {
    id: 'tool-pap',
    kind: 'tool',
    x: 212,
    y: 120,
    width: 40,
    height: 40,
    state: 'inactive',
    label: 'PAP',
    tooltip: 'Primeros Auxilios Psicológicos',
    animation: 'pulse',
    mapObjectKey: 'tool-pap',
  },
  {
    id: 'tool-bitacora',
    kind: 'tool',
    x: 292,
    y: 118,
    width: 40,
    height: 40,
    state: 'inactive',
    label: 'Bitácora',
    tooltip: 'Registrar reflexión formativa',
    animation: 'pulse',
    mapObjectKey: 'tool-bitacora',
  },
  {
    id: 'tool-riesgo',
    kind: 'tool',
    x: 292,
    y: 184,
    width: 40,
    height: 40,
    state: 'inactive',
    label: 'Riesgo',
    tooltip: 'Medidor o valoracion estructurada de riesgo',
    animation: 'pulse',
    mapObjectKey: 'tool-riesgo',
  },
  {
    id: 'tool-ruta',
    kind: 'tool',
    x: 212,
    y: 190,
    width: 40,
    height: 40,
    state: 'inactive',
    label: 'Ruta',
    tooltip: 'Guia de articulacion institucional',
    animation: 'pulse',
    mapObjectKey: 'tool-ruta',
  },
];

export function rectsOverlap(a: SceneInteractiveRect, b: SceneInteractiveRect): boolean {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}

export function overlapsFurniture(rect: SceneInteractiveRect): boolean {
  return OFFICE_FURNITURE_ZONES.some(zone => rectsOverlap(rect, zone));
}

export function toPercentRect(rect: SceneInteractiveRect): Pick<
  SceneInteractiveElement,
  'leftPct' | 'topPct' | 'widthPct' | 'heightPct'
> {
  return {
    leftPct: (rect.x / OFICINA_SCENE_REF.width) * 100,
    topPct: (rect.y / OFICINA_SCENE_REF.height) * 100,
    widthPct: (rect.width / OFICINA_SCENE_REF.width) * 100,
    heightPct: (rect.height / OFICINA_SCENE_REF.height) * 100,
  };
}

export function toSceneInteractiveElement(
  def: SceneInteractiveDefinition
): SceneInteractiveElement {
  return { ...def, ...toPercentRect(def) };
}

export function resolveInteractiveState(
  def: SceneInteractiveDefinition,
  worldObjects: MapObjectState[],
  activeNodeKey: string | null,
  currentObjectKey: string | null
): SceneInteractiveState {
  if (!def.mapObjectKey) {
    return def.state;
  }

  const obj = worldObjects.find(o => o.key === def.mapObjectKey);
  if (!obj) {
    return 'inactive';
  }

  if (currentObjectKey && currentObjectKey === def.mapObjectKey) {
    return 'active';
  }

  if (activeNodeKey) {
    return 'interactable';
  }

  return 'inactive';
}

export interface ResolveOfficeSceneInteractivesOptions {
  worldObjects?: MapObjectState[];
  activeNodeKey?: string | null;
  currentObjectKey?: string | null;
}

/** Resuelve hotspots de oficina con estados dinamicos y validacion de colision. */
export function resolveOfficeSceneInteractives(
  options: ResolveOfficeSceneInteractivesOptions = {}
): SceneInteractiveElement[] {
  const {
    worldObjects = [],
    activeNodeKey = null,
    currentObjectKey = null,
  } = options;

  return OFFICE_SCENE_INTERACTIVE_BLUEPRINT.filter(def => !overlapsFurniture(def)).map(def => {
    const state = resolveInteractiveState(
      def,
      worldObjects,
      activeNodeKey,
      currentObjectKey
    );
    return toSceneInteractiveElement({ ...def, state });
  });
}
