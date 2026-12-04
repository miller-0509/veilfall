import { Scene } from 'phaser';
import { Synth } from '../audio/Synth';
import { EventBus } from '../EventBus';
import { Backdrop } from '../gfx/Backdrop';
import { emberMotes, gothicFrame, gothicPanel, ornamentalRule, runeSigil, veilBand } from '../gfx/ornament';
import { neonText } from '../gfx/text';
import { GAME_HEIGHT, GAME_WIDTH, UI, UI_HEX } from '../theme';

interface GameOverData {
    score: number;
    collected: number;
    total: number;
    elapsedMs: number;
    won: boolean;
    reason: string;
}

export class GameOver extends Scene {
    private backdrop!: Backdrop;
    private result: GameOverData = {
        score: 0,
        collected: 0,
        total: 0,
        elapsedMs: 0,
        won: false,
        reason: 'SIGNAL LOST'
    };
    private ready = false;
    private leaving = false;

    constructor() {
        super('GameOver');
    }

    init(data: Partial<GameOverData>): void {
        this.result = {
            score: data.score ?? 0,
            collected: data.collected ?? 0,
            total: data.total ?? 0,
            elapsedMs: data.elapsedMs ?? 0,
            won: data.won ?? false,
            reason: data.reason ?? 'SIGNAL LOST'
        };
    }

