/** Returns true when the given URL is an active simulation play route. */
export function isGameRoute(url: string): boolean {
  return /\/portal\/simulador\/\d+/.test(url);
}

/** Rutas inmersivas: simulador en juego u office preview a pantalla completa. */
export function isImmersiveRoute(url: string): boolean {
  return isGameRoute(url) || /\/portal\/office-preview/.test(url);
}
