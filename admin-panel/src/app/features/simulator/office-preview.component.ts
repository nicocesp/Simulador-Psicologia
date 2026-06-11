import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SiepOfficeSceneComponent } from './siep-office-scene.component';
import { SimulationSceneInteractivesComponent } from './simulation-scene-interactives.component';
import { resolveOfficeSceneInteractives } from './simulation-scene-interactives.config';

/** Preview a escala 1:1 de la oficina pixel-art (inspección visual). */
@Component({
  selector: 'app-office-preview',
  standalone: true,
  imports: [RouterLink, SiepOfficeSceneComponent, SimulationSceneInteractivesComponent],
  templateUrl: './office-preview.component.html',
  styleUrl: './office-preview.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class OfficePreviewComponent {
  readonly previewInteractives = resolveOfficeSceneInteractives({
    activeNodeKey: 'preview',
    worldObjects: [],
  }).map(item => ({ ...item, state: 'interactable' as const }));
}
