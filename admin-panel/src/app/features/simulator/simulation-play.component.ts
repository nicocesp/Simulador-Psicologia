import { CommonModule } from '@angular/common';
import {
  Component, HostListener, OnInit, ViewChild, computed, inject, signal,
} from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { SimulationService } from '../../core/api/simulation.service';
import {
  DialogueState, MapObjectState, ProgressMapState, SimulationAttemptState, SimulationDecisionOption,
  SimulationFeedback, SimulationWorldState, ToolUseResult
} from '../../core/models/simulation.model';
import { DialoguePanelComponent } from './dialogue-panel.component';
import { JournalPanelComponent, JournalSaveState } from './journal-panel.component';
import { AudioService } from './audio.service';
import { SiepParticleLayerComponent } from '../../shared/visual/siep-particle-layer.component';
import { PROTOCOL_INFO_MESSAGE } from './hospital-map.config';
import { COMISARIA_AMBIENT_INFO } from './comisaria-map.config';
import {
  getRiskyInteractionDef,
  isRiskyInteraction,
} from './risky-interaction.config';
import {
  getSceneDisplayLabel,
  getSceneInteractionDescription,
  isSceneAmbientInteraction,
} from './scene-map-display.util';
import { buildPathNodeViews } from './simulation-path-nodes.config';
import { SIMULATOR_LAYOUT, simulatorLayoutCssVars } from './simulator-assets.config';
import { SimulationPathRailComponent } from './simulation-path-rail.component';
import { SimulationDecisionCardComponent } from './simulation-decision-card.component';
import { SimulationPedagogyPanelComponent } from './simulation-pedagogy-panel.component';
import type { SimulationPathNodeView } from './simulation-path-nodes.config';

@Component({
  selector: 'app-simulation-play',
  standalone: true,
  imports: [
    CommonModule, RouterLink, MatIconModule, MatProgressBarModule,
    DialoguePanelComponent, JournalPanelComponent, SiepParticleLayerComponent,
    SimulationPathRailComponent, SimulationDecisionCardComponent, SimulationPedagogyPanelComponent,
  ],
  templateUrl: './simulation-play.component.html',
  styleUrl: './simulation-play.component.scss',
})
export class SimulationPlayComponent implements OnInit {
  private readonly simulationService = inject(SimulationService);
  private readonly route = inject(ActivatedRoute);
  private readonly audio = inject(AudioService);

  @ViewChild('journalPanel') private journalPanel?: JournalPanelComponent;

  readonly attempt    = signal<SimulationAttemptState | null>(null);
  readonly pendingActiveAttempt = signal<SimulationAttemptState | null>(null);
  readonly showResumePrompt = signal(false);
  readonly progressMap = signal<ProgressMapState | null>(null);
  readonly world      = signal<SimulationWorldState | null>(null);
  readonly loading    = signal(true);
  readonly busy       = signal(false);
  readonly error      = signal('');
  readonly actionError = signal('');
  readonly journalMessage      = signal('');
  readonly journalSaveState    = signal<JournalSaveState>('idle');
  private readonly pendingRestrictedInteraction = signal<MapObjectState | null>(null);
  readonly selectedInteraction = signal<MapObjectState | null>(null);
  readonly dialogue    = signal<DialogueState | null>(null);
  readonly stressPulse = signal(false);
  readonly a11yAnnouncement = signal('');
  readonly journalOpen  = signal(false);
  readonly fadeActive   = signal(false);
  readonly selectedDecisionId = signal<number | null>(null);
  readonly decisionCardExpanded = signal(true);
  readonly pillarIconFailed = signal<Set<string>>(new Set());
  readonly viewportWidth = signal(typeof window !== 'undefined' ? window.innerWidth : 1366);

  readonly pathNodes = computed(() => {
    const map = this.progressMap();
    const game = this.attempt();
    const currentKey = map?.currentNodeKey ?? game?.currentNode.key ?? '';
    const visited = map?.visitedNodeKeys ?? [];
    const progressNodes = map?.nodes.length
      ? map.nodes.map(node => ({ key: node.key, label: node.label }))
      : game
        ? [{ key: game.currentNode.key, label: game.currentNode.title }]
        : [];
    return buildPathNodeViews(progressNodes, currentKey, visited);
  });

  readonly activePathNode = computed(() =>
    this.pathNodes().find(node => node.state === 'active') ?? null
  );

