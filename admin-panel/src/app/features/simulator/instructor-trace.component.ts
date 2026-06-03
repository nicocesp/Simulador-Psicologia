import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { SimulationService } from '../../core/api/simulation.service';
import { AttemptTrace, RecentAttempt, RubricEvaluationView } from '../../core/models/simulation.model';

@Component({
  selector: 'app-instructor-trace',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule, MatProgressBarModule],
  template: `
    <section class="trace-page">
      <header class="trace-hero liquid-glass psy-game-panel">
        <div>
          <p class="psy-eyebrow">Panel docente</p>
          <h2>Trazabilidad y rúbrica evaluativa</h2>
          <p>Revisa rutas, interacciones, herramientas de apoyo, decisiones, bitácoras y competencias.</p>
        </div>
      </header>
      @if (loading()) {
        <mat-progress-bar mode="indeterminate" />
      }
      @if (error()) {
        <div class="state-card error-state" role="alert">{{ error() }}</div>
      }
      <div class="trace-layout">
        <aside class="attempt-list liquid-glass psy-game-panel">
          <h3>Intentos recientes</h3>
          @if (!loading() && !attempts().length) {
            <p class="empty-inline">Aún no hay evaluaciones registradas.</p>
          }
          @for (attempt of attempts(); track attempt.attemptId) {
            <button class="attempt-card psy-liquid-ripple" type="button" (click)="open(attempt)">
              <strong>{{ attempt.studentAlias }}</strong>
              <span>{{ attempt.caseTitle }}</span>
              <em>{{ attempt.status }} · {{ attempt.accumulatedScore }} pts</em>
            </button>
          }
        </aside>
        <main class="trace-detail">
          @if (trace(); as item) {
            <section class="trace-summary liquid-glass psy-game-panel">
              <div>
                <p class="psy-eyebrow">{{ item.studentAlias }}</p>
                <h3>{{ item.caseTitle }}</h3>
                <p>{{ item.status }} · Puntaje {{ item.accumulatedScore }} · Estrés {{ item.stressIndex }}%</p>
                <p>Inicio: {{ item.startedAt }} @if (item.endedAt) { · Fin: {{ item.endedAt }} }</p>
                <p>Confianza {{ item.metrics.userTrust }}% · Riesgo {{ item.metrics.victimRisk }}%
                  @if (item.safeExitUsed) { · Salida segura utilizada }</p>
                <p>Adecuadas {{ item.adequateDecisions }} · Riesgosas {{ item.riskyDecisions }}
                  · Inadecuadas {{ item.inadequateDecisions }} · Alertas {{ item.prohibitedDecisions }}</p>
              </div>
            </section>
            <section class="timeline liquid-glass psy-game-panel">
              <h3>Línea de tiempo</h3>
              @for (event of item.events; track $index) {
                <article class="event-row">
                  <mat-icon>{{ iconFor(event.type) }}</mat-icon>
                  <div>
                    <strong>{{ event.type }} @if (event.classification) { · {{ event.classification }} }</strong>
                    <p>{{ event.detail || event.decisionText || event.nodeTitle }}</p>
                    <small>{{ event.occurredAt }}</small>
                  </div>
                </article>
              }
            </section>
            <section class="timeline liquid-glass psy-game-panel">
              <h3>Bitácoras reflexivas</h3>
              @for (reflection of item.reflections; track reflection.nodeId) {
                <article class="reflection-row">
                  <strong>{{ reflection.nodeTitle }}</strong>
                  <p>{{ reflection.text }}</p>
                </article>
              }
            </section>
            @if (rubric(); as rub) {
              <section class="timeline liquid-glass psy-game-panel">
                <h3>{{ rub.rubricName }}</h3>
                @for (criterion of rub.criteria; track criterion.id) {
                  <article class="rubric-row">
                    <div>
                      <strong>{{ criterion.title }}</strong>
                      <p>{{ criterion.description }}</p>
                    </div>
                    <input
                      type="number"
                      min="0"
                      [max]="criterion.maxScore"
                      [(ngModel)]="rubricScores[criterion.id]"
                      (ngModelChange)="clearRubricValidation()"
                      [attr.aria-invalid]="rubricFieldError(criterion.id)"
                    />
                    @if (rubricFieldError(criterion.id); as fieldError) {
                      <small class="rubric-field-error" role="alert">{{ fieldError }}</small>
                    }
                  </article>
                }
                <textarea [(ngModel)]="rubricComment" rows="4" placeholder="Comentario docente"></textarea>
                <button class="psy-button psy-button--primary" type="button" (click)="saveRubric()" [disabled]="savingRubric()">
                  <mat-icon>save</mat-icon>
                  {{ savingRubric() ? 'Guardando…' : 'Guardar rúbrica' }}
                </button>
                @if (rubricMessage()) {
                  <p class="rubric-message" [class.rubric-message--error]="rubricMessageIsError()" role="alert">{{ rubricMessage() }}</p>
                }
              </section>
            }
          } @else {
            <section class="empty-state liquid-glass psy-game-panel">
              <mat-icon>timeline</mat-icon>
              <h3>Selecciona un intento</h3>
              <p>El panel mostrará recorrido, decisiones, herramientas de apoyo y rúbrica.</p>
            </section>
          }
        </main>
      </div>
    </section>
  `,
  styles: [`
    .trace-page { display: grid; gap: 18px; }
    .trace-hero, .trace-summary, .timeline, .attempt-list, .empty-state {
      border-radius: 22px;
      padding: 20px;
    }
    .trace-hero h2 {
      margin: 0;
      font-family: 'Poppins', system-ui, sans-serif;
      letter-spacing: 0;
      font-size: clamp(2rem, 4vw, 3rem);
    }
    .trace-hero p:not(.psy-eyebrow), .trace-summary p, .event-row p, .reflection-row p, .rubric-row p, .empty-state p {
      margin: 6px 0 0;
      color: var(--psy-muted);
      line-height: 1.55;
    }
    .trace-layout { display: grid; grid-template-columns: minmax(260px, .36fr) minmax(0, 1fr); gap: 18px; align-items: start; }
    .attempt-list { display: grid; gap: 10px; }
    .attempt-list h3, .timeline h3, .trace-summary h3, .empty-state h3 { margin: 0; font-family: 'Poppins', system-ui, sans-serif; letter-spacing: 0; }
    .attempt-card {
      display: grid;
      gap: 4px;
      min-height: 88px;
      padding: 12px;
      border: 1px solid var(--psy-border);
      border-radius: 16px;
      background: rgba(255,255,255,.62);
      text-align: left;
      cursor: pointer;
    }
    .attempt-card span, .attempt-card em { color: var(--psy-muted); font-style: normal; }
    .trace-detail { display: grid; gap: 18px; }
    .timeline { display: grid; gap: 12px; }
    .event-row, .reflection-row, .rubric-row {
      display: grid;
      grid-template-columns: auto minmax(0, 1fr);
      gap: 12px;
      padding: 12px;
      border: 1px solid var(--psy-border);
      border-radius: 16px;
      background: rgba(255,255,255,.62);
    }
    .event-row mat-icon { color: var(--psy-blue-deep); }
    .reflection-row, .rubric-row { grid-template-columns: 1fr auto; }
    .rubric-row { align-items: start; }
    .rubric-field-error { display: block; margin-top: 6px; color: #8f2f3d; font-weight: 700; }
    .rubric-message { margin: 0; font-weight: 700; color: var(--psy-green-deep); }
    .rubric-message--error { color: #8f2f3d; }
    .rubric-row input {
      width: 78px;
      min-height: 44px;
      border: 1px solid var(--psy-border);
      border-radius: 12px;
      padding: 0 10px;
      background: rgba(255,255,255,.75);
    }
    textarea {
      width: 100%;
      padding: 14px;
      border: 1px solid var(--psy-border);
      border-radius: 16px;
      background: rgba(255,255,255,.75);
      font: inherit;
    }
    .empty-state { display: grid; justify-items: center; text-align: center; }
    .empty-state mat-icon { font-size: 54px; width: 54px; height: 54px; color: var(--psy-blue-deep); }
    .empty-inline { margin: 0; color: var(--psy-muted); font-weight: 700; }
    @media (max-width: 900px) { .trace-layout { grid-template-columns: 1fr; } }
  `]
})
export class InstructorTraceComponent implements OnInit {
  private readonly simulationService = inject(SimulationService);
  readonly attempts = signal<RecentAttempt[]>([]);
  readonly trace = signal<AttemptTrace | null>(null);
  readonly rubric = signal<RubricEvaluationView | null>(null);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly rubricMessage = signal('');
  readonly rubricMessageIsError = signal(false);
  readonly savingRubric = signal(false);
  readonly rubricValidationErrors = signal<Record<number, string>>({});
  rubricScores: Record<number, number> = {};
  rubricComment = '';

