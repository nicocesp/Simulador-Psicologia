import {
  LOGIN_ASSETS,
  LOGIN_CHARACTER_SPRITE_TRIM,
  LOGIN_LAYOUT,
  LOGIN_PALETTE,
  LOGIN_PEDAGOGY_PILLARS,
} from '../login/login-assets.config';

export {
  SIMULATION_DEFAULT_NODE_COUNT,
  SIMULATION_PATH_NODES_BLUEPRINT,
  buildPathNodeViews,
  resolvePathNodeState,
  type SimulationNode,
  type SimulationPathNodeBlueprint,
  type SimulationPathNodeState,
  type SimulationPathNodeView,
} from './simulation-path-nodes.config';

/** Paleta compartida login ↔ simulador. */
export const SIMULATION_PALETTE = {
  ...LOGIN_PALETTE,
} as const;

export const SIMULATOR_ASSETS = {
  /** Fondo activo: gradiente landing + partículas (sin imagen estática). */
  backgrounds: {
    default: 'landing-gradient',
    fallback: LOGIN_ASSETS.backgrounds.definitive,
  },
  panels: {
    pedagogy: LOGIN_ASSETS.panels.pedagogy,
  },
  character: LOGIN_ASSETS.character,
  pillars: LOGIN_PEDAGOGY_PILLARS,
  decisions: {
    adequateIcon: 'check',
    riskyIcon: 'priority_high',
    inadequateIcon: 'close',
  },
} as const;

/** Tira unificada camino + mapa RPG (simulation-path-rail). */
export const SIMULATOR_PATH_RAIL_ASSETS = {
  heroSprite: LOGIN_ASSETS.character.idle[0],
  /** Futuro: sprites 32×32 por nodo en assets/sprites/path/ */
  nodeSpriteBase: 'assets/sprites/path',
} as const;

/** Escala tipográfica del simulador en juego (~13% sobre la base anterior). */
export const SIMULATOR_TYPOGRAPHY = {
  micro: '0.64rem',
  caption: '0.7rem',
  label: '0.74rem',
  sm: '0.84rem',
  body: '0.98rem',
  option: '0.94rem',
  optionSplit: '0.88rem',
  kicker: '0.8rem',
  title: 'clamp(1.14rem, 2vw, 1.48rem)',
  headline: 'clamp(1.3rem, 2.2vw, 1.95rem)',
  hudSub: '0.96rem',
  progress: '0.84rem',
  dialogue: '1.04rem',
  dialogueChoice: '0.94rem',
  journalTitle: '1.2rem',
  journalBody: '0.88rem',
} as const;

export function simulatorTypographyCssVars(): Record<string, string> {
  const t = SIMULATOR_TYPOGRAPHY;
  return {
    '--sim-fs-micro': t.micro,
    '--sim-fs-caption': t.caption,
    '--sim-fs-label': t.label,
    '--sim-fs-sm': t.sm,
    '--sim-fs-body': t.body,
    '--sim-fs-option': t.option,
    '--sim-fs-option-split': t.optionSplit,
    '--sim-fs-kicker': t.kicker,
    '--sim-fs-title': t.title,
    '--sim-fs-headline': t.headline,
    '--sim-fs-hud-sub': t.hudSub,
    '--sim-fs-progress': t.progress,
    '--sim-fs-dialogue': t.dialogue,
    '--sim-fs-dialogue-choice': t.dialogueChoice,
    '--sim-fs-journal-title': t.journalTitle,
    '--sim-fs-journal-body': t.journalBody,
  };
}

export const SIMULATOR_LAYOUT = {
  pathRailWidthPx: 184,
  pathRailWidthTabletPx: 160,
  pathColumnWidthPx: 184,
  pathColumnWidthTabletPx: 160,
  pedagogySlimWidthPx: 58,
  pedagogySlimWidthTabletPx: 54,
  decisionOptionsMinWidthPx: 288,
  decisionOptionsMaxWidthPx: 352,
  pathGapPx: 10,
  pathGapTabletPx: 8,
  minimapWidthPx: 0,
  minimapWidthTabletPx: 0,
  cardMaxWidthPx: 820,
  cardMaxWidthTabletPx: 640,
  pedagogyGapPx: LOGIN_LAYOUT.pedagogy.gapBelowCardPx,
  mobileMaxPx: LOGIN_LAYOUT.breakpoints.mobileMaxPx,
  tabletMaxPx: 1100,
} as const;

