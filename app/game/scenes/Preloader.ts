import { Scene } from 'phaser';
import { Backdrop } from '../gfx/Backdrop';
import { emberMotes, gothicFrame, ornamentalRule, runeSigil } from '../gfx/ornament';
import { neonText } from '../gfx/text';
import { GAME_HEIGHT, GAME_WIDTH, UI, UI_HEX } from '../theme';

/**
 * Cinematic boot screen. There are no external assets to load, so the bar is
 * a short ritual that covers the font being applied.
 */
export class Preloader extends Scene {
    private backdrop!: Backdrop;

    constructor() {
        super('Preloader');
    }

    create(): void {
        this.backdrop = new Backdrop(this);
        this.backdrop.build();

        this.cameras.main.fadeIn(320, 6, 4, 9);

        this.add
            .rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, UI.void, 0.58)
            .setDepth(5);

        emberMotes(this, 6);
        gothicFrame(this, 14, UI.gold).setDepth(20);

        const sigil = runeSigil(this, GAME_WIDTH / 2, 246, 116, UI.gold)
            .setAlpha(0.2)
            .setDepth(9);

        this.tweens.add({
            targets: sigil,
            angle: -360,
            duration: 42000,
            repeat: -1,
            ease: 'Linear'
        });

        neonText(this, GAME_WIDTH / 2, 196, 'VEILFALL', {
            size: 50,
            color: UI_HEX.bone,
            glow: UI_HEX.gold,
            letterSpacing: 6,
            stroke: UI_HEX.void,
            strokeThickness: 3
        })
            .setOrigin(0.5)
            .setDepth(12);

        neonText(this, GAME_WIDTH / 2, 252, 'THE VEIL IS THINNING', {
            size: 11,
            color: UI_HEX.bloodBright,
            glow: UI_HEX.blood,
            mono: true,
            letterSpacing: 5
        })
            .setOrigin(0.5)
            .setDepth(12);

        ornamentalRule(this, GAME_WIDTH / 2, 282, 340, UI.gold, 0.5)
            .setDepth(12);

        // Ritual track.
        const track = this.add.graphics().setDepth(12);
        track.fillStyle(UI.shadow, 0.85);
        track.fillRect(GAME_WIDTH / 2 - 226, 350, 452, 18);
        track.lineStyle(1.5, UI.gold, 0.6);
        track.strokeRect(GAME_WIDTH / 2 - 226, 350, 452, 18);
        track.lineStyle(1, UI.gold, 0.18);
        track.strokeRect(GAME_WIDTH / 2 - 219, 357, 438, 4);

        this.add
            .rectangle(GAME_WIDTH / 2 - 216, 359, 432, 8, UI.blood, 0.18)
            .setOrigin(0, 0.5)
            .setDepth(13);

        const fill = this.add
            .image(GAME_WIDTH / 2 - 216, 359, 'px')
            .setOrigin(0, 0.5)
            .setDisplaySize(1, 8)
            .setTint(UI.gold)
            .setDepth(14);

        const percent = neonText(this, GAME_WIDTH / 2 + 246, 359, '000%', {
            size: 14,
            color: UI_HEX.gold,
            glow: UI_HEX.gold,
            mono: true
        })
            .setOrigin(0, 0.5)
            .setDepth(14);

        const status = neonText(this, GAME_WIDTH / 2, 404, 'BINDING THE REALM...', {
            size: 11,
            color: UI_HEX.boneDim,
            glow: UI_HEX.blood,
            mono: true,
            letterSpacing: 3
        })
            .setOrigin(0.5)
            .setDepth(14);

        const stages = [
            'BINDING THE REALM...',
            'KINDLING THE EMBERS...',
            'CALLING THE WRAITHS...',
            'THE GATE IS OPEN'
        ];

        this.tweens.addCounter({
            from: 0,
            to: 1,
            duration: 1150,
            ease: 'Sine.easeInOut',
            onUpdate: (tween) => {
                const value = tween.getValue() ?? 0;
                const width = Math.max(1, 432 * value);

                fill.setDisplaySize(width, 8);
                percent.setText(`${Math.round(value * 100).toString().padStart(3, '0')}%`);
                status.setText(stages[Math.min(stages.length - 1, Math.floor(value * stages.length))]);
            },
            onComplete: () => {
                status.setText(stages[stages.length - 1]);
                this.time.delayedCall(240, () => this.scene.start('MainMenu'));
            }
        });
    }

    update(_time: number, delta: number): void {
        this.backdrop.update(delta);
    }
}
