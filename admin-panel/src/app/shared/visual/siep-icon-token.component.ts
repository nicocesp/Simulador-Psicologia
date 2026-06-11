import { CommonModule } from '@angular/common';
import { Component, HostBinding, input } from '@angular/core';

export type SiepIconTokenVariant =
  | 'brand'
  | 'case'
  | 'workflow'
  | 'role'
  | 'ethic'
  | 'metric'
  | 'status'
  | 'empty'
  | 'warning'
  | 'success';

@Component({
  selector: 'app-siep-icon-token',
  standalone: true,
  imports: [CommonModule],
  template: `
    <span class="siep-icon-token__backdrop" aria-hidden="true"></span>
    <span
      class="siep-icon-token__icon"
      [attr.aria-hidden]="label() ? null : true"
      [attr.aria-label]="label() || null"
    >{{ tokenGlyph() }}</span>
    <span class="siep-icon-token__spark" aria-hidden="true"></span>
  `,
  styles: [`
    :host {
      --token-accent: #6d28d9;
      --token-ink: color-mix(in srgb, var(--token-accent) 82%, #111827);
      --token-soft: color-mix(in srgb, var(--token-accent) 14%, transparent);
      --token-border: color-mix(in srgb, var(--token-accent) 38%, #ffffff);
      position: relative;
      display: inline-grid;
      place-items: center;
      width: var(--token-size, 52px);
      height: var(--token-size, 52px);
      flex: 0 0 auto;
      color: var(--token-ink);
      isolation: isolate;
    }

    .siep-icon-token__backdrop {
      position: absolute;
      inset: 0;
      border: 2px solid var(--token-border);
      border-radius: 999px;
      background:
        linear-gradient(135deg, rgba(255, 255, 255, 0.9), rgba(255, 255, 255, 0.58)),
        linear-gradient(180deg, var(--token-soft), rgba(255, 255, 255, 0.08));
      box-shadow:
        inset 0 -4px 0 rgba(17, 24, 39, 0.08),
        4px 4px 0 color-mix(in srgb, var(--token-accent) 15%, transparent);
      z-index: -1;
    }

    .siep-icon-token__icon {
      display: inline-grid;
      place-items: center;
      width: calc(var(--token-size, 52px) * 0.48);
      height: calc(var(--token-size, 52px) * 0.48);
      font-family: 'Press Start 2P', 'JetBrains Mono', monospace;
      font-size: calc(var(--token-size, 52px) * 0.18);
      font-weight: 900;
      line-height: 1;
      color: currentColor;
      filter: drop-shadow(0 2px 0 rgba(255, 255, 255, 0.5));
    }

    .siep-icon-token__spark {
      position: absolute;
      right: 7px;
      top: 7px;
      width: 6px;
      height: 6px;
      background: #ffffff;
      box-shadow: -7px 7px 0 color-mix(in srgb, var(--token-accent) 42%, transparent);
      opacity: 0.78;
    }

    :host(.siep-icon-token--brand) .siep-icon-token__backdrop {
      border-radius: 8px;
      background: linear-gradient(135deg, #8b5cf6 0%, #4338ca 100%);
      border-color: rgba(255, 255, 255, 0.18);
      box-shadow: 0 5px 18px rgba(109, 40, 217, 0.32);
    }

    :host(.siep-icon-token--brand) {
      color: #ffffff;
    }

    :host(.siep-icon-token--brand) .siep-icon-token__icon {
      font-size: calc(var(--token-size, 52px) * 0.24);
      letter-spacing: 0;
    }

    :host(.siep-icon-token--case) .siep-icon-token__backdrop {
      border-radius: 999px 999px 999px 18px;
      transform: rotate(-4deg);
    }

    :host(.siep-icon-token--case) .siep-icon-token__icon {
      transform: rotate(4deg);
    }

    :host(.siep-icon-token--workflow) {
      --token-size: 56px;
    }

    :host(.siep-icon-token--workflow) .siep-icon-token__backdrop {
      border-radius: 50%;
      box-shadow:
        inset 0 -5px 0 rgba(17, 24, 39, 0.08),
        0 0 0 6px color-mix(in srgb, var(--token-accent) 9%, transparent),
        4px 4px 0 color-mix(in srgb, var(--token-accent) 14%, transparent);
    }

    :host(.siep-icon-token--role) .siep-icon-token__backdrop {
      border-radius: 50% 50% 8px 8px;
    }

    :host(.siep-icon-token--role)::after {
      content: '';
      position: absolute;
      left: 14px;
      right: 14px;
      bottom: 7px;
      height: 4px;
      border-radius: 999px;
      background: color-mix(in srgb, var(--token-accent) 42%, transparent);
    }

    :host(.siep-icon-token--ethic) .siep-icon-token__backdrop {
      clip-path: polygon(50% 0, 100% 22%, 100% 78%, 50% 100%, 0 78%, 0 22%);
    }

    :host(.siep-icon-token--metric) {
      --token-size: 50px;
    }

    :host(.siep-icon-token--metric) .siep-icon-token__backdrop {
      border-radius: 999px;
      background:
        radial-gradient(circle at 28% 24%, #ffffff 0 18%, transparent 19%),
        linear-gradient(180deg, #ffffff 0%, color-mix(in srgb, var(--token-accent) 9%, #ffffff) 100%);
    }

    :host(.siep-icon-token--status),
    :host(.siep-icon-token--empty) {
      --token-size: 58px;
    }

    :host(.siep-icon-token--status) .siep-icon-token__backdrop {
      border-radius: 50%;
      background: radial-gradient(circle at 35% 30%, #ffffff 0 22%, var(--token-soft) 23% 100%);
    }

    :host(.siep-icon-token--empty) .siep-icon-token__backdrop {
      border-style: dashed;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.62);
      box-shadow: none;
    }

    :host(.siep-icon-token--warning) {
      --token-accent: #d97706;
    }

    :host(.siep-icon-token--success) {
      --token-accent: #16a34a;
    }

    @media (prefers-reduced-motion: no-preference) {
      :host(:hover) .siep-icon-token__backdrop {
        transform: translate(-1px, -1px);
        box-shadow:
          inset 0 -4px 0 rgba(17, 24, 39, 0.08),
          5px 5px 0 color-mix(in srgb, var(--token-accent) 18%, transparent),
          0 0 18px color-mix(in srgb, var(--token-accent) 18%, transparent);
      }
    }

    @media (max-width: 560px) {
      :host {
        --token-size: 44px;
      }

      :host(.siep-icon-token--workflow) {
        --token-size: 48px;
      }
    }
  `]
})
export class SiepIconTokenComponent {
  readonly icon = input.required<string>();
  readonly variant = input<SiepIconTokenVariant>('metric');
  readonly accent = input<string | null>(null);
  readonly label = input('');