/** Reservado para integración futura del personaje Phaser. */
export const SIMULATOR_CHARACTER_SPRITE_TRIM = LOGIN_CHARACTER_SPRITE_TRIM;

export interface SimulatorCharacterBreakpointProfile {
  id: string;
  minViewportWidthPx: number;
  slotWidthPx: number;
  stageHeightPx: number;
  characterWidthPx: number;
  characterHeightPx: number;
  heroBottomOffsetPx: number;
  pathColumnWidthPx: number;
  minimapWidthPx: number;
  cardMaxWidthPx: number;
  pathGapPx: number;
  anchorX: number;
  anchorY: number;
  scaleHeightFactor: number;
  scaleWidthFactor: number;
}

/** Perfiles del personaje Phaser por viewport (columna 3). */
export const SIMULATOR_CHARACTER_BREAKPOINTS: SimulatorCharacterBreakpointProfile[] = [
  {
    id: 'desktop-wide',
    minViewportWidthPx: 1101,
    slotWidthPx: 164,
    stageHeightPx: 336,
    characterWidthPx: 148,
    characterHeightPx: 306,
    heroBottomOffsetPx: 5,
    pathColumnWidthPx: SIMULATOR_LAYOUT.pathColumnWidthPx,
    minimapWidthPx: SIMULATOR_LAYOUT.minimapWidthPx,
    cardMaxWidthPx: SIMULATOR_LAYOUT.cardMaxWidthPx,
    pathGapPx: SIMULATOR_LAYOUT.pathGapPx,
    anchorX: 0.5,
    anchorY: 1,
    scaleHeightFactor: 0.94,
    scaleWidthFactor: 0.92,
  },
  {
    id: 'desktop-narrow',
    minViewportWidthPx: 901,
    slotWidthPx: 128,
    stageHeightPx: 292,
    characterWidthPx: 116,
    characterHeightPx: 266,
    heroBottomOffsetPx: 5,
    pathColumnWidthPx: SIMULATOR_LAYOUT.pathColumnWidthTabletPx,
    minimapWidthPx: SIMULATOR_LAYOUT.minimapWidthPx,
    cardMaxWidthPx: SIMULATOR_LAYOUT.cardMaxWidthTabletPx,
    pathGapPx: SIMULATOR_LAYOUT.pathGapTabletPx,
    anchorX: 0.5,
    anchorY: 1,
    scaleHeightFactor: 0.92,
    scaleWidthFactor: 0.9,
  },
  {
    id: 'tablet',
    minViewportWidthPx: 761,
    slotWidthPx: 112,
    stageHeightPx: 254,
    characterWidthPx: 102,
    characterHeightPx: 232,
    heroBottomOffsetPx: 7,
    pathColumnWidthPx: SIMULATOR_LAYOUT.pathColumnWidthTabletPx,
    minimapWidthPx: SIMULATOR_LAYOUT.minimapWidthTabletPx,
    cardMaxWidthPx: SIMULATOR_LAYOUT.cardMaxWidthTabletPx,
    pathGapPx: SIMULATOR_LAYOUT.pathGapTabletPx,
    anchorX: 0.5,
    anchorY: 1,
    scaleHeightFactor: 0.9,
    scaleWidthFactor: 0.9,
  },
  {
    id: 'tablet-compact',
    minViewportWidthPx: 561,
    slotWidthPx: 82,
    stageHeightPx: 214,
    characterWidthPx: 76,
    characterHeightPx: 196,
    heroBottomOffsetPx: 7,
    pathColumnWidthPx: 84,
    minimapWidthPx: 90,
    cardMaxWidthPx: SIMULATOR_LAYOUT.cardMaxWidthTabletPx,
    pathGapPx: 8,
    anchorX: 0.5,
    anchorY: 1,
    scaleHeightFactor: 0.88,
    scaleWidthFactor: 0.9,
  },
];

export const SIMULATOR_CHARACTER_LAYOUT = {
  idleFrameRate: LOGIN_LAYOUT.character.idleFrameRate,
  blinkDelayMinMs: LOGIN_LAYOUT.character.blinkDelayMinMs,
  blinkDelayMaxMs: LOGIN_LAYOUT.character.blinkDelayMaxMs,
  blinkFrameMs: LOGIN_LAYOUT.character.blinkFrameMs,
  stageMinWidthPx: 72,
  stageMinHeightPx: 188,
  mobileMaxPx: SIMULATOR_LAYOUT.mobileMaxPx,
  /** Reservado para cuando se reactive el personaje Phaser. */
  effects: {
    advanceLateralRatio: 0.055,
    advanceOutMs: 280,
    advanceReturnMs: 320,
    greetingPoseOffsetPx: 6,
    greetingScalePulse: 1.04,
    greetingDurationMs: 200,
    greetingHoldMs: 80,
    interactGlowDurationMs: 220,
    interactGlowRepeat: 1,
    interactTint: 0xe8d5ff,
    interactTintClearMs: 650,
  },
} as const;

