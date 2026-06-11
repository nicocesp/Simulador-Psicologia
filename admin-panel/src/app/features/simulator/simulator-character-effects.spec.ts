import {
  resolveCharacterAdvanceDirection,
  shouldPlayNodeAdvance,
} from './simulator-character-effects.util';

describe('simulator-character-effects', () => {
  it('resolves right when advancing forward on the path', () => {
    expect(resolveCharacterAdvanceDirection(1, 3)).toBe('right');
  });

  it('resolves left when moving backward on the path', () => {
    expect(resolveCharacterAdvanceDirection(4, 2)).toBe('left');
  });

  it('defaults to right for invalid indices', () => {
    expect(resolveCharacterAdvanceDirection(-1, 2)).toBe('right');
  });

  it('detects node key changes', () => {
    expect(shouldPlayNodeAdvance('node-a', 'node-b')).toBe(true);
    expect(shouldPlayNodeAdvance('node-a', 'node-a')).toBe(false);
    expect(shouldPlayNodeAdvance('', 'node-a')).toBe(false);
  });
});