  readonly progressSequenceLabel = computed(() => {
    const nodes = this.pathNodes();
    if (!nodes.length) return '';
    const active = nodes.find(n => n.state === 'active');
    const step = active?.stepNumber
      ?? [...nodes].reverse().find(n => n.state === 'visited')?.stepNumber
      ?? 1;
    return `SECUENCIAS - ${step}/${nodes.length}`;
  });

  readonly getSceneLabelFn = (obj: MapObjectState) => this.getSceneLabel(obj);
  readonly objectIconFn = (obj: MapObjectState) => this.objectIcon(obj);

  readonly stressVignetteLevel = computed(() => {
    const s = this.attempt()?.stressIndex ?? 0;
    if (s < 40) return 0;
    return Math.min(0.45, 0.05 + ((s - 40) / 60) * 0.4);
  });

  readonly isMobileViewport = computed(
    () => this.viewportWidth() <= SIMULATOR_LAYOUT.mobileMaxPx
  );

  /** QA: solo permitir decisiones en nodo activo y intento en curso. */
  readonly canChooseDecisions = computed(() => {
    const game = this.attempt();
    const active = this.activePathNode();
    if (!game || game.status !== 'IN_PROGRESS' || this.busy()) return false;
    if (!active || active.state !== 'active') return false;
    return game.currentNode.key === active.id;
  });

  layoutCssVars(): Record<string, string> {
    return simulatorLayoutCssVars(this.viewportWidth());
  }

  progressAriaLabel(node: SimulationPathNodeView): string {
    return `${node.tooltip} — progreso ${node.stepNumber} de ${this.pathNodes().length}`;
  }

  selectPathNode(nodeId: string): void {
    const node = this.pathNodes().find(n => n.id === nodeId);
    if (!node) return;
    if (node.state === 'active') {
      this.decisionCardExpanded.update(expanded => !expanded);
      this.a11yAnnouncement.set(
        this.decisionCardExpanded()
          ? `Tarjeta de decisión abierta: ${node.tooltip}`
          : `Tarjeta de decisión cerrada: ${node.tooltip}`
      );
      return;
    }
    if (node.state === 'visited') {
      this.a11yAnnouncement.set(`Escenario completado: ${node.tooltip}`);
      return;
    }
    this.a11yAnnouncement.set('Escenario bloqueado. Avanza en el camino formativo para desbloquearlo.');
  }

  chooseDecision(option: SimulationDecisionOption): void {
    this.chooseDecisionOption(option);
  }

  @HostListener('window:resize')
  onViewportResize(): void {
    this.viewportWidth.set(window.innerWidth);
  }

  ngOnInit() {
    const id = Number(this.route.snapshot.paramMap.get('caseVersionId'));
    if (!id) { this.error.set('Caso no encontrado.'); this.loading.set(false); return; }

    this.simulationService.getActiveAttempt(id).subscribe({
      next: active => {
        if (active?.status === 'IN_PROGRESS') {
          this.pendingActiveAttempt.set(active);
          this.showResumePrompt.set(true);
          this.loading.set(false);
          return;
        }
        this.beginAttempt(id, false);
      },
      error: () => this.beginAttempt(id, false)
    });
  }

  resumeAttempt() {
    const active = this.pendingActiveAttempt();
    if (!active) return;
    this.showResumePrompt.set(false);
    this.loading.set(true);
    this.bootstrapAttempt(active);
  }

  startNewAttempt() {
    const id = Number(this.route.snapshot.paramMap.get('caseVersionId'));
    if (!id) return;
    this.showResumePrompt.set(false);
    this.loading.set(true);
    this.beginAttempt(id, true);
  }

  private beginAttempt(caseVersionId: number, forceNew: boolean) {
    this.simulationService.startAttempt(caseVersionId, forceNew).subscribe({
      next: attempt => this.bootstrapAttempt(attempt),
      error: () => {
        this.error.set('No pudimos iniciar la simulación. Revisa tus permisos.');
        this.loading.set(false);
      }
    });
  }

  private bootstrapAttempt(attempt: SimulationAttemptState) {
    this.attempt.set(attempt);
    this.decisionCardExpanded.set(true);
    this.persistAttemptToken(attempt);
    this.loadProgressMap(attempt);
    this.loadWorld(attempt);
  }