export function resolveSimulatorCharacterProfile(
  viewportWidthPx: number
): SimulatorCharacterBreakpointProfile {
  const sorted = [...SIMULATOR_CHARACTER_BREAKPOINTS].sort(
    (a, b) => b.minViewportWidthPx - a.minViewportWidthPx
  );
  return (
    sorted.find(p => viewportWidthPx >= p.minViewportWidthPx) ??
    SIMULATOR_CHARACTER_BREAKPOINTS[SIMULATOR_CHARACTER_BREAKPOINTS.length - 1]
  );
}

export {
  OFFICE_FURNITURE_ZONES,
  OFFICE_SCENE_INTERACTIVE_BLUEPRINT,
  OFICINA_SCENE_REF,
  resolveOfficeSceneInteractives,
  type SceneInteractiveAnimation,
  type SceneInteractiveElement,
  type SceneInteractiveKind,
  type SceneInteractiveState,
} from './simulation-scene-interactives.config';

/**
 * Variables CSS — opción final (progreso inferior).
 *
 * Tokens: --sim-path-w, --sim-progress-w, --sim-minimap-w, --sim-phaser-slot-w, --sim-card-max-w
 *
 * Phaser futuro (col 3): ver SIMULATOR_CHARACTER_BREAKPOINTS para slotWidthPx,
 * stageHeightPx, heroBottomOffsetPx; activar --sim-phaser-slot-w al montar canvas.
 */
export function simulatorLayoutCssVars(viewportWidthPx = 1366): Record<string, string> {
  const isMobile = viewportWidthPx <= SIMULATOR_LAYOUT.mobileMaxPx;
  const isTablet = !isMobile && viewportWidthPx <= SIMULATOR_LAYOUT.tabletMaxPx;
  const profile = resolveSimulatorCharacterProfile(viewportWidthPx);

  const pathW = isMobile
    ? '100%'
    : `${profile.pathColumnWidthPx}px`;

  const pathGap = isMobile ? SIMULATOR_LAYOUT.pathGapPx : profile.pathGapPx;
  const minimapW = '0px';
  const pathRailW = isMobile ? '100%' : `${profile.pathColumnWidthPx}px`;
  const cardMax = '100%';

  const progressH = isMobile ? '44px' : isTablet ? '40px' : '44px';
  const pedagogySlimW = isMobile
    ? '100%'
    : isTablet
      ? `${SIMULATOR_LAYOUT.pedagogySlimWidthTabletPx}px`
      : `${SIMULATOR_LAYOUT.pedagogySlimWidthPx}px`;

  return {
    ...simulatorTypographyCssVars(),
    '--sim-character-gap': '0px',
    '--sim-character-w': '0px',
    '--sim-character-h': '0px',
    '--sim-character-offset': '0px',
    '--sim-character-shift': '0px',
    '--sim-path-w': pathW,
    '--sim-path-rail-w': pathRailW,
    '--sim-progress-w': progressH,
    '--sim-path-gap': `${pathGap}px`,
    '--sim-minimap-w': minimapW,
    '--sim-phaser-slot-w': '0px',
    '--sim-phaser-slot-w-future': `${profile.slotWidthPx}px`,
    '--sim-card-max-w': cardMax,
    '--sim-pedagogy-gap': `${SIMULATOR_LAYOUT.pedagogyGapPx}px`,
    '--sim-pedagogy-slim-w': pedagogySlimW,
    '--sim-decision-options-min': `${SIMULATOR_LAYOUT.decisionOptionsMinWidthPx}px`,
    '--sim-decision-options-max': `${SIMULATOR_LAYOUT.decisionOptionsMaxWidthPx}px`,
    '--sim-panel-pad': isMobile ? '12px' : '14px',
    '--sim-path-scale': isTablet ? '0.94' : '1',
    '--sim-character-stage-h': '0px',
    '--sim-stage-max-h': isMobile ? 'none' : 'min(78vh, 680px)',
    '--sim-ink': SIMULATION_PALETTE.ink,
    '--sim-purple': SIMULATION_PALETTE.purple,
    '--sim-cyan': SIMULATION_PALETTE.cyan,
  };
}
