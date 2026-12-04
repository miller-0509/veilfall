import { BlendModes, Scene } from 'phaser';
import { Synth } from '../audio/Synth';
import { EventBus } from '../EventBus';
import { Backdrop } from '../gfx/Backdrop';
import { emberMotes, gothicFrame, gothicPanel, ornamentalRule, runeSigil, veilBand } from '../gfx/ornament';
import { neonText } from '../gfx/text';
import { GAME_HEIGHT, GAME_WIDTH, UI, UI_HEX } from '../theme';

const CX = GAME_WIDTH / 2;

export class MainMenu extends Scene {
    private backdrop!: Backdrop;
    private starting = false;

    constructor() {
        super('MainMenu');
    }

    create(): void {
        this.starting = false;

        this.backdrop = new Backdrop(this);
        this.backdrop.build();

        this.cameras.main.fadeIn(360, 6, 4, 9);

        // Let the city fall away into shadow so the gothic chrome reads.
        this.add
            .rectangle(CX, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, UI.void, 0.52)
            .setDepth(5);

        emberMotes(this, 15);
        gothicFrame(this, 14, UI.gold).setDepth(28);

        // ------------------------------------------------------------------
        // Title
        // ------------------------------------------------------------------
        const sigil = runeSigil(this, CX, 126, 168, UI.gold)
            .setAlpha(0.16)
            .setDepth(16);

        // Soft veil so the subtitle stays legible against the sun.
        veilBand(this, 0, 150, GAME_WIDTH, 112, UI.void, 0.5).setDepth(17);

        this.tweens.add({
            targets: sigil,
            angle: 360,
            duration: 120000,
            repeat: -1,
            ease: 'Linear'
        });

        neonText(this, CX, 68, 'THE VEIL IS THIN', {
            size: 10,
            color: UI_HEX.gold,
            glow: UI_HEX.gold,
            mono: true,
            letterSpacing: 7
        })
            .setOrigin(0.5)
            .setAlpha(0.6)
            .setDepth(20);

        const titleEcho = neonText(this, CX, 126, 'VEILFALL', {
            size: 74,
            color: UI_HEX.blood,
            glow: UI_HEX.blood,
            letterSpacing: 8
        })
            .setOrigin(0.5)
            .setAlpha(0.3)
            .setDepth(19);

        const title = neonText(this, CX, 122, 'VEILFALL', {
            size: 66,
            color: UI_HEX.bone,
            glow: UI_HEX.goldBright,
            letterSpacing: 8,
            stroke: UI_HEX.void,
            strokeThickness: 3
        })
            .setOrigin(0.5)
            .setDepth(21);

        neonText(this, CX, 196, 'A DARK FANTASY PLATFORMER', {
            size: 12,
            color: UI_HEX.bloodBright,
            glow: UI_HEX.blood,
            mono: true,
            letterSpacing: 7
        })
            .setOrigin(0.5)
            .setDepth(21);

        ornamentalRule(this, CX, 224, 440, UI.gold, 0.62)
            .setDepth(21);

        // Candle-like shimmer on the title.
        this.tweens.add({
            targets: title,
            alpha: { from: 1, to: 0.86 },
            duration: 2100,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });

        this.tweens.add({
            targets: titleEcho,
            alpha: { from: 0.3, to: 0.18 },
            duration: 2600,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });

        // ------------------------------------------------------------------
        // Altar, arch and hero
        // ------------------------------------------------------------------
        const platformY = 474;
        const arch = this.add.graphics().setDepth(21);

        const archPoint = (t: number, inset: number): { x: number; y: number } => {
            const left = CX - 136 + inset;
            const right = CX + 136 - inset;
            const peak = 248 + inset * 0.35;
            const baseY = 372;

            const x = (1 - t) * (1 - t) * left + 2 * (1 - t) * t * CX + t * t * right;
            const y = (1 - t) * (1 - t) * baseY + 2 * (1 - t) * t * peak + t * t * baseY;

            return { x, y };
        };

        const drawArch = (inset: number, lineWidth: number, alpha: number): void => {
            arch.lineStyle(lineWidth, UI.gold, alpha);

            let previous = archPoint(0, inset);

            for (let i = 1; i <= 24; i++) {
                const next = archPoint(i / 24, inset);
                arch.lineBetween(previous.x, previous.y, next.x, next.y);
                previous = next;
            }

            arch.lineBetween(CX - 136 + inset, 372, CX - 136 + inset, platformY);
            arch.lineBetween(CX + 136 - inset, 372, CX + 136 - inset, platformY);
        };

        drawArch(0, 14, 0.035);
        drawArch(0, 1.6, 0.42);
        drawArch(16, 1, 0.16);

        // Mullions inside the arch.
        arch.lineStyle(1, UI.gold, 0.12);
        arch.lineBetween(CX - 72, 360, CX - 72, platformY);
        arch.lineBetween(CX + 72, 360, CX + 72, platformY);
        arch.lineBetween(CX, 272, CX, platformY);

        // Stone altar.
        arch.fillStyle(UI.ink, 0.96);
        arch.fillRect(CX - 172, platformY, 344, 12);
        arch.fillStyle(UI.shadow, 0.9);
        arch.fillRect(CX - 154, platformY + 12, 308, 7);
        arch.lineStyle(2, UI.gold, 0.72);
        arch.strokeRect(CX - 172, platformY, 344, 12);
        arch.lineStyle(1, UI.gold, 0.2);
        arch.strokeRect(CX - 160, platformY + 4, 320, 4);

        // Braziers.
        for (const side of [-1, 1]) {
            const bx = CX + side * 150;

            arch.lineStyle(2, UI.gold, 0.55);
            arch.lineBetween(bx, platformY, bx, platformY - 34);
            arch.fillStyle(UI.ink, 1);
            arch.fillTriangle(bx - 14, platformY - 34, bx + 14, platformY - 34, bx, platformY - 22);
            arch.lineStyle(1.4, UI.gold, 0.7);
            arch.strokeTriangle(bx - 14, platformY - 34, bx + 14, platformY - 34, bx, platformY - 22);

            const flame = this.add
                .image(bx, platformY - 42, 'glow')
                .setTint(UI.ember)
                .setScale(0.5)
                .setAlpha(0.55)
                .setBlendMode(BlendModes.ADD)
                .setDepth(22);

            this.tweens.add({
                targets: flame,
                scale: { from: 0.44, to: 0.62 },
                alpha: { from: 0.4, to: 0.7 },
                duration: 520 + Math.random() * 280,
                yoyo: true,
                repeat: -1,
                ease: 'Sine.easeInOut'
            });
        }

        const hero = this.add.image(CX, platformY - 44, 'player').setScale(1.45).setDepth(23);

        this.tweens.add({
            targets: hero,
            y: platformY - 50,
            duration: 1200,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });

        // ------------------------------------------------------------------
        // Prompt + controls
        // ------------------------------------------------------------------
        gothicPanel(this, CX - 255, 290, 510, 76, {
            accent: UI.gold,
            fillAlpha: 0.74
        }).setDepth(22);

        const prompt = neonText(this, CX, 309, 'PRESS ENTER TO DESCEND', {
            size: 17,
            color: UI_HEX.goldBright,
            glow: UI_HEX.gold,
            mono: true,
            letterSpacing: 4
        })
            .setOrigin(0.5)
            .setDepth(23);

        this.tweens.add({
            targets: prompt,
            alpha: { from: 1, to: 0.45 },
            duration: 850,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });

        neonText(this, CX, 339, 'CLICK / TAP WORKS TOO', {
            size: 10,
            color: UI_HEX.boneDim,
            glow: UI_HEX.gold,
            mono: true,
            letterSpacing: 3
        })
            .setOrigin(0.5)
            .setAlpha(0.6)
            .setDepth(23);

        neonText(
            this,
            CX,
            512,
            '← → / A D  MOVE      SPACE  JUMP / DOUBLE JUMP      SHIFT  DASH      ESC  PAUSE',
            {
                size: 11,
                color: UI_HEX.boneDim,
                glow: UI_HEX.gold,
                mono: true,
                letterSpacing: 1
            }
        )
            .setOrigin(0.5)
            .setAlpha(0.52)
            .setDepth(23);

        neonText(this, GAME_WIDTH - 34, 28, 'SECTOR I', {
            size: 10,
            color: UI_HEX.gold,
            glow: UI_HEX.gold,
            mono: true,
            letterSpacing: 3
        })
            .setOrigin(1, 0)
            .setAlpha(0.42)
            .setDepth(24);

        // ------------------------------------------------------------------
        // Input
        // ------------------------------------------------------------------
        const start = (): void => this.startRun();

        this.input.keyboard?.on('keydown-ENTER', start);
        this.input.keyboard?.on('keydown-SPACE', start);

        // Only the prompt plate starts a run: a stray click that focuses the
        // desktop window should never skip the menu.
        const plate = this.add
            .zone(CX, 328, 520, 108)
            .setOrigin(0.5)
            .setInteractive({ useHandCursor: true })
            .setDepth(24);

        plate.on('pointerover', () => prompt.setColor(UI_HEX.bone));
        plate.on('pointerout', () => prompt.setColor(UI_HEX.goldBright));
        plate.on('pointerdown', start);

        this.input.keyboard?.on('keydown-M', () => {
            EventBus.emit('audio-muted', Synth.toggleMute());
        });

        EventBus.emit('current-scene-ready', this);
    }

    private startRun(): void {
        if (this.starting) {
            return;
        }

        this.starting = true;

        void Synth.unlock().then(() => {
            Synth.select();
            Synth.startMusic();
        });

        this.cameras.main.fadeOut(340, 6, 4, 9);
        this.cameras.main.once('camerafadeoutcomplete', () => {
            this.scene.start('Game');
        });
    }

    update(_time: number, delta: number): void {
        this.backdrop.update(delta);
    }
}