  @HostListener('window:keydown', ['$event'])
  handleGlobalInteraction(event: KeyboardEvent) {
    const tag = (event.target as HTMLElement | null)?.tagName;
    const editable = (event.target as HTMLElement | null)?.isContentEditable;

    if (event.key === 'Escape') {
      if (this.journalOpen()) { event.preventDefault(); this.journalOpen.set(false); return; }
      if (this.dialogue())    { event.preventDefault(); this.closeDialogue(); return; }
      const g = this.attempt();
      if (g?.status === 'IN_PROGRESS' && !this.busy()) { event.preventDefault(); this.safeExit(); }
      return;
    }

    if ((event.key === 'j' || event.key === 'J') && tag !== 'INPUT' && tag !== 'TEXTAREA' && !editable) {
      event.preventDefault();
      this.journalOpen.set(!this.journalOpen());
    }
  }

  openInteraction(interaction: MapObjectState) {
    const game = this.attempt();
    if (!game || game.status !== 'IN_PROGRESS') return;

    if (isSceneAmbientInteraction(interaction.key)) {
      this.showAmbientDialogue(interaction);
      return;
    }

    if (isRiskyInteraction(interaction.key)) {
      this.showRiskyActionWarning(interaction);
      return;
    }

    this.openBackendInteraction(interaction);
  }

  handleFrontendChoice(key: string) {
    if (key === 'frontend:cancel-restricted') {
      this.pendingRestrictedInteraction.set(null);
      this.closeDialogue();
      return;
    }
    if (key === 'frontend:proceed-restricted') {
      const interaction = this.pendingRestrictedInteraction();
      this.pendingRestrictedInteraction.set(null);
      this.dialogue.set(null);
      if (interaction) this.openBackendInteraction(interaction);
    }
  }

  getSceneLabel(obj: MapObjectState): string {
    return getSceneDisplayLabel(obj, this.world()?.map.key);
  }

  objectIcon(obj: MapObjectState): string {
    if (obj.icon) return obj.icon;
    return ({
      PERSON: 'person',
      OBJECT: 'inventory_2',
      ROUTE: 'signpost',
      TOOL: 'build',
      WARNING: 'warning',
      EXIT: 'door_front',
    } as const)[obj.type] ?? 'touch_app';
  }

  readonly currentObjectPreviews = computed(() => {
    const objects = this.world()?.objects ?? [];
    return objects.filter(obj => !isSceneAmbientInteraction(obj.key)).slice(0, 8);
  });

  onPillarIconError(key: string): void {
    this.pillarIconFailed.update(set => {
      const next = new Set(set);
      next.add(key);
      return next;
    });
  }

  chooseDecisionOption(option: SimulationDecisionOption): void {
    if (!this.canChooseDecisions()) {
      this.a11yAnnouncement.set('Las opciones de decisión no están disponibles en este momento.');
      return;
    }
    this.selectedDecisionId.set(option.id);
    this.a11yAnnouncement.set('Procesando tu decisión...');
    this.executeDecision(option.id);
  }

  private openBackendInteraction(interaction: MapObjectState) {
    const game = this.attempt();
    if (!game || game.status !== 'IN_PROGRESS') return;

    this.selectedInteraction.set(interaction);
    this.busy.set(true);
    this.simulationService.openInteraction(game.attemptId, game.attemptToken, interaction.key).subscribe({
      next: result => {
        this.world.set(result.world);
        this.selectedInteraction.set(result.interaction);
        this.dialogue.set(result.dialogue ?? result.interaction.dialogue);
        this.busy.set(false);
      },
      error: () => { this.showActionError('No pudimos abrir la interacción.'); this.busy.set(false); }
    });
  }

  private showRiskyActionWarning(interaction: MapObjectState) {
    const def = getRiskyInteractionDef(interaction.key);
    if (!def) return;

    this.pendingRestrictedInteraction.set(interaction);
    this.selectedInteraction.set(interaction);
    this.dialogue.set({
      key: `risky-warning-${interaction.key}`,
      speakerName: def.speakerName,
      portraitKey: def.portraitKey,
      emotion: 'concerned',
      lines: [{
        order: 1,
        speakerName: def.speakerName,
        text: def.warningMessage,
        emotion: 'concerned',
      }],
      choices: [
        {
          key: 'frontend:cancel-restricted',
          text: 'Cancelar',
          decisionOptionId: null,
          requiredToolCode: null,
          effect: {},
          isRecommended: true,
        },
        {
          key: 'frontend:proceed-restricted',
          text: 'Continuar bajo riesgo',
          decisionOptionId: null,
          requiredToolCode: null,
          effect: {},
          isProhibited: true,
        },
      ],
    });
  }