  @HostBinding('class.siep-icon-token') readonly tokenClass = true;
  @HostBinding('class.siep-icon-token--brand') get brandClass(): boolean { return this.variant() === 'brand'; }
  @HostBinding('class.siep-icon-token--case') get caseClass(): boolean { return this.variant() === 'case'; }
  @HostBinding('class.siep-icon-token--workflow') get workflowClass(): boolean { return this.variant() === 'workflow'; }
  @HostBinding('class.siep-icon-token--role') get roleClass(): boolean { return this.variant() === 'role'; }
  @HostBinding('class.siep-icon-token--ethic') get ethicClass(): boolean { return this.variant() === 'ethic'; }
  @HostBinding('class.siep-icon-token--metric') get metricClass(): boolean { return this.variant() === 'metric'; }
  @HostBinding('class.siep-icon-token--status') get statusClass(): boolean { return this.variant() === 'status'; }
  @HostBinding('class.siep-icon-token--empty') get emptyClass(): boolean { return this.variant() === 'empty'; }
  @HostBinding('class.siep-icon-token--warning') get warningClass(): boolean { return this.variant() === 'warning'; }
  @HostBinding('class.siep-icon-token--success') get successClass(): boolean { return this.variant() === 'success'; }

  @HostBinding('style.--token-accent')
  get tokenAccent(): string | null {
    return this.accent();
  }

  tokenGlyph(): string {
    const glyphs: Record<string, string> = {
      account_tree: 'RU',
      admin_panel_settings: 'AD',
      analytics: 'AN',
      apartment: 'IN',
      bar_chart: 'FB',
      block: 'NO',
      check_circle: 'OK',
      cloud_off: 'OFF',
      description: 'DO',
      diversity_3: 'CO',
      edit_note: 'ED',
      error: '!',
      error_outline: '!',
      exit_to_app: 'EX',
      folder_open: 'CA',
      forum: 'DI',
      gavel: 'RV',
      grading: 'RU',
      groups: 'GR',
      history: 'HI',
      home_work: 'CA',
      inventory_2: 'VA',
      lock: 'CF',
      manage_accounts: 'US',
      person: 'RO',
      play_arrow: 'GO',
      play_circle: 'GO',
      psychology: 'SI',
      record_voice_over: 'LE',
      route: 'RT',
      school: 'ES',
      shield: 'PR',
      supervisor_account: 'PR',
      track_changes: 'OB',
      travel_explore: 'EX',
      verified: 'OK',
      verified_user: 'OK',
      videogame_asset: 'SIM'
    };
    return glyphs[this.icon()] ?? this.icon().slice(0, 2).toUpperCase();
  }
}
