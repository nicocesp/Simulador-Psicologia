export type SimulatorCharacterAdvanceDirection = 'left' | 'right';

/** Resuelve dirección lateral sutil al avanzar entre nodos del camino. */
export function resolveCharacterAdvanceDirection(
  previousIndex: number,
  nextIndex: number
): SimulatorCharacterAdvanceDirection {
  if (previousIndex < 0 || nextIndex < 0 || previousIndex === nextIndex) {
    return 'right';
  }
  return nextIndex > previousIndex ? 'right' : 'left';
}

export function shouldPlayNodeAdvance(
  previousNodeKey: string,
  nextNodeKey: string
): boolean {
  return Boolean(previousNodeKey && nextNodeKey && previousNodeKey !== nextNodeKey);
}