  private showAmbientDialogue(interaction: MapObjectState) {
    this.selectedInteraction.set(interaction);
    const mapKey = this.world()?.map.key;
    const text = interaction.key === 'ambient:protocolo-noticia-dificil'
      ? PROTOCOL_INFO_MESSAGE
      : COMISARIA_AMBIENT_INFO[interaction.key]
        ?? getSceneInteractionDescription(interaction, mapKey);
    this.dialogue.set({
      key: interaction.key,
      speakerName: interaction.label,
      portraitKey: 'info',
      emotion: 'neutral',
      lines: [{
        order: 1,
        speakerName: interaction.label,
        text,
        emotion: 'neutral',
      }],
      choices: [],
    });
  }

  private showActionError(message: string) {
    this.actionError.set(message);
    window.setTimeout(() => this.actionError.set(''), 4500);
  }

  executeDecision(decisionOptionId: number) {
    const game = this.attempt();
    if (!game || this.busy()) return;
    this.busy.set(true);
    this.dialogue.set(null);
    this.journalMessage.set('');
    // QA: API inmediata (sin retraso de 340ms) para que el clic se sienta responsivo.
    this.triggerSceneFade();
    this.simulationService.chooseDecision(game.attemptId, game.attemptToken, decisionOptionId).subscribe({
      next: updated => {
        this.attempt.set(updated);
        this.persistAttemptToken(updated);
        this.selectedInteraction.set(null);
        this.selectedDecisionId.set(null);
        this.journalPanel?.clear();
        this.decisionCardExpanded.set(true);
        this.busy.set(false);
        this.loadProgressMap(updated);
        this.loadWorld(updated);
        this.a11yAnnouncement.set(`Decisión registrada. ${updated.currentNode.title}`);
        if (updated.feedback) {
          window.setTimeout(() => this.dialogue.set(this.buildSupervisionDialogue(updated.feedback!)), 400);
        }
      },
      error: () => {
        this.showActionError('No pudimos ejecutar la intervención.');
        this.selectedDecisionId.set(null);
        this.busy.set(false);
        this.fadeActive.set(false);
      }
    });
  }

  useTool(toolCode: string) {
    const game = this.attempt();
    const target = this.selectedInteraction()?.key ?? null;
    if (!game || this.busy()) return;
    this.busy.set(true);
    this.simulationService.useTool(game.attemptId, game.attemptToken, toolCode, target).subscribe({
      next: (result: ToolUseResult) => {
        this.world.set(result.world);
        const cur = this.attempt();
        if (cur) {
          this.attempt.set({
            ...cur,
            stressIndex: Math.max(0, Math.min(100, cur.stressIndex + result.stressDelta)),
          });
        }
        this.showToolFeedback(result);
        this.busy.set(false);
      },
      error: () => { this.showActionError('No pudimos usar la herramienta.'); this.busy.set(false); }
    });
  }

  closeDialogue() { this.dialogue.set(null); }

  saveReflection(text: string) {
    const game = this.attempt();
    if (!game || !text.trim() || this.busy()) return;
    this.busy.set(true);
    this.journalSaveState.set('saving');
    this.simulationService.saveReflection(game.attemptId, game.attemptToken, game.currentNode.id, text.trim()).subscribe({
      next: () => {
        this.journalMessage.set('Bitácora guardada y cifrada.');
        this.journalSaveState.set('saved');
        this.busy.set(false);
      },
      error: () => {
        this.journalMessage.set('No pudimos guardar la bitácora.');
        this.journalSaveState.set('error');
        this.busy.set(false);
      }
    });
  }

  safeExit() {
    const game = this.attempt();
    if (!game || this.busy()) return;
    this.busy.set(true);
    this.simulationService.safeExit(game.attemptId, game.attemptToken, 'Salida segura solicitada').subscribe({
      next: updated => {
        this.attempt.set(updated);
        this.selectedInteraction.set(null);
        this.dialogue.set(null);
        this.loadWorld(updated);
      },
      error: () => { this.showActionError('No pudimos registrar la salida segura.'); this.busy.set(false); }
    });
  }

  statusLabel(status: SimulationAttemptState['status']): string {
    return ({
      IN_PROGRESS: 'En curso',
      COMPLETED: 'Finalizada',
      SAFE_EXITED: 'Salida segura',
    } as const)[status];
  }

  currentStageLabel(): string {
    const map = this.progressMap();
    const currentKey = this.attempt()?.currentNode.key;
    if (!map?.nodes.length || !currentKey) return 'Escenario actual';
    const index = map.nodes.findIndex(node => node.key === currentKey);
    return index >= 0 ? `Escenario ${index + 1} de ${map.nodes.length}` : 'Escenario actual';
  }

