import {
  OFFICE_SCENE_INTERACTIVE_BLUEPRINT,
  overlapsFurniture,
  resolveOfficeSceneInteractives,
} from './simulation-scene-interactives.config';

describe('simulation-scene-interactives.config', () => {
  it('keeps blueprint hotspots outside furniture zones', () => {
    for (const def of OFFICE_SCENE_INTERACTIVE_BLUEPRINT) {
      expect(overlapsFurniture(def)).toBe(false);
    }
  });

  it('resolves elements with percent positioning', () => {
    const items = resolveOfficeSceneInteractives();
    expect(items.length).toBeGreaterThan(0);
    for (const item of items) {
      expect(item.leftPct).toBeGreaterThanOrEqual(0);
      expect(item.topPct).toBeGreaterThanOrEqual(0);
      expect(item.widthPct).toBeGreaterThan(0);
      expect(item.heightPct).toBeGreaterThan(0);
    }
  });

  it('marks interactable when a mapped world object exists in the active node', () => {
    const items = resolveOfficeSceneInteractives({
      worldObjects: [
        {
          key: 'escucha-segura',
          label: 'Escucha segura',
          type: 'PERSON',
          x: 0,
          y: 0,
          width: 1,
          height: 1,
          color: '#fff',
          icon: 'person',
          shortCode: 'C',
          collision: false,
          interactionPrompt: '',
          interactionText: '',
          decisionOptionId: null,
          toolCode: null,
          dialogue: null,
        },
      ],
      activeNodeKey: 'node-1',
    });

    const npc = items.find(i => i.id === 'npc-escucha-segura');
    expect(npc?.state).toBe('interactable');
  });

  it('marks current object as active after selection', () => {
    const items = resolveOfficeSceneInteractives({
      worldObjects: [
        {
          key: 'escucha-segura',
          label: 'Escucha segura',
          type: 'PERSON',
          x: 0,
          y: 0,
          width: 1,
          height: 1,
          color: '#fff',
          icon: 'person',
          shortCode: 'PAP',
          collision: false,
          interactionPrompt: '',
          interactionText: '',
          decisionOptionId: null,
          toolCode: null,
          dialogue: null,
        },
      ],
      activeNodeKey: 'node-1',
      currentObjectKey: 'escucha-segura',
    });

    const npc = items.find(i => i.id === 'npc-escucha-segura');
    expect(npc?.state).toBe('active');
  });
});
