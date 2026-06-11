import { CommonModule } from '@angular/common';
import { Component, input, output, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import {
  MapObjectState,
  SimulationAttemptState,
  SimulationDecisionOption,
  SimulationWorldState,
} from '../../core/models/simulation.model';
import type { SimulationNode } from './simulation-path-nodes.config';

@Component({
  selector: 'app-simulation-decision-card',
  standalone: true,
  imports: [CommonModule, MatIconModule],
  templateUrl: './simulation-decision-card.component.html',
  styleUrl: './simulation-decision-card.component.scss',
})
export class SimulationDecisionCardComponent {
  readonly attempt = input.required<SimulationAttemptState | null>();
  readonly activeNode = input<SimulationNode | null>(null);
  readonly world = input<SimulationWorldState | null>(null);
  readonly stageLabel = input('Escenario actual');
  readonly decisionCountLabel = input('Sin opciones directas');
  readonly selectedDecisionId = input<number | null>(null);
  readonly busy = input(false);
  /** Habilita opciones solo con nodo activo e intento en curso (QA opción 4). */
  readonly canChoose = input(true);
  readonly emptyMessage = input('Selecciona una opción del nodo activo o abre un lugar interactivo desde la tarjeta.');
  readonly objectPreviews = input<MapObjectState[]>([]);
  readonly nearbyInteractionKey = input<string | null>(null);
  readonly objectLabel = input<(obj: MapObjectState) => string>((obj) => obj.label);
  readonly objectIcon = input<(obj: MapObjectState) => string>(() => 'touch_app');
  /** `split`: escenario | opciones (opción 4). `stacked`: columna única (móvil). */
  readonly layout = input<'split' | 'stacked'>('split');

  readonly chooseDecision = output<SimulationDecisionOption>();
  readonly interact = output<MapObjectState>();

  readonly pressingDecisionId = signal<number | null>(null);

  onChoose(option: SimulationDecisionOption, event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    if (!this.canChoose() || this.busy()) return;
    this.chooseDecision.emit(option);
  }

  onInteract(obj: MapObjectState, event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    if (!this.canChoose() || this.busy()) return;
    this.interact.emit(obj);
  }

  contextChips(game: SimulationAttemptState): string[] {
    const chips: string[] = [];
    const mapTitle = this.world()?.map?.title;
    const node = this.activeNode();

    if (mapTitle) chips.push(mapTitle);
    if (node?.stepNumber === 1 || node?.id === 'urgencias-crisis') {
      chips.push('Primera escucha');
    }
    if (game.currentNode.sensitiveContent || node?.contentSensitive) {
      chips.push('Contenido sensible');
    }
    if (game.currentNode.terminal) {
      chips.push('Cierre formativo');
    }
    if (game.currentNode.safeExitRequired) chips.push('Salida segura disponible');

    return Array.from(new Set(chips));
  }

  chipClass(chip: string): string {
    if (chip === 'Contenido sensible' || chip === 'Salida segura disponible') return 'pixel-chip--orange';
    if (chip === 'Cierre formativo') return 'pixel-chip--green';
    if (chip === 'Primera escucha') return 'pixel-chip--purple';
    return 'pixel-chip--cyan';
  }

}
