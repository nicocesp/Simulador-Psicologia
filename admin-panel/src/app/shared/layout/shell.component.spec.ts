import { signal } from '@angular/core';

import { isGameRoute, isImmersiveRoute } from './shell-route.util';

describe('ShellComponent game-mode logic', () => {
  it('detects simulador/:id route', () => {
    expect(isGameRoute('/portal/simulador/42')).toBe(true);
  });

  it('does not match simulador list', () => {
    expect(isGameRoute('/portal/simulador')).toBe(false);
  });

  it('does not match other routes', () => {
    expect(isGameRoute('/portal/dashboard')).toBe(false);
  });

  it('detects office-preview as immersive route', () => {
    expect(isImmersiveRoute('/portal/office-preview')).toBe(true);
  });

  it('does not mark dashboard as immersive', () => {
    expect(isImmersiveRoute('/portal/dashboard')).toBe(false);
  });
});
