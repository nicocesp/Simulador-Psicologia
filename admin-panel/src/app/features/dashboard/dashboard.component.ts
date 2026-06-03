import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatChipsModule } from '@angular/material/chips';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { ReporteService } from '../../core/api/reporte.service';
import { APP_BRAND } from '../../core/config/brand.config';
import { Dashboard } from '../../core/models/sesion.model';

interface DashboardMetric {
  icon: string;
  value: string;
  label: string;
  status: string;
  badgeClass: 'green' | 'purple' | 'blue' | 'orange' | 'neutral';
}

interface LearningGap {
  titulo: string;
  texto: string;
  estado: string;
  icon: string;
  color: 'green' | 'purple' | 'orange' | 'blue';
}

interface TrainingResume {
  caso: string;
  rol: string;
  ultimaAccion: string;
  progreso: number;
  estado: string;
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink, MatChipsModule, MatIconModule, MatTableModule],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss'
})
export class DashboardComponent implements OnInit {
  readonly brand = APP_BRAND;
  private readonly reporteService = inject(ReporteService);

  readonly dashboard = signal<Dashboard | null>(null);
  readonly loading = signal(true);
  readonly error = signal(false);
  readonly cols = ['caso', 'estudiante', 'puntaje', 'estado', 'accion'];
  readonly progressSegments = Array.from({ length: 10 });

  ngOnInit() {
    this.reporteService.getDashboard().subscribe({
      next: value => {
        this.dashboard.set(value);
        this.loading.set(false);
      },
      error: () => {
        this.error.set(true);
        this.loading.set(false);
      }
    });
  }

  hasData(): boolean {
    return !!this.dashboard() && !this.error();
  }

  continuarEntrenamiento(): TrainingResume | null {
    const data = this.dashboard();
    const active = data?.intentosRecientes?.find(
      item => item.estado === 'EN_PROGRESO' || item.estado === 'IN_PROGRESS'
    );
    if (!active) return null;
    return {
      caso: active.casoTitulo,
      rol: 'Psicólogo social en formación',
      ultimaAccion: 'Simulación en curso',
      progreso: active.puntaje && active.puntaje > 0 ? Math.min(100, active.puntaje) : 0,
      estado: 'En curso'
    };
  }

  metrics(): DashboardMetric[] {
    const data = this.dashboard();
    if (!data) {
      return [
        { icon: 'play_circle', value: 'Pendiente', label: 'Simulaciones activas', status: 'Sin datos suficientes', badgeClass: 'neutral' },
        { icon: 'account_tree', value: 'Pendiente', label: 'Casos asignados', status: 'Sin datos suficientes', badgeClass: 'neutral' },
        { icon: 'analytics', value: 'Pendiente', label: 'Promedio formativo', status: 'Sin datos suficientes', badgeClass: 'neutral' },
        { icon: 'warning_amber', value: 'En revisión', label: 'Decisiones críticas', status: 'Sin datos suficientes', badgeClass: 'orange' }
      ];
    }

    const promedioRaw = data.puntajePromedioSimulacion ?? data.puntajePromedioGlobal;
    const promedio =
      promedioRaw && promedioRaw > 0 ? String(Math.round(promedioRaw)) : 'Pendiente';

    const criticas =
      (data.decisionesRiesgosas ?? 0) +
      (data.decisionesInadecuadas ?? 0) +
      (data.decisionesProhibidas ?? 0);

    const simulacionesActivas = data.simulacionesEnProgreso ?? 0;
    const casosAsignados = new Set([
      ...(data.intentosRecientes?.map(i => i.casoTitulo) ?? []),
      ...(data.ultimosIntentos?.map(i => i.casoTitulo) ?? []),
      ...(data.ultimasSesiones?.map(s => s.casoTitulo) ?? [])
    ]).size;

    return [
      {
        icon: 'play_circle',
        value: simulacionesActivas > 0 ? String(simulacionesActivas) : 'Pendiente',
        label: 'Simulaciones activas',
        status: simulacionesActivas > 0 ? 'En curso' : 'Sin simulaciones activas',
        badgeClass: simulacionesActivas > 0 ? 'purple' : 'neutral'
      },
      {
        icon: 'account_tree',
        value: casosAsignados > 0 ? String(casosAsignados) : 'Pendiente',
        label: 'Casos asignados',
        status: casosAsignados > 0 ? 'Catálogo activo' : 'Sin casos registrados',
        badgeClass: casosAsignados > 0 ? 'blue' : 'neutral'
      },
      {
        icon: 'analytics',
        value: promedio,
        label: 'Promedio formativo',
        status: promedio === 'Pendiente' ? 'Sin datos suficientes' : 'Evaluación activa',
        badgeClass: promedio === 'Pendiente' ? 'neutral' : 'green'
      },
      {
        icon: 'warning_amber',
        value: criticas > 0 ? String(criticas) : 'Pendiente',
        label: 'Decisiones críticas',
        status: criticas > 0 ? 'Requiere revisión' : 'Sin alertas registradas',
        badgeClass: criticas > 0 ? 'orange' : 'neutral'
      }
    ];
  }