  ngOnInit() {
    this.simulationService.recentAttempts().subscribe({
      next: attempts => {
        this.attempts.set(attempts);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('No fue posible cargar la información.');
        this.loading.set(false);
      }
    });
  }

  open(attempt: RecentAttempt) {
    this.loading.set(true);
    this.error.set('');
    this.simulationService.attemptTrace(attempt.attemptId).subscribe({
      next: trace => {
        this.trace.set(trace);
        this.simulationService.rubric(attempt.attemptId).subscribe({
          next: rubric => {
            this.rubric.set(rubric);
            this.rubricScores = Object.fromEntries(
              rubric.criteria.map(item => [item.id, rubric.scores.find(s => s.criterionId === item.id)?.score ?? 0])
            );
            this.rubricComment = rubric.comment ?? '';
            this.loading.set(false);
          },
          error: () => {
            this.error.set('No fue posible cargar la rúbrica del intento.');
            this.loading.set(false);
          }
        });
      },
      error: () => {
        this.error.set('No fue posible cargar la trazabilidad del intento.');
        this.loading.set(false);
      }
    });
  }

  rubricFieldError(criterionId: number): string | null {
    return this.rubricValidationErrors()[criterionId] ?? null;
  }

  clearRubricValidation() {
    this.rubricValidationErrors.set({});
    if (this.rubricMessageIsError()) {
      this.rubricMessage.set('');
      this.rubricMessageIsError.set(false);
    }
  }

