import { CommonModule } from '@angular/common';
import { Component, computed, input, output } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { SIMULATOR_PATH_RAIL_ASSETS } from './simulator-assets.config';
import type { SimulationNode } from './simulation-path-nodes.config';

@Component({
  selector: 'app-simulation-path-rail',
  standalone: true,
  imports: [CommonModule, MatIconModule],
  templateUrl: './simulation-path-rail.component.html',
  styleUrl: './simulation-path-rail.component.scss',
})
export class SimulationPathRailComponent {
  readonly nodes = input.required<SimulationNode[]>();
  readonly expandedNodeId = input<string | null>(null);
  readonly stackMobile = input(false);
  readonly nodeSelect = output<string>();

  readonly assets = SIMULATOR_PATH_RAIL_ASSETS;

  readonly activeNode = computed(() =>
    this.nodes().find(node => node.state === 'active') ?? null
  );

  readonly activeIndex = computed(() => {
    const idx = this.nodes().findIndex(node => node.state === 'active');
    return idx >= 0 ? idx : 0;
  });

  readonly caption = computed(() => {
    const nodes = this.nodes();
    if (!nodes.length) return '';
    const active = this.activeNode();
    const step = active?.stepNumber
      ?? [...nodes].reverse().find(node => node.state === 'visited')?.stepNumber
      ?? 1;
    const label = active?.shortLabel ?? nodes[step - 1]?.shortLabel ?? '';
    return `${label} · ${step}/${nodes.length}`;
  });

  readonly mapStyle = computed(() => ({
    '--path-hero-index': String(this.activeIndex()),
  }));

  onNodeClick(node: SimulationNode): void {
    if (node.state === 'locked') return;
    this.nodeSelect.emit(node.id);
  }
}
