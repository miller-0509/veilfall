import { BlendModes, Scene } from 'phaser';
import { COLORS, GAME_HEIGHT, GAME_WIDTH } from '../theme';

interface Layer {
    sprite: Phaser.GameObjects.TileSprite;
    factor: number;
}

/**
 * Shared parallax neon backdrop used by every scene.
 * Built from the generated textures in `textures.ts`.
 */
export class Backdrop {
    private readonly scene: Scene;
    private readonly layers: Layer[] = [];
    private stars!: Phaser.GameObjects.TileSprite;
    private grid!: Phaser.GameObjects.TileSprite;
    private sun!: Phaser.GameObjects.Image;
    private sunGlow!: Phaser.GameObjects.Image;
    private scanlines!: Phaser.GameObjects.TileSprite;
    private sunBaseY = 0;
    private elapsed = 0;

    constructor(scene: Scene) {
        this.scene = scene;
    }

    build(): void {
        const scene = this.scene;

        scene.cameras.main.setBackgroundColor(COLORS.void);

        this.stars = scene.add
            .tileSprite(0, 0, GAME_WIDTH, GAME_HEIGHT, 'stars')
            .setOrigin(0)
            .setScrollFactor(0)
            .setDepth(-120)
            .setAlpha(0.85);

        this.sunGlow = scene.add
            .image(GAME_WIDTH * 0.76, GAME_HEIGHT * 0.26, 'glow')
            .setScrollFactor(0)
            .setDepth(-112)
            .setScale(3.6)
            .setTint(COLORS.magenta)
            .setAlpha(0.16)
            .setBlendMode(BlendModes.ADD);

        this.sun = scene.add
            .image(GAME_WIDTH * 0.76, GAME_HEIGHT * 0.26, 'sun')
            .setScrollFactor(0)
            .setDepth(-110)
            .setScale(0.68)
            .setAlpha(0.85);

        this.sunBaseY = this.sun.y;

        const far = scene.add
            .tileSprite(0, 0, GAME_WIDTH, GAME_HEIGHT, 'sky-far')
            .setOrigin(0)
            .setScrollFactor(0)
            .setDepth(-100)
            .setAlpha(0.9);
        this.layers.push({ sprite: far, factor: 0.08 });

        const mid = scene.add
            .tileSprite(0, 0, GAME_WIDTH, GAME_HEIGHT, 'sky-mid')
            .setOrigin(0)
            .setScrollFactor(0)
            .setDepth(-90)
            .setAlpha(0.96);
        this.layers.push({ sprite: mid, factor: 0.18 });

        this.grid = scene.add
            .tileSprite(0, 0, GAME_WIDTH, GAME_HEIGHT, 'grid')
            .setOrigin(0)
            .setScrollFactor(0)
            .setDepth(-80)
            .setAlpha(0.9);
        this.layers.push({ sprite: this.grid, factor: 0.42 });

        const near = scene.add
            .tileSprite(0, 0, GAME_WIDTH, GAME_HEIGHT, 'sky-near')
            .setOrigin(0)
            .setScrollFactor(0)
            .setDepth(-70)
            .setAlpha(0.98);
        this.layers.push({ sprite: near, factor: 0.55 });

        // Subtle drifting dust motes.
        scene.add
            .particles(0, 0, 'spark', {
                x: { min: 0, max: GAME_WIDTH },
                y: { min: 0, max: GAME_HEIGHT },
                lifespan: { min: 2600, max: 5200 },
                speedX: { min: -8, max: 8 },
                speedY: { min: -14, max: -3 },
                scale: { start: 0.28, end: 0 },
                alpha: { start: 0.35, end: 0 },
                tint: [COLORS.cyan, COLORS.magenta, COLORS.purple],
                frequency: 220,
                blendMode: BlendModes.ADD
            })
            .setScrollFactor(0)
            .setDepth(-60);

        // Screen-space post layers.
        scene.add
            .image(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'vignette')
            .setScrollFactor(0)
            .setDepth(900);

        this.scanlines = scene.add
            .tileSprite(0, 0, GAME_WIDTH, GAME_HEIGHT, 'scanlines')
            .setOrigin(0)
            .setScrollFactor(0)
            .setDepth(901)
            .setAlpha(0.055);
    }

    update(delta: number): void {
        this.elapsed += delta;

        const camera = this.scene.cameras.main;

        this.stars.tilePositionX = camera.scrollX * 0.015 + this.elapsed * 0.0015;
        this.scanlines.tilePositionY = (this.elapsed * 0.006) % 4;

        for (const layer of this.layers) {
            layer.sprite.tilePositionX = camera.scrollX * layer.factor;
        }

        const bob = Math.sin(this.elapsed * 0.0006) * 5;
        this.sun.y = this.sunBaseY + bob;
        this.sunGlow.y = this.sun.y;
    }
}