  private validateRubricScores(rubric: RubricEvaluationView): boolean {
    const errors: Record<number, string> = {};
    for (const criterion of rubric.criteria) {
      const score = Number(this.rubricScores[criterion.id] ?? 0);
      if (Number.isNaN(score) || score < 0 || score > criterion.maxScore) {
        errors[criterion.id] = `Debe estar entre 0 y ${criterion.maxScore}.`;
      }
    }
    this.rubricValidationErrors.set(errors);
    return Object.keys(errors).length === 0;
  }

  saveRubric() {
    const trace = this.trace();
    const rubric = this.rubric();
    if (!trace || !rubric) return;
    if (!this.validateRubricScores(rubric)) {
      this.rubricMessage.set('Revisa los puntajes: deben estar dentro del rango de cada criterio.');
      this.rubricMessageIsError.set(true);
      return;
    }
    const scores = rubric.criteria.map(criterion => ({
      criterionId: criterion.id,
      score: Number(this.rubricScores[criterion.id] ?? 0),
      comment: ''
    }));
    this.savingRubric.set(true);
    this.rubricMessage.set('');
    this.rubricMessageIsError.set(false);
    this.simulationService.saveRubric(trace.attemptId, rubric.rubricId, this.rubricComment, scores).subscribe({
      next: saved => {
        this.rubric.set(saved);
        this.rubricMessage.set('La información se guardó correctamente.');
        this.rubricMessageIsError.set(false);
        this.savingRubric.set(false);
      },
      error: () => {
        this.rubricMessage.set('No fue posible guardar los cambios.');
        this.rubricMessageIsError.set(true);
        this.savingRubric.set(false);
      }
    });
  }

  iconFor(type: string) {
    if (type.includes('DECISION')) return 'bolt';
    if (type.includes('TOOL')) return 'construction';
    if (type.includes('WORLD')) return 'open_with';
    if (type.includes('REFLECTION')) return 'edit_note';
    return 'timeline';
  }
}
