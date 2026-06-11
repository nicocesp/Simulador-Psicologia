import { CommonModule } from '@angular/common';
import { Component, input, output } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import type { SimulationNode } from './simulation-path-nodes.config';

@Component({
  selector: 'app-simulation-path-track',
  standalone: true,
  imports: [CommonModule, MatIconModule],
  templateUrl: './simulation-path-track.component.html',
  styleUrl: './simulation-path-track.component.scss',
})
export class SimulationPathTrackComponent {
  readonly nodes = input.required<SimulationNode[]>();
  /** `column` = vertical (sidebar desktop/tablet); `row` = horizontal con scroll. */
  readonly layout = input<'row' | 'column'>('column');
  /** Activa apilado centrado y scroll en móvil ≤560px. */
  readonly stackMobile = input(false);
  readonly expandedNodeId = input<string | null>(null);
  readonly nodeSelect = output<string>();
}