    create(): void {
        this.ready = false;
        this.leaving = false;

        const won = this.result.won;
        const accent = won ? UI.gold : UI.blood;
        const accentHex = won ? UI_HEX.gold : UI_HEX.bloodBright;
        const titleText = won ? 'VICTORY' : 'YOU HAVE FALLEN';

        this.backdrop = new Backdrop(this);
        this.backdrop.build();

        this.cameras.main.fadeIn(380, 6, 4, 9);

        // Two scrims: a coloured wash for mood and a deep shadow that keeps
        // the bone lettering readable over the neon sun.
        this.add
            .rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, won ? UI.gold : UI.blood, 0.08)
            .setDepth(5);
        this.add
            .rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, UI.void, 0.46)
            .setDepth(6);

        // Smoked-glass band behind the headline.
        veilBand(this, 0, 24, GAME_WIDTH, 220, UI.void, 0.7).setDepth(7);

        emberMotes(this, 18);
        gothicFrame(this, 14, accent).setDepth(30);

        // ------------------------------------------------------------------
        // Headline
        // ------------------------------------------------------------------
        const sigil = runeSigil(this, GAME_WIDTH / 2, 142, 148, accent)
            .setAlpha(0.13)
            .setDepth(17);

        this.tweens.add({
            targets: sigil,
            angle: 360,
            duration: 90000,
            repeat: -1,
            ease: 'Linear'
        });

        const title = neonText(this, GAME_WIDTH / 2, 118, titleText, {
            size: 54,
            color: UI_HEX.bone,
            glow: accentHex,
            letterSpacing: 8,
            stroke: UI_HEX.void,
            strokeThickness: 3
        })
            .setOrigin(0.5)
            .setDepth(20);

        neonText(this, GAME_WIDTH / 2, 172, this.result.reason, {
            size: 12,
            color: accentHex,
            glow: accentHex,
            mono: true,
            letterSpacing: 5
        })
            .setOrigin(0.5)
            .setDepth(20);

        ornamentalRule(this, GAME_WIDTH / 2, 198, 400, accent, 0.5)
            .setDepth(20);

        if (!won) {
            this.time.addEvent({
                delay: 2600,
                loop: true,
                callback: () => {
                    this.tweens.add({
                        targets: title,
                        alpha: 0.55,
                        x: GAME_WIDTH / 2 + 3,
                        duration: 36,
                        yoyo: true,
                        repeat: 2,
                        onComplete: () => title.setAlpha(1).setX(GAME_WIDTH / 2)
                    });
                }
            });
        }

        // ------------------------------------------------------------------
        // Stats panel
        // ------------------------------------------------------------------
        const px = 200;
        const py = 228;
        const pw = 560;
        const ph = 178;

        gothicPanel(this, px, py, pw, ph, {
            accent,
            fillAlpha: 0.92
        }).setDepth(19);

        this.statColumn(272, 'SCORE', this.result.score.toString().padStart(4, '0'), UI_HEX.bone, accent);
        this.statColumn(412, 'DATA SHARDS', `${this.result.collected}/${this.result.total}`, UI_HEX.bloodBright, UI.blood);
        this.statColumn(548, 'TIME', this.formatTime(this.result.elapsedMs), UI_HEX.gold, UI.gold);
        this.statColumn(688, 'RANK', this.calculateRank(), accentHex, accent);

        // Divider + status line inside the panel.
        const seal = this.add.graphics().setDepth(19);
        seal.lineStyle(1, accent, 0.22);
        seal.lineBetween(px + 30, 322, px + pw - 30, 322);

        neonText(this, GAME_WIDTH / 2, 344, won ? 'THE REALM REMEMBERS YOUR NAME' : 'THE DARKNESS KEEPS ITS PRIZE', {
            size: 9,
            color: UI_HEX.boneDim,
            glow: accentHex,
            mono: true,
            letterSpacing: 4
        })
            .setOrigin(0.5)
            .setAlpha(0.55)
            .setDepth(20);

        // Segmented shard progress bar.
        const total = Math.max(this.result.total, 1);
        const segments = Math.min(total, 14);
        const slot = 392 / segments;
        const barWidth = Math.max(slot - 6, 6);
        const barX = GAME_WIDTH / 2 - 196;

        for (let i = 0; i < segments; i++) {
            const filled = i < this.result.collected;
            this.add
                .rectangle(barX + i * slot + barWidth / 2, 370, barWidth, 3, filled ? accent : UI.bone, filled ? 0.9 : 0.1)
                .setDepth(19);
        }

        // ------------------------------------------------------------------
        // Prompts
        // ------------------------------------------------------------------
        const prompt = neonText(
            this,
            GAME_WIDTH / 2,
            448,
            won ? 'R / ENTER TO WALK AGAIN' : 'R / ENTER TO RISE AGAIN',
            {
                size: 16,
                color: UI_HEX.goldBright,
                glow: UI_HEX.gold,
                mono: true,
                letterSpacing: 4
            }
        )
            .setOrigin(0.5)
            .setDepth(20);

        this.tweens.add({
            targets: prompt,
            alpha: { from: 1, to: 0.4 },
            duration: 820,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });

        neonText(this, GAME_WIDTH / 2, 482, 'ESC TO RETURN TO THE GATE', {
            size: 11,
            color: UI_HEX.boneDim,
            glow: UI_HEX.gold,
            mono: true,
            letterSpacing: 3
        })
            .setOrigin(0.5)
            .setAlpha(0.5)
            .setDepth(20);

        // ------------------------------------------------------------------
        // Input
        // ------------------------------------------------------------------
        this.input.keyboard?.on('keydown-M', () => {
            EventBus.emit('audio-muted', Synth.toggleMute());
        });

        const retry = (): void => this.retry();
        const menu = (): void => this.toMenu();

        this.input.keyboard?.on('keydown-R', retry);
        this.input.keyboard?.on('keydown-ENTER', retry);
        this.input.keyboard?.on('keydown-SPACE', retry);
        this.input.keyboard?.on('keydown-ESC', menu);
        this.input.on('pointerdown', retry);

        this.time.delayedCall(420, () => {
            this.ready = true;
        });

        EventBus.emit('current-scene-ready', this);
    }

    private statColumn(x: number, label: string, value: string, color: string, glow: number): void {
        neonText(this, x, 258, label, {
            size: 9,
            color: UI_HEX.boneDim,
            glow: UI_HEX.gold,
            mono: true,
            letterSpacing: 3
        })
            .setOrigin(0.5)
            .setAlpha(0.7)
            .setDepth(20);

        neonText(this, x, 280, value, {
            size: 32,
            color,
            glow: `#${glow.toString(16).padStart(6, '0')}`,
            mono: true,
            letterSpacing: 2
        })
            .setOrigin(0.5)
            .setDepth(20);
    }

    private formatTime(ms: number): string {
        const seconds = Math.max(0, Math.floor(ms / 1000));
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }

    private calculateRank(): string {
        if (this.result.total <= 0) {
            return 'D';
        }

        const ratio = this.result.collected / this.result.total;

        if (this.result.won && ratio >= 1) {
            return 'S';
        }
        if (ratio >= 0.85) {
            return 'A';
        }
        if (ratio >= 0.6) {
            return 'B';
        }
        if (ratio >= 0.35) {
            return 'C';
        }
        return 'D';
    }

    private retry(): void {
        if (!this.ready || this.leaving) {
            return;
        }

        this.leaving = true;
        Synth.select();

        this.cameras.main.fadeOut(300, 6, 4, 9);
        this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('Game'));
    }

    private toMenu(): void {
        if (!this.ready || this.leaving) {
            return;
        }

        this.leaving = true;
        Synth.select();

        this.cameras.main.fadeOut(300, 6, 4, 9);
        this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('MainMenu'));
    }

    update(_time: number, delta: number): void {
        this.backdrop.update(delta);
    }
}
