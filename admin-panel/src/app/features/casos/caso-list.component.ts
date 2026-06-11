import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatChipsModule } from '@angular/material/chips';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { CasoService } from '../../core/api/caso.service';
import { Caso } from '../../core/models/caso.model';
import { ConfirmDialogComponent } from '../../shared/confirm/confirm-dialog.component';

@Component({
  selector: 'app-caso-list',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    MatCardModule,
    MatTableModule,
    MatButtonModule,
    MatIconModule,
    MatChipsModule,
    MatProgressBarModule,
    ConfirmDialogComponent
  ],
  template: `
    <div class="page-header">
      <h1 class="page-title">Casos psicosociales</h1>
      <a class="psy-button psy-button--primary" routerLink="/portal/casos/nuevo">
        <mat-icon>add</mat-icon> Nuevo caso
      </a>
    </div>

    @if (loading()) {
      <mat-progress-bar mode="indeterminate"></mat-progress-bar>
    }

    @if (error()) {
      <p class="state-message state-message--error" role="alert">{{ error() }}</p>
    }

    @if (message()) {
      <p class="state-message" role="status">{{ message() }}</p>
    }

    <mat-card class="case-list-card siep-soft-panel">
      <mat-card-content
        class="siep-hscroll-hint"
        aria-label="Tabla de casos. Desliza horizontalmente para ver más columnas.">
        @if (!loading() && !error() && !casos().length) {
          <p class="empty-state">No hay casos registrados. Crea el primero para comenzar.</p>
        } @else {
          <table mat-table [dataSource]="casos()" class="full-width">
            <ng-container matColumnDef="titulo">
              <th mat-header-cell *matHeaderCellDef>Título</th>
              <td mat-cell *matCellDef="let c">{{ c.titulo }}</td>
            </ng-container>
            <ng-container matColumnDef="escenarios">
              <th mat-header-cell *matHeaderCellDef>Escenarios</th>
              <td mat-cell *matCellDef="let c">{{ c.escenarios?.length ?? '—' }}</td>
            </ng-container>
            <ng-container matColumnDef="estado">
              <th mat-header-cell *matHeaderCellDef>Estado</th>
              <td mat-cell *matCellDef="let c">
                <mat-chip [color]="c.activo ? 'primary' : 'warn'" highlighted>
                  {{ c.activo ? 'Activo' : 'Inactivo' }}
                </mat-chip>
              </td>
            </ng-container>
            <ng-container matColumnDef="acciones">
              <th mat-header-cell *matHeaderCellDef>Acciones</th>
              <td mat-cell *matCellDef="let c">
                <a
                  mat-icon-button
                  type="button"
                  [routerLink]="['/portal/casos', c.id, 'editar']"
                  aria-label="Editar caso"
                >
                  <mat-icon>edit</mat-icon>
                </a>
                <button
                  mat-icon-button
                  type="button"
                  color="warn"
                  aria-label="Eliminar caso"
                  [disabled]="deleting()"
                  (click)="pedirEliminar(c)"
                >
                  <mat-icon>delete</mat-icon>
                </button>
              </td>
            </ng-container>
            <tr mat-header-row *matHeaderRowDef="cols"></tr>
            <tr mat-row *matRowDef="let row; columns: cols;"></tr>
          </table>
        }
      </mat-card-content>
    </mat-card>

    <app-confirm-dialog
      [open]="!!confirmTarget()"
      title="Eliminar caso"
      [message]="confirmMessage()"
      confirmLabel="Eliminar"
      [loading]="deleting()"
      (cancel)="confirmTarget.set(null)"
      (confirm)="confirmarEliminar()"
    />
  `,
  styles: [`
    .page-header { display: flex; align-items: center; justify-content: space-between; gap: 16px; margin-bottom: 24px; }
    .page-title { font-size: clamp(1.8rem, 3vw, 2.5rem); font-weight: 800; color: var(--siep-blue); margin: 0; letter-spacing: 0; }
    .full-width { width: 100%; }
    .case-list-card { overflow: hidden; }
    .case-list-card mat-card-content { overflow-x: auto; -webkit-overflow-scrolling: touch; }
    .case-list-card .full-width { min-width: 520px; }
    .full-width tr.mat-mdc-row { transition: background 140ms ease, box-shadow 140ms ease; }
    .full-width tr.mat-mdc-row:hover { background: rgba(237, 233, 254, .52); box-shadow: inset 4px 0 0 var(--siep-primary); }
    .mat-mdc-chip { background: var(--siep-primary-soft) !important; color: var(--siep-primary-dark) !important; }
    .state-message { margin: 0 0 12px; padding: 12px 14px; border-radius: 12px; color: var(--siep-adequate); background: var(--siep-adequate-soft); font-weight: 700; }
    .state-message--error { color: #8f2f3d; background: rgba(143, 47, 61, .1); }
    .empty-state { margin: 16px 0; color: var(--psy-muted); font-weight: 700; }
    @media (max-width: 560px) {
      .page-header { display: grid; }
      .page-header .psy-button { width: 100%; }
      .case-list-card .full-width { min-width: 480px; }
    }
  `]
})
export class CasoListComponent implements OnInit {
  private readonly casoService = inject(CasoService);
  readonly casos = signal<Caso[]>([]);
  readonly loading = signal(true);
  readonly deleting = signal(false);
  readonly error = signal('');
  readonly message = signal('');
  readonly confirmTarget = signal<Caso | null>(null);
  readonly cols = ['titulo', 'escenarios', 'estado', 'acciones'];

  confirmMessage(): string {
    const caso = this.confirmTarget();
    return caso
      ? `¿Eliminar el caso "${caso.titulo}"? Esta acción no se puede deshacer.`
      : '';
  }

  ngOnInit() {
    this.cargar();
  }

  cargar() {
    this.loading.set(true);
    this.error.set('');
    this.casoService.listar().subscribe({
      next: c => {
        this.casos.set(c);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('No fue posible cargar la información.');
        this.loading.set(false);
      }
    });
  }

  pedirEliminar(caso: Caso) {
    this.confirmTarget.set(caso);
  }

  confirmarEliminar() {
    const caso = this.confirmTarget();
    if (!caso || this.deleting()) return;
    this.deleting.set(true);
    this.error.set('');
    this.casoService.eliminar(caso.id).subscribe({
      next: () => {
        this.casos.update(list => list.filter(c => c.id !== caso.id));
        this.message.set('El caso se eliminó correctamente.');
        this.confirmTarget.set(null);
        this.deleting.set(false);
      },
      error: () => {
        this.error.set('No fue posible eliminar el caso.');
        this.deleting.set(false);
      }
    });
  }
}
