import { CommonModule } from '@angular/common';
import { Component, input, output } from '@angular/core';
import { LOGIN_PEDAGOGY_PILLARS } from '../login/login-assets.config';
import type { SimulationNode } from './simulation-path-nodes.config';

@Component({
  selector: 'app-simulation-pedagogy-panel',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './simulation-pedagogy-panel.component.html',
  styleUrl: './simulation-pedagogy-panel.component.scss',
})
export class SimulationPedagogyPanelComponent {
  readonly activeNode = input<SimulationNode | null>(null);
  /** `slim`: columna iconos (~48px). `rail`: 2×2. `bar`: franja horizontal móvil. */
  readonly variant = input<'slim' | 'rail' | 'bar'>('slim');
  readonly failedIcons = input<Set<string>>(new Set());
  readonly iconError = output<string>();
  readonly pillars = LOGIN_PEDAGOGY_PILLARS;
}
