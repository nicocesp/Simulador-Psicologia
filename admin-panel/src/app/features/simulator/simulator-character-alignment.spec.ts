import {
  CHARACTER_ALIGNMENT_TOLERANCE_PX,
  calibrateSimulatorCharacterAlignment,
  measureCharacterFootDelta,
} from './simulator-character-alignment';
import type { SimulatorCharacterBreakpointProfile } from './simulator-assets.config';

function mockRect(bottom: number, height = 100): DOMRect {
  return {
    bottom,
    top: bottom - height,
    left: 0,
    right: 100,
    width: 100,
    height,
    x: 0,
    y: bottom - height,
    toJSON: () => ({}),
  } as DOMRect;
}

function mockRefs(pathBottom: number, minimapBottom: number, feetBottom: number) {
  const pathColumn = { getBoundingClientRect: () => mockRect(pathBottom) } as HTMLElement;
  const minimapRail = { getBoundingClientRect: () => mockRect(minimapBottom) } as HTMLElement;
  const characterHost = { getBoundingClientRect: () => mockRect(feetBottom, 200) } as HTMLElement;
  return { pathColumn, minimapRail, characterHost };
}

const profile: SimulatorCharacterBreakpointProfile = {
  id: 'desktop-wide',
  minViewportWidthPx: 1101,
  slotWidthPx: 164,
  stageHeightPx: 336,
  characterWidthPx: 148,
  characterHeightPx: 306,
  heroBottomOffsetPx: 5,
  pathColumnWidthPx: 108,
  minimapWidthPx: 132,
  cardMaxWidthPx: 520,
  pathGapPx: 12,
  anchorX: 0.5,
  anchorY: 1,
  scaleHeightFactor: 0.94,
  scaleWidthFactor: 0.92,
};

describe('simulator-character-alignment', () => {
  it('measures foot delta against path/minimap baseline', () => {
    const refs = mockRefs(500, 500, 498);
    expect(measureCharacterFootDelta(refs)).toBe(2);
  });

  it('returns aligned when within tolerance', () => {
    const refs = mockRefs(500, 500, 499.5);
    const result = calibrateSimulatorCharacterAlignment(refs, profile);
    expect(result.aligned).toBe(true);
    expect(result.offsetCorrectionPx).toBe(0);
  });

  it('applies offset correction when feet are above baseline', () => {
    const refs = mockRefs(500, 500, 496);
    const result = calibrateSimulatorCharacterAlignment(refs, profile);
    expect(result.deltaPx).toBe(4);
    expect(result.offsetCorrectionPx).toBe(-3);
    expect(Math.abs(result.scaleCorrection)).toBeGreaterThan(0);
  });

  it('clamps correction to max offset px', () => {
    const refs = mockRefs(500, 500, 490);
    const result = calibrateSimulatorCharacterAlignment(refs, profile);
    expect(Math.abs(result.offsetCorrectionPx)).toBeLessThanOrEqual(3);
  });

  it('respects tolerance constant', () => {
    expect(CHARACTER_ALIGNMENT_TOLERANCE_PX).toBe(1);
  });
});
