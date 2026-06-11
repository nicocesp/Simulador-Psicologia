import { CommonModule } from '@angular/common';
import { AfterViewChecked, Component, ElementRef, OnDestroy, ViewChild, effect, inject, input, output, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { DialogueChoiceState, DialogueState, MapObjectState } from '../../core/models/simulation.model';
import { AudioService } from './audio.service';

const CHARS_PER_SEC = 22;
const TYPEWRITER_INTERVAL_MS = Math.round(1000 / CHARS_PER_SEC); // ~45ms

@Component({
  selector: 'app-dialogue-panel',
  standalone: true,
  imports: [CommonModule, MatIconModule],
  template: `
    @if (dialogue(); as d) {
      <div #dialogueBox
        class="dialogue-strip"
        [class.strip--warning]="interaction()?.type === 'WARNING'"
        [class.strip--supervisory]="d.speakerName === 'Supervisión clínica'"
        role="dialog"
        aria-modal="false"
        [attr.aria-label]="d.speakerName + ': ' + fullText()"
        aria-live="polite">

        <div class="portrait" aria-hidden="true">
          <mat-icon>{{ portraitIcon(d.portraitKey) }}</mat-icon>
          @if (d.emotion && d.emotion !== 'neutral') {
            <span class="emotion-chip" [attr.data-emotion]="d.emotion"></span>
          }
        </div>

        <!-- Text area -->
        <div class="strip-body">
          <p class="speaker-name">{{ d.speakerName }}</p>
          <p class="dialogue-text" aria-live="polite">{{ displayedText() }}<span class="cursor" [class.cursor--done]="isTypingComplete()" aria-hidden="true">▋</span></p>

          @if (isTypingComplete() && d.choices.length) {
            <div class="choices" role="group" aria-label="Opciones de intervención">
              @for (choice of d.choices; track choice.key) {
                <button
                  type="button"
                  class="choice-btn siep-decision-card"
                  [class.siep-decision-card--adequate]="choice.isRecommended"
                  [class.siep-decision-card--inadequate]="choice.isProhibited"
                  [class.siep-decision-card--ethical]="!choice.isRecommended && !choice.isProhibited"
                  [class.choice-btn--recommended]="choice.isRecommended"
                  [class.choice-btn--prohibited]="choice.isProhibited"
                  [attr.aria-label]="choice.text + (choice.isRecommended ? ' (recomendada)' : '') + (choice.isProhibited ? ' (contraindicada)' : '')"
                  (mouseenter)="onChoiceHover()"
                  (click)="handleChoice(choice)">
                  <span class="choice-btn__icon" aria-hidden="true"></span>
                  <span class="choice-btn__body">
                    <span class="choice-btn__label">{{ choice.text }}</span>
                    @if (choice.isRecommended) {
                      <span class="choice-btn__meta">Recomendada</span>
                    }
                    @if (choice.isProhibited) {
                      <span class="choice-btn__meta">Contraindicada</span>
                    }
                  </span>
                </button>
              }
            </div>
          }

          @if (isTypingComplete() && !d.choices.length) {
            <button type="button" class="close-btn psy-button psy-button--ghost" (click)="close.emit()" aria-label="Cerrar diálogo (Esc)">
              Continuar
            </button>
          }
        </div>
      </div>
    }
  `,
  styles: [`
    .dialogue-strip {
      width: 100%;
      min-height: 110px;
      display: flex;
      align-items: flex-start;
      gap: 0;
      padding: 0;
      background: rgba(8,12,18,.95);
      border-top: 2px solid rgba(196, 181, 253, .45);
      backdrop-filter: blur(16px) saturate(110%);
      animation: strip-rise 160ms cubic-bezier(.2,.8,.2,1) both;
    }
    .strip--warning {
      border-top-color: rgba(217, 119, 6, .55);
    }
    .strip--supervisory {
      border-top-color: rgba(109, 40, 217, .55);
      background: rgba(30, 27, 75, .95);
    }

    .portrait {
      position: relative;
      flex-shrink: 0;
      width: 80px;
      min-height: 110px;
      display: grid;
      place-items: center;
      border-right: 1px solid rgba(196, 181, 253, .25);
      background: rgba(109, 40, 217, .08);
    }
    .portrait mat-icon {
      color: var(--siep-primary, #6D28D9);
      font-size: 32px;
      width: 32px;
      height: 32px;
    }
    .emotion-chip {
      position: absolute;
      bottom: 12px;
      right: 12px;
      width: 10px;
      height: 10px;
      background: var(--siep-primary, #6D28D9);
      border: 2px solid rgba(8,12,18,.92);
      border-radius: 50%;
    }

    .strip-body {
      flex: 1;
      padding: 14px 18px 14px 16px;
      display: flex;
      flex-direction: column;
      gap: 10px;
      min-width: 0;
    }
    .speaker-name {
      margin: 0;
      font-size: var(--sim-fs-kicker, 0.8rem);
      font-weight: 900;
      letter-spacing: .12em;
      text-transform: uppercase;
      color: #C4B5FD;
    }
    .strip--supervisory .speaker-name { color: var(--siep-lavender, #C4B5FD); }
    .strip--warning .speaker-name { color: #FCA5A5; }

    .dialogue-text {
      margin: 0;
      font-size: var(--sim-fs-dialogue, 1.04rem);
      line-height: 1.55;
      color: rgba(232,240,244,.92);
      min-height: 1.55em;
    }
    .cursor {
      display: inline-block;
      animation: blink .6s step-end infinite;
      color: #C4B5FD;
      margin-left: 1px;
    }
    .cursor--done { display: none; }

    .choices {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
      gap: 10px;
      margin-top: 4px;
    }
    .choice-btn {
      display: grid;
      grid-template-columns: auto minmax(0, 1fr);
      gap: 10px;
      align-items: start;
      min-height: 64px;
      padding: 11px 12px;
      border-radius: 14px;
      border: 2px solid rgba(196, 181, 253, .35);
      background: rgba(255,255,255,.06);
      color: rgba(232,240,244,.9);
      font: inherit;
      font-size: var(--sim-fs-dialogue-choice, 0.94rem);
      line-height: 1.4;
      text-align: left;
      cursor: pointer;
      box-shadow: 4px 4px 0 rgba(109, 40, 217, .08);
      transition: border-color 140ms ease, background 140ms ease, transform 140ms ease, box-shadow 140ms ease;
    }
    .choice-btn:hover {
      transform: translateY(-1px);
      border-color: rgba(196, 181, 253, .65);
      background: rgba(109, 40, 217, .12);
      box-shadow: 0 0 18px rgba(109, 40, 217, .16);
    }
    .choice-btn:focus-visible {
      outline: 3px solid rgba(196,181,253,.55);
      outline-offset: 3px;
    }
    .choice-btn__icon {
      display: grid;
      place-items: center;
      width: 30px;
      height: 30px;
      border-radius: 9px;
      background: rgba(109, 40, 217, .12);
      color: #9dc0e8;
    }
    .choice-btn__icon::before {
      content: '';
      width: 10px;
      height: 10px;
      border: 2px solid currentColor;
      border-radius: 2px;
    }
    .choice-btn--recommended .choice-btn__icon::before {
      width: 12px;
      height: 7px;
      border-top: 0;
      border-right: 0;
      border-radius: 0;
      transform: rotate(-45deg);
    }
    .choice-btn--prohibited .choice-btn__icon::before {
      content: '!';
      width: auto;
      height: auto;
      border: 0;
      font-weight: 900;
      line-height: 1;
    }
    .choice-btn__body { display: grid; gap: 5px; min-width: 0; }
    .choice-btn__label { display: block; }
    .choice-btn__meta {
      width: fit-content;
      padding: 2px 8px;
      border-radius: 999px;
      border: 1px solid currentColor;
      font-size: var(--sim-fs-caption, 0.7rem);
      font-weight: 900;
      letter-spacing: .06em;
      text-transform: uppercase;
      opacity: .85;
    }
    .choice-btn--recommended {
      border-color: rgba(37, 99, 235, .58);
      background: rgba(219,234,254,.12);
      color: #DBEAFE;
    }
    .choice-btn--recommended:hover { border-color: rgba(37,99,235,.82); background: rgba(219,234,254,.2); }
    .choice-btn--prohibited {
      border-color: rgba(190,18,60,.52);
      background: rgba(255,228,230,.1);
      color: #FFE4E6;
    }
    .choice-btn--prohibited:hover { border-color: rgba(190,18,60,.74); }

    .close-btn {
      align-self: flex-end;
      font-size: var(--sim-fs-sm, 0.84rem);
      padding: 5px 14px;
      min-height: 34px;
    }

    @keyframes strip-rise {
      from { transform: translateY(100%); opacity: 0; }
      to   { transform: translateY(0);    opacity: 1; }
    }
    @keyframes blink {
      0%, 100% { opacity: 1; }
      50%       { opacity: 0; }
    }
    @media (max-width: 560px) {
      .portrait { width: 56px; }
      .strip-body { padding: 10px 12px; }
    }
    @media (prefers-reduced-motion: reduce) {
      .dialogue-strip { animation: none; }
      .cursor { animation: none; }
    }
  `]
})
export class DialoguePanelComponent implements AfterViewChecked, OnDestroy {
  readonly dialogue    = input<DialogueState | null>(null);
  readonly interaction = input<MapObjectState | null>(null);

  readonly close   = output<void>();
  readonly execute = output<number>();
  readonly useTool = output<string>();
  readonly frontendChoice = output<string>();

  @ViewChild('dialogueBox') private dialogueBox?: ElementRef<HTMLDivElement>;

  readonly displayedText    = signal('');
  readonly isTypingComplete = signal(false);

  private typewriterHandle: ReturnType<typeof setInterval> | null = null;
  private currentLineIndex = 0;
  private readonly audio = inject(AudioService);

  constructor() {
    effect(() => {
      const d = this.dialogue();
      this.stopTypewriter();
      this.currentLineIndex = 0;
      if (d?.lines?.length) {
        this.audio.play('dialogue-open');
        this.startTypewriter(d.lines[0].text);
      } else {
        this.displayedText.set('');
        this.isTypingComplete.set(true);
      }
    });
  }

  onChoiceHover(): void {
    this.audio.play('choice-hover');
  }

  ngAfterViewChecked() {
    // Ensure dialogue box is scrolled to bottom when new text renders
    if (this.dialogueBox) {
      const el = this.dialogueBox.nativeElement;
      el.scrollTop = el.scrollHeight;
    }
  }

  ngOnDestroy() {
    this.stopTypewriter();
  }

  handleChoice(choice: DialogueChoiceState) {
    this.audio.play(choice.isProhibited ? 'choice-error' : 'choice-select');
    if (choice.decisionOptionId != null) {
      this.execute.emit(choice.decisionOptionId);
    } else if (choice.requiredToolCode != null) {
      this.useTool.emit(choice.requiredToolCode);
    } else if (choice.key.startsWith('frontend:')) {
      this.frontendChoice.emit(choice.key);
    }
  }

  fullText(): string {
    return this.dialogue()?.lines?.map(l => l.text).join(' ') ?? '';
  }

  portraitIcon(icon: string | null): string {
    if (icon && /^[a-z0-9_]+$/.test(icon)) return icon;
    return 'person';
  }

  private startTypewriter(text: string) {
    this.displayedText.set('');
    this.isTypingComplete.set(false);
    let pos = 0;
    this.typewriterHandle = setInterval(() => {
      pos++;
      this.displayedText.set(text.slice(0, pos));
      if (pos >= text.length) {
        this.stopTypewriter();
        this.isTypingComplete.set(true);
      }
    }, TYPEWRITER_INTERVAL_MS);
  }

  private stopTypewriter() {
    if (this.typewriterHandle !== null) {
      clearInterval(this.typewriterHandle);
      this.typewriterHandle = null;
    }
  }
}