  decisionCountLabel(): string {
    const count = this.attempt()?.currentNode.options?.length ?? 0;
    if (!count) return 'Sin opciones directas';
    return count === 1 ? '1 opción' : `${count} opciones`;
  }

  formatDuration(seconds: number | null | undefined): string {
    if (seconds === null || seconds === undefined) return 'No disponible';
    const minutes = Math.floor(seconds / 60);
    const rest = seconds % 60;
    return minutes > 0 ? `${minutes} min ${rest} s` : `${rest} s`;
  }

  statusLabelA11y(status: SimulationAttemptState['status']): string {
    return ({
      IN_PROGRESS: 'En progreso',
      COMPLETED: 'Finalizado',
      SAFE_EXITED: 'Pausado con salida segura',
    } as const)[status];
  }

  private showToolFeedback(result: ToolUseResult): void {
    this.audio.play('tool-use');
    this.dialogue.set({
      key: `tool-feedback-${result.toolCode}-${Date.now()}`,
      speakerName: result.pertinent ? 'Herramienta pertinente' : 'Herramienta aplicada',
      portraitKey: null,
      emotion: result.pertinent ? 'positive' : 'neutral',
      lines: [
        { order: 1, speakerName: '', text: result.feedbackMessage, emotion: 'neutral' },
        { order: 2, speakerName: '', text: `Estrés ${result.stressDelta >= 0 ? '+' : ''}${result.stressDelta}%`, emotion: 'neutral' },
      ],
      choices: [],
    });
    this.stressPulse.set(true);
    window.setTimeout(() => this.stressPulse.set(false), 700);
    this.announce(result.feedbackMessage);
    window.setTimeout(() => {
      if (this.dialogue()?.key?.startsWith('tool-feedback-')) this.dialogue.set(null);
    }, 5000);
  }

  private buildSupervisionDialogue(feedback: SimulationFeedback): DialogueState {
    const lines: DialogueState['lines'] = [
      { order: 1, speakerName: 'Supervisión clínica', text: feedback.message, emotion: feedback.prohibitedConduct ? 'danger' : 'neutral' },
    ];
    if (feedback.prohibitionReason) {
      lines.push({ order: 2, speakerName: 'Supervisión clínica', text: feedback.prohibitionReason, emotion: 'danger' });
    }
    lines.push({
      order: lines.length + 1,
      speakerName: '',
      text: `Puntaje ${feedback.scoreDelta >= 0 ? '+' : ''}${feedback.scoreDelta} · Estrés ${feedback.stressDelta >= 0 ? '+' : ''}${feedback.stressDelta}% · Confianza ${feedback.trustDelta >= 0 ? '+' : ''}${feedback.trustDelta} · Riesgo ${feedback.victimRiskDelta >= 0 ? '+' : ''}${feedback.victimRiskDelta}`,
      emotion: 'neutral',
    });
    return {
      key: `supervision-${Date.now()}`,
      speakerName: 'Supervisión clínica',
      portraitKey: null,
      emotion: feedback.prohibitedConduct ? 'danger' : feedback.classification === 'ADEQUATE' ? 'positive' : 'neutral',
      lines,
      choices: [],
    };
  }

  /** Transición visual de escena (no bloquea la llamada al backend). */
  private triggerSceneFade(): void {
    this.audio.play('scene-transition');
    this.fadeActive.set(true);
    window.setTimeout(() => this.fadeActive.set(false), 420);
  }

  private loadProgressMap(attempt: SimulationAttemptState) {
    this.simulationService.getProgressMap(attempt.attemptId, attempt.attemptToken).subscribe({
      next: map => this.progressMap.set(map),
      error: () => this.progressMap.set(null),
    });
  }

  private loadWorld(attempt: SimulationAttemptState) {
    this.simulationService.getWorld(attempt.attemptId, attempt.attemptToken).subscribe({
      next: world => {
        this.world.set(world);
        this.loading.set(false);
        this.busy.set(false);
        window.setTimeout(() => this.fadeActive.set(false), 80);
      },
      error: () => {
        this.error.set('No pudimos cargar los datos del escenario.');
        this.loading.set(false);
        this.busy.set(false);
        this.fadeActive.set(false);
      },
    });
  }

  private announce(message: string): void {
    this.a11yAnnouncement.set('');
    window.setTimeout(() => this.a11yAnnouncement.set(message), 50);
  }

  private persistAttemptToken(attempt: SimulationAttemptState) {
    sessionStorage.setItem(`siep_attempt_${attempt.caseVersionId}`, JSON.stringify({
      attemptId: attempt.attemptId,
      attemptToken: attempt.attemptToken,
    }));
  }
}
