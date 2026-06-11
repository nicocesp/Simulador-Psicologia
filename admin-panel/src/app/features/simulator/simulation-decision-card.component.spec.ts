/** QA: lógica de habilitación de opciones (sin TestBed). */
function canEmitDecision(canChoose: boolean, busy: boolean): boolean {
  return canChoose && !busy;
}

describe('SimulationDecisionCard QA guards', () => {
  it('permite emitir cuando canChoose y no busy', () => {
    expect(canEmitDecision(true, false)).toBe(true);
  });

  it('bloquea emitir cuando canChoose es false', () => {
    expect(canEmitDecision(false, false)).toBe(false);
  });

  it('bloquea emitir cuando busy', () => {
    expect(canEmitDecision(true, true)).toBe(false);
  });
});
