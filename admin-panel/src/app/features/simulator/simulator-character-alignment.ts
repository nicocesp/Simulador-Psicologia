import type { SimulatorCharacterBreakpointProfile } from './simulator-assets.config';

export const CHARACTER_ALIGNMENT_TOLERANCE_PX = 1;
export const CHARACTER_MAX_OFFSET_CORRECTION_PX = 3;
export const CHARACTER_MAX_SCALE_CORRECTION = 0.02;

export interface SimulatorCharacterAlignmentRefs {
  characterHost: HTMLElement;
  pathColumn: HTMLElement;
  minimapRail: HTMLElement;
}

export interface SimulatorCharacterAlignmentResult {
  profileId: string;
  baselinePx: number;
  feetPx: number;
  deltaPx: number;
  offsetCorrectionPx: number;
  scaleCorrection: number;
  aligned: boolean;
}

/**
 * Mide la diferencia entre la base del camino/minimapa y los pies del personaje (borde inferior del host).
 * deltaPx > 0 → pies por encima de la base → bajar personaje (reducir margin-bottom / offset).
 */
export function measureCharacterFootDelta(refs: SimulatorCharacterAlignmentRefs): number {
  const pathBottom = refs.pathColumn.getBoundingClientRect().bottom;
  const minimapBottom = refs.minimapRail.getBoundingClientRect().bottom;
  const baselinePx = (pathBottom + minimapBottom) / 2;
  const feetPx = refs.characterHost.getBoundingClientRect().bottom;
  return Math.round((baselinePx - feetPx) * 10) / 10;
}

export function calibrateSimulatorCharacterAlignment(
  refs: SimulatorCharacterAlignmentRefs,
  profile: SimulatorCharacterBreakpointProfile,
  previous?: Pick<SimulatorCharacterAlignmentResult, 'offsetCorrectionPx' | 'scaleCorrection'>
): SimulatorCharacterAlignmentResult {
  const deltaPx = measureCharacterFootDelta(refs);
  const pathBottom = refs.pathColumn.getBoundingClientRect().bottom;
  const minimapBottom = refs.minimapRail.getBoundingClientRect().bottom;
  const baselinePx = (pathBottom + minimapBottom) / 2;
  const feetPx = refs.characterHost.getBoundingClientRect().bottom;

  if (Math.abs(deltaPx) <= CHARACTER_ALIGNMENT_TOLERANCE_PX) {
    return {
      profileId: profile.id,
      baselinePx,
      feetPx,
      deltaPx,
      offsetCorrectionPx: previous?.offsetCorrectionPx ?? 0,
      scaleCorrection: previous?.scaleCorrection ?? 0,
      aligned: true,
    };
  }

  let offsetCorrectionPx = (previous?.offsetCorrectionPx ?? 0) - deltaPx;
  offsetCorrectionPx = clamp(
    -CHARACTER_MAX_OFFSET_CORRECTION_PX,
    CHARACTER_MAX_OFFSET_CORRECTION_PX,
    Math.round(offsetCorrectionPx)
  );

  let scaleCorrection = (previous?.scaleCorrection ?? 0) + deltaPx * -0.004;
  scaleCorrection = clamp(
    -CHARACTER_MAX_SCALE_CORRECTION,
    CHARACTER_MAX_SCALE_CORRECTION,
    Math.round(scaleCorrection * 1000) / 1000
  );

  const residual = deltaPx + offsetCorrectionPx - (previous?.offsetCorrectionPx ?? 0);
  const aligned =
    Math.abs(residual) <= CHARACTER_ALIGNMENT_TOLERANCE_PX ||
    Math.abs(offsetCorrectionPx) >= CHARACTER_MAX_OFFSET_CORRECTION_PX;

  return {
    profileId: profile.id,
    baselinePx,
    feetPx,
    deltaPx,
    offsetCorrectionPx,
    scaleCorrection,
    aligned,
  };
}

function clamp(min: number, max: number, value: number): number {
  return Math.min(max, Math.max(min, value));
}
