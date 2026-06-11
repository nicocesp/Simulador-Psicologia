import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import type { SceneInteractiveElement } from './simulation-scene-interactives.config';

/**
 * Capa de hotspots sobre `app-siep-office-scene`.
 * Preparada para click/proximidad vía Phaser; por defecto no captura eventos del simulador.
 */
@Component({
  selector: 'app-simulation-scene-interactives',
  standalone: true,
  host: { sceneOverlay: '' },
  templateUrl: './simulation-scene-interactives.component.html',
  styleUrl: './simulation-scene-interactives.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SimulationSceneInteractivesComponent {
  readonly elements = input<SceneInteractiveElement[]>([]);
  /** Si true, los elementos `interactable` reciben pointer-events (solo preview / Phaser). */
  readonly enablePointerEvents = input(false);

  readonly elementActivate = output<SceneInteractiveElement>();

  onActivate(element: SceneInteractiveElement, event: Event): void {
    const clickable = element.state === 'interactable';

    if (!clickable || !this.enablePointerEvents()) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    this.elementActivate.emit(element);
  }

  trackById(_index: number, element: SceneInteractiveElement): string {
    return element.id;
  }
}
