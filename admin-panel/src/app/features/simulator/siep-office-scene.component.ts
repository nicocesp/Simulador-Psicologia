import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * Escena de oficina pixel-art 100 % CSS (sin imágenes).
 * Reutilizable como ambientación en login, simulador o preview.
 */
@Component({
  selector: 'app-siep-office-scene',
  standalone: true,
  templateUrl: './siep-office-scene.component.html',
  styleUrl: './siep-office-scene.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class SiepOfficeSceneComponent {
  /** `ambient` = escala reducida en simulador; `full` = 1:1 en preview. */
  readonly scale = input<'ambient' | 'full'>('ambient');
}
