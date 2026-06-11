import { CommonModule } from '@angular/common';
import { Component, computed, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import {
  buildPathNodeViews,
  type SimulationNode,
} from './simulation-path-nodes.config';

export interface MinimapStage {
  key: string;
  label: string;
}

@Component({
  selector: 'app-minimap',
  standalone: true,
  imports: [CommonModule, MatIconModule],
  templateUrl: './minimap.component.html',
  styleUrl: './minimap.component.scss',
})
export class MinimapComponent {
  readonly embedded = input(false);
  readonly pathNodesInput = input<SimulationNode[] | null>(null, { alias: 'pathNodes' });
  readonly stages = input<MinimapStage[]>([]);
  readonly currentNodeKey = input('');
  readonly visitedNodeKeys = input<string[]>([]);

  readonly pathNodes = computed<SimulationNode[]>(() => {
    const synced = this.pathNodesInput();
    if (synced?.length) return synced;
    return buildPathNodeViews(
      this.stages().map(s => ({ key: s.key, label: s.label })),
      this.currentNodeKey(),
      this.visitedNodeKeys()
    );
  });

  readonly activeNode = computed(() =>
    this.pathNodes().find(node => node.state === 'active') ?? null
  );

  readonly currentIndex = computed(() => {
    const idx = this.pathNodes().findIndex(s => s.id === this.currentNodeKey());
    return idx >= 0 ? idx : 0;
  });
}