  actividadDocenteVacia(): boolean {
    const data = this.dashboard();
    if (!data) return true;
    return (
      (data.simulacionesCompletadas ?? 0) === 0 &&
      (data.simulacionesEnProgreso ?? 0) === 0 &&
      (data.decisionesAdecuadas ?? 0) === 0
    );
  }

  brechasSinDatosSuficientes(): boolean {
    return !this.loading() && !this.error() && !this.hasData();
  }

  brechas(): LearningGap[] {
    const data = this.dashboard();
    if (!data) return [];

    const gaps: LearningGap[] = [];
    const criticas =
      (data.decisionesRiesgosas ?? 0) +
      (data.decisionesInadecuadas ?? 0) +
      (data.decisionesProhibidas ?? 0);

    if (criticas > 0) {
      gaps.push({
        titulo: 'Decisiones críticas',
        texto: `${criticas} decisión(es) requieren revisión docente.`,
        estado: 'En revisión',
        icon: 'gavel',
        color: 'purple'
      });
    }

    if ((data.simulacionesEnProgreso ?? 0) === 0 && (data.simulacionesCompletadas ?? 0) === 0) {
      gaps.push({
        titulo: 'Simulaciones',
        texto: 'Aún no hay simulaciones registradas en el periodo.',
        estado: 'Pendiente',
        icon: 'travel_explore',
        color: 'blue'
      });
    } else if ((data.simulacionesEnProgreso ?? 0) > 0) {
      gaps.push({
        titulo: 'Seguimiento activo',
        texto: `${data.simulacionesEnProgreso} simulación(es) en progreso.`,
        estado: 'En curso',
        icon: 'play_circle',
        color: 'green'
      });
    }

    if (!gaps.length) {
      gaps.push({
        titulo: 'Sin brechas registradas',
        texto: 'No hay alertas formativas con los datos actuales.',
        estado: 'Adecuado',
        icon: 'verified',
        color: 'green'
      });
    }

    return gaps;
  }

  actividadDocente(): { titulo: string; valor: number | string }[] {
    const data = this.dashboard();
    if (!data) return [];

    return [
      { titulo: 'Simulaciones completadas', valor: data.simulacionesCompletadas ?? 0 },
      { titulo: 'Simulaciones en progreso', valor: data.simulacionesEnProgreso ?? 0 },
      { titulo: 'Decisiones adecuadas', valor: data.decisionesAdecuadas ?? 0 }
    ];
  }

  filledProgressSegments() {
    const training = this.continuarEntrenamiento();
    if (!training) return 0;
    return Math.round(training.progreso / 10);
  }

  rows() {
    const data = this.dashboard();
    const source = data?.intentosRecientes?.length
      ? data.intentosRecientes
      : data?.ultimasSesiones?.length
        ? data.ultimasSesiones.map(s => ({
            casoTitulo: s.casoTitulo,
            estudiante: s.estudiante,
            puntaje: s.puntaje,
            estado: s.completado ? 'COMPLETADO' : 'EN_PROGRESO'
          }))
        : [];

    return source.map(item => ({
      casoTitulo: item.casoTitulo,
      estudiante: item.estudiante,
      puntajeLabel: item.puntaje && item.puntaje > 0 ? String(item.puntaje) : 'Pendiente',
      estado: this.estadoLabel(item.estado)
    }));
  }

  private estadoLabel(estado: string) {
    if (estado === 'COMPLETADO' || estado === 'SAFE_EXITED') return 'Completado';
    if (estado === 'PENDIENTE') return 'Pendiente';
    return 'En curso';
  }
}
