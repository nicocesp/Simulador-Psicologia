import {
  AfterViewInit,
  Component,
  ElementRef,
  HostBinding,
  Input,
  NgZone,
  OnDestroy,
  ViewChild,
  inject
} from '@angular/core';

type ParticleDensity = 'low' | 'medium';
type ParticleMode = 'background' | 'card';

interface Particle {
  x: number;
  y: number;
  size: number;
  speed: number;
  alpha: number;
  drift: number;
}

@Component({
  selector: 'app-siep-particle-layer',
  standalone: true,
  template: `<canvas #canvas aria-hidden="true"></canvas>`,
  styles: [`
    :host {
      position: absolute;
      inset: 0;
      display: block;
      overflow: hidden;
      pointer-events: none;
      contain: strict;
    }

    canvas {
      width: 100%;
      height: 100%;
      display: block;
      pointer-events: none;
    }

    :host(.siep-particle-layer--card) {
      opacity: .72;
      mix-blend-mode: multiply;
    }

    @media (prefers-reduced-motion: reduce) {
      :host {
        opacity: .45;
      }
    }
  `]
})
export class SiepParticleLayerComponent implements AfterViewInit, OnDestroy {
  @ViewChild('canvas', { static: true }) private readonly canvasRef!: ElementRef<HTMLCanvasElement>;
  @HostBinding('class.siep-particle-layer') readonly particleLayerClass = true;
  @HostBinding('class.siep-particle-layer--card') get cardModeClass(): boolean { return this.mode === 'card'; }

  @Input() density: ParticleDensity = 'low';
  @Input() interactive = false;
  @Input() mode: ParticleMode = 'background';

  private readonly zone = inject(NgZone);
  private readonly particles: Particle[] = [];
  private resizeObserver?: ResizeObserver;
  private animationFrame = 0;
  private reducedMotion = false;
  private pointer = { x: -9999, y: -9999 };

  ngAfterViewInit(): void {
    if (typeof window === 'undefined') return;

    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const canvas = this.canvasRef.nativeElement;
    this.resizeObserver = new ResizeObserver(() => this.reset());
    this.resizeObserver.observe(canvas);

    if (this.interactive) {
      window.addEventListener('pointermove', this.handlePointerMove, { passive: true });
      window.addEventListener('pointerleave', this.handlePointerLeave, { passive: true });
    }

    this.zone.runOutsideAngular(() => {
      this.reset();
      if (!this.reducedMotion) this.tick();
    });
  }

  ngOnDestroy(): void {
    if (this.animationFrame) cancelAnimationFrame(this.animationFrame);
    this.resizeObserver?.disconnect();
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerleave', this.handlePointerLeave);
  }

  private readonly handlePointerMove = (event: PointerEvent): void => {
    const rect = this.canvasRef.nativeElement.getBoundingClientRect();
    this.pointer.x = event.clientX - rect.left;
    this.pointer.y = event.clientY - rect.top;
  };

  private readonly handlePointerLeave = (): void => {
    this.pointer.x = -9999;
    this.pointer.y = -9999;
  };

  private reset(): void {
    const canvas = this.canvasRef.nativeElement;
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(1, Math.floor(rect.width));
    const height = Math.max(1, Math.floor(rect.height));

    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const max = this.maxParticles();
    this.particles.length = 0;
    for (let i = 0; i < max; i += 1) {
      this.particles.push(this.createParticle(width, height));
    }

    this.draw(ctx, width, height);
  }

  private maxParticles(): number {
    if (this.mode === 'card') return this.density === 'medium' ? 40 : 24;
    return this.density === 'medium' ? 120 : 72;
  }

  private createParticle(width: number, height: number): Particle {
    return {
      x: Math.random() * width,
      y: Math.random() * height,
      size: this.mode === 'card' ? 2 + Math.random() * 2 : 2 + Math.random() * 3,
      speed: .12 + Math.random() * .26,
      alpha: .16 + Math.random() * .34,
      drift: -.16 + Math.random() * .32
    };
  }

  private tick(): void {
    const canvas = this.canvasRef.nativeElement;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const width = Math.max(1, rect.width);
    const height = Math.max(1, rect.height);

    for (const particle of this.particles) {
      particle.y -= particle.speed;
      particle.x += particle.drift;

      if (this.interactive) {
        const dx = particle.x - this.pointer.x;
        const dy = particle.y - this.pointer.y;
        const distance = Math.hypot(dx, dy);
        if (distance < 72) {
          particle.x += (dx / Math.max(distance, 1)) * .32;
          particle.y += (dy / Math.max(distance, 1)) * .32;
        }
      }

      if (particle.y < -8 || particle.x < -8 || particle.x > width + 8) {
        Object.assign(particle, this.createParticle(width, height), { y: height + 6 });
      }
    }

    this.draw(ctx, width, height);
    this.animationFrame = requestAnimationFrame(() => this.tick());
  }

  private draw(ctx: CanvasRenderingContext2D, width: number, height: number): void {
    ctx.clearRect(0, 0, width, height);
    const palette = this.mode === 'card'
      ? ['109, 40, 217', '196, 181, 253', '67, 56, 202']
      : ['196, 181, 253', '124, 58, 237', '67, 56, 202'];

    this.particles.forEach((particle, index) => {
      ctx.fillStyle = `rgba(${palette[index % palette.length]}, ${particle.alpha})`;
      ctx.fillRect(Math.round(particle.x), Math.round(particle.y), particle.size, particle.size);
    });
  }
}
