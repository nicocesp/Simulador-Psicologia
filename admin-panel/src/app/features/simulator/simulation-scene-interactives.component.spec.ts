import type { SceneInteractiveElement } from './simulation-scene-interactives.config';

/** Lógica pura de activación (espejo de SimulationSceneInteractivesComponent.onActivate). */
function canActivateHotspot(
  element: SceneInteractiveElement,
  enablePointerEvents: boolean
): boolean {
  const clickable = element.state === 'interactable';
  return clickable && enablePointerEvents;
}

const base: SceneInteractiveElement = {
  id: 'npc-escucha-segura',
  kind: 'npc',
  x: 10,
  y: 10,
  width: 40,
  height: 40,
  state: 'interactable',
  leftPct: 2.5,
  topPct: 1.4,
  widthPct: 10,
  heightPct: 5.5,
};

describe('SimulationSceneInteractives activation logic', () => {
  it('allows activation when interactable and pointer events enabled', () => {
    expect(canActivateHotspot(base, true)).toBe(true);
  });

  it('blocks activation when pointer events disabled', () => {
    expect(canActivateHotspot(base, false)).toBe(false);
  });

  it('blocks active state because only interactable hotspots open interactions', () => {
    expect(canActivateHotspot({ ...base, state: 'active' }, true)).toBe(false);
    expect(canActivateHotspot({ ...base, state: 'active' }, false)).toBe(false);
  });

  it('blocks inactive hotspots', () => {
    expect(canActivateHotspot({ ...base, state: 'inactive' }, true)).toBe(false);
  });
});
