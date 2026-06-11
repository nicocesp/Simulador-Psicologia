import type Phaser from 'phaser';
import {
  SIMULATOR_ASSETS,
  SIMULATOR_CHARACTER_LAYOUT,
  SIMULATOR_CHARACTER_SPRITE_TRIM,
  resolveSimulatorCharacterProfile,
} from './simulator-assets.config';
import type { SimulatorCharacterAdvanceDirection } from './simulator-character-effects.util';

export const SIMULATOR_CHARACTER_SCENE_KEY = 'SiepSimulatorCharacter';

const IDLE_KEYS = ['simulator-idle-1', 'simulator-idle-2', 'simulator-idle-3'] as const;
const BLINK_KEY = 'simulator-blink';
const IDLE_ANIM_KEY = 'siep-simulator-idle';
const TRIM = SIMULATOR_CHARACTER_SPRITE_TRIM;

export interface SimulatorCharacterSceneApi {
  fitCharacter: () => void;
  setAlignmentCorrection: (scaleCorrection: number) => void;
  playNodeAdvance: (direction: SimulatorCharacterAdvanceDirection) => void;
  playGreeting: () => void;
  playNodeEnter: (direction: SimulatorCharacterAdvanceDirection) => void;
  playInteractGlow: () => void;
}

export function createSimulatorCharacterScene(PhaserNS: typeof Phaser): typeof Phaser.Scene {
  const assets = SIMULATOR_ASSETS.character;
  const {
    idleFrameRate,
    blinkDelayMinMs,
    blinkDelayMaxMs,
    blinkFrameMs,
    effects,
  } = SIMULATOR_CHARACTER_LAYOUT;

  return class SiepSimulatorCharacterScene extends PhaserNS.Scene implements SimulatorCharacterSceneApi {
    private character?: Phaser.GameObjects.Sprite;
    private glowAura?: Phaser.GameObjects.Ellipse;
    private blinkTimer?: Phaser.Time.TimerEvent;
    private scaleCorrection = 0;
    private motionOffsetX = 0;
    private poseOffsetY = 0;
    private scalePulse = 1;
    private motionBusy = false;
    private greetingBusy = false;

    constructor() {
      super(SIMULATOR_CHARACTER_SCENE_KEY);
    }

    preload() {
      this.load.image(IDLE_KEYS[0], assets.idle[0]);
      this.load.image(IDLE_KEYS[1], assets.idle[1]);
      this.load.image(IDLE_KEYS[2], assets.idle[2]);
      this.load.image(BLINK_KEY, assets.blink);
    }

    create() {
      this.clearCharacterInstances();

      this.glowAura = this.add
        .ellipse(0, 0, 72, 22, 0x5ce4ff, 0.32)
        .setOrigin(0.5, 0.5)
        .setName('siep-simulator-glow');

      this.character = this.add
        .sprite(0, 0, IDLE_KEYS[0])
        .setOrigin(0.5, 1)
        .setName('siep-simulator-character')
        .setDepth(1);

      this.glowAura.setDepth(0);
      this.applyTrim(this.character);
      this.fitCharacter();

      if (!this.anims.exists(IDLE_ANIM_KEY)) {
        this.anims.create({
          key: IDLE_ANIM_KEY,
          frames: IDLE_KEYS.map(key => ({ key })),
          frameRate: idleFrameRate,
          repeat: -1,
        });
      }

      this.character.play(IDLE_ANIM_KEY);
      this.scheduleBlink();
      this.scale.on(PhaserNS.Scale.Events.RESIZE, this.fitCharacter, this);
    }

    shutdown() {
      this.stopMotionTweens();
      this.blinkTimer?.remove(false);
      this.blinkTimer = undefined;
      this.scale.off(PhaserNS.Scale.Events.RESIZE, this.fitCharacter, this);
      this.glowAura?.destroy();
      this.glowAura = undefined;
      this.character?.destroy();
      this.character = undefined;
    }

    setAlignmentCorrection(scaleCorrection: number): void {
      this.scaleCorrection = scaleCorrection;
      this.fitCharacter();
    }

    playNodeAdvance(direction: SimulatorCharacterAdvanceDirection): void {
      if (!this.character || this.motionBusy) return;
      this.motionBusy = true;
      this.stopMotionTweens(false);

      const sign = direction === 'right' ? 1 : -1;
      const delta = sign * this.scale.width * effects.advanceLateralRatio;

      this.motionOffsetX = 0;
      this.tweens.add({
        targets: this,
        motionOffsetX: delta,
        duration: effects.advanceOutMs,
        ease: 'Sine.easeOut',
        onUpdate: () => this.fitCharacter(),
        onComplete: () => {
          this.tweens.add({
            targets: this,
            motionOffsetX: 0,
            duration: effects.advanceReturnMs,
            ease: 'Sine.easeInOut',
            onUpdate: () => this.fitCharacter(),
            onComplete: () => {
              this.motionBusy = false;
            },
          });
        },
      });
    }

    playGreeting(): void {
      if (!this.character || this.greetingBusy) return;
      this.greetingBusy = true;
      this.pauseBlink();

      this.poseOffsetY = 0;
      this.scalePulse = 1;
      this.tweens.add({
        targets: this,
        poseOffsetY: -effects.greetingPoseOffsetPx,
        scalePulse: effects.greetingScalePulse,
        duration: effects.greetingDurationMs,
        yoyo: true,
        hold: effects.greetingHoldMs,
        ease: 'Back.easeOut',
        onUpdate: () => this.fitCharacter(),
        onComplete: () => {
          this.poseOffsetY = 0;
          this.scalePulse = 1;
          this.greetingBusy = false;
          this.fitCharacter();
          this.scheduleBlink();
        },
      });
    }

    playNodeEnter(direction: SimulatorCharacterAdvanceDirection): void {
      if (!this.character) return;
      this.playNodeAdvance(direction);
      this.time.delayedCall(effects.advanceOutMs + 80, () => this.playGreeting());
    }

    playInteractGlow(): void {
      if (!this.glowAura || !this.character) return;

      this.tweens.killTweensOf(this.glowAura);
      this.tweens.add({
        targets: this.glowAura,
        alpha: { from: 0.32, to: 0.88 },
        scaleX: { from: 1, to: 1.38 },
        scaleY: { from: 1, to: 1.55 },
        duration: effects.interactGlowDurationMs,
        yoyo: true,
        repeat: effects.interactGlowRepeat,
        ease: 'Sine.easeInOut',
      });

      this.character.setTint(effects.interactTint);
      this.time.delayedCall(effects.interactTintClearMs, () => {
        this.character?.clearTint();
        this.fitCharacter();
      });
    }

    private clearCharacterInstances() {
      this.stopMotionTweens();
      this.blinkTimer?.remove(false);
      this.blinkTimer = undefined;

      for (const child of [...this.children.list]) {
        if (
          child instanceof PhaserNS.GameObjects.Sprite ||
          child instanceof PhaserNS.GameObjects.Ellipse
        ) {
          child.destroy();
        }
      }
      this.character = undefined;
      this.glowAura = undefined;
    }

    private getProfile() {
      const width = typeof window !== 'undefined' ? window.innerWidth : 1366;
      return resolveSimulatorCharacterProfile(width);
    }

    private applyTrim(sprite: Phaser.GameObjects.Sprite) {
      sprite.setCrop(TRIM.leftPx, TRIM.topPx, TRIM.widthPx, TRIM.heightPx);
    }

    private targetScale(profile: ReturnType<typeof resolveSimulatorCharacterProfile>) {
      const heightFactor = profile.scaleHeightFactor + this.scaleCorrection;
      const hScale = (this.scale.height * heightFactor) / TRIM.heightPx;
      const wScale = (this.scale.width * profile.scaleWidthFactor) / TRIM.widthPx;
      return Math.min(hScale, wScale) * this.scalePulse;
    }

    fitCharacter() {
      if (!this.character) return;

      const profile = this.getProfile();
      const scale = this.targetScale(profile);
      const x = this.scale.width * profile.anchorX + this.motionOffsetX;
      const y = this.scale.height * profile.anchorY + this.poseOffsetY;

      this.character.setPosition(x, y).setScale(scale);
      this.applyTrim(this.character);

      this.glowAura
        ?.setPosition(x, y - 10 * scale)
        .setScale(scale * 1.15, scale * 0.42);
    }

    private stopMotionTweens(resetOffsets = true) {
      this.tweens.killTweensOf(this);
      if (resetOffsets) {
        this.motionOffsetX = 0;
        this.poseOffsetY = 0;
        this.scalePulse = 1;
        this.motionBusy = false;
        this.greetingBusy = false;
      }
    }

    private pauseBlink() {
      this.blinkTimer?.remove(false);
      this.blinkTimer = undefined;
    }

    private scheduleBlink() {
      if (this.greetingBusy || this.blinkTimer) return;
      this.blinkTimer = this.time.delayedCall(
        PhaserNS.Math.Between(blinkDelayMinMs, blinkDelayMaxMs),
        () => {
          this.blinkTimer = undefined;
          if (!this.character || this.greetingBusy) return;
          this.character.stop();
          this.character.setTexture(BLINK_KEY);
          this.applyTrim(this.character);
          this.fitCharacter();

          this.time.delayedCall(blinkFrameMs, () => {
            if (!this.character) return;
            this.character.play(IDLE_ANIM_KEY);
            this.applyTrim(this.character);
            this.fitCharacter();
            this.scheduleBlink();
          });
        }
      );
    }
  };
}
