import { BlendModes, Geom, Input, Math as PhaserMath, Scene } from 'phaser';
import { Synth } from '../audio/Synth';
import { EventBus } from '../EventBus';
import { Backdrop } from '../gfx/Backdrop';
import { gothicPanel, ornamentalRule } from '../gfx/ornament';
import { neonText } from '../gfx/text';
import { LEVEL_ONE } from '../level/levelOne';
import type { Accent, EnemySpec, LevelSpec, MoverSpec, PlatformSpec, SpikeSpec } from '../level/levelOne';
import { COLORS, GAME_HEIGHT, GAME_WIDTH, UI, UI_HEX } from '../theme';

const MOVE_SPEED = 315;
const JUMP_VELOCITY = -730;
const AIR_JUMP_VELOCITY = -665;
const DASH_SPEED = 650;
const DASH_DURATION = 145;
const DASH_COOLDOWN = 780;
const COYOTE_TIME = 110;
const JUMP_BUFFER = 130;

const ACCENTS: Record<Accent, number> = {
    cyan: COLORS.cyan,
    magenta: COLORS.magenta,
    purple: COLORS.purple
};

interface OrbSprite {
    x: number;
    y: number;
    image: Phaser.GameObjects.Image;
    glow: Phaser.GameObjects.Image;
    taken: boolean;
}

interface Mover {
    spec: MoverSpec;
    bar: Phaser.Physics.Arcade.Image;
    glow: Phaser.GameObjects.Image;
}

interface Wraith {
    spec: EnemySpec;
    sprite: Phaser.Physics.Arcade.Image;
    glow: Phaser.GameObjects.Image;
    dir: number;
    baseY: number;
    phase: number;
}

interface GameOverData {
    score: number;
    collected: number;
    total: number;
    elapsedMs: number;
    won: boolean;
    reason: string;
}

export class Game extends Scene {
    private readonly level: LevelSpec = LEVEL_ONE;

    private backdrop!: Backdrop;
    private player!: Phaser.Physics.Arcade.Sprite;
    private body!: Phaser.Physics.Arcade.Body;
    private platforms!: Phaser.Physics.Arcade.StaticGroup;
    private movers: Mover[] = [];
    private orbs: OrbSprite[] = [];
    private hazards: Geom.Rectangle[] = [];
    private wraiths: Wraith[] = [];
    private enemyGroup!: Phaser.Physics.Arcade.Group;

    private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
    private keys!: Record<string, Phaser.Input.Keyboard.Key>;

    private onGround = false;
    private previousVy = 0;
    private coyote = 0;
    private jumpBuffer = 0;
    private jumpsLeft = 1;
    private cuttingJump = false;
    private facing = 1;

    private isDashing = false;
    private dashRemaining = 0;
    private dashCooldown = 0;
    private lastGhost = 0;

    private score = 0;
    private collected = 0;
    private totalOrbs = 0;
    private elapsedMs = 0;
    private dead = false;
    private won = false;
    private paused = false;

    private scoreText!: Phaser.GameObjects.Text;
    private shardText!: Phaser.GameObjects.Text;
    private timeText!: Phaser.GameObjects.Text;
    private dashFill!: Phaser.GameObjects.Image;
    private pauseLayer!: Phaser.GameObjects.Container;

    private sparkBurst!: Phaser.GameObjects.Particles.ParticleEmitter;
    private dust!: Phaser.GameObjects.Particles.ParticleEmitter;

    constructor() {
        super('Game');
    }

    create(): void {
        // Reset transient state (scenes are pooled by Phaser).
        this.movers = [];
        this.orbs = [];
        this.hazards = [];
        this.wraiths = [];
        this.onGround = false;
        this.previousVy = 0;
        this.coyote = 0;
        this.jumpBuffer = 0;
        this.jumpsLeft = 1;
        this.cuttingJump = false;
        this.facing = 1;
        this.isDashing = false;
        this.dashRemaining = 0;
        this.dashCooldown = 0;
        this.lastGhost = 0;
        this.score = 0;
        this.collected = 0;
        this.elapsedMs = 0;
        this.dead = false;
        this.won = false;
        this.paused = false;

        this.physics.world.setBounds(0, -200, this.level.width, this.level.height + 400);

        this.cameras.main.setBounds(0, 0, this.level.width, this.level.height);

        this.backdrop = new Backdrop(this);
        this.backdrop.build();

        this.createWeather();
        this.createEmitters();
        this.buildPlatforms();
        this.buildSpikes();
        this.buildOrbs();
        this.buildPortal();
        this.buildEnemies();
        this.createPlayer();
        this.createHud();
        this.createPauseLayer();
        this.bindInput();
        this.showIntro();

        this.cameras.main.startFollow(this.player, true, 0.12, 0.12, -140, 0);
        this.cameras.main.setDeadzone(180, 120);
        this.cameras.main.fadeIn(420, 5, 1, 13);

        EventBus.emit('current-scene-ready', this);
    }

    // ---------------------------------------------------------------------
    // World construction
    // ---------------------------------------------------------------------

    private createWeather(): void {
        this.add
            .particles(0, 0, 'rain', {
                x: { min: 0, max: GAME_WIDTH + 240 },
                y: -30,
                lifespan: 950,
                speedY: { min: 720, max: 1040 },
                speedX: { min: -90, max: -30 },
                scaleX: { start: 1, end: 0.5 },
                scaleY: { start: 1, end: 0.5 },
                alpha: { start: 0.2, end: 0 },
                quantity: 2,
                frequency: 55,
                blendMode: BlendModes.ADD,
                tint: COLORS.cyan
            })
            .setScrollFactor(0)
            .setDepth(850);
    }

    private createEmitters(): void {
        this.sparkBurst = this.add.particles(0, 0, 'spark', {
            speed: { min: 60, max: 300 },
            lifespan: { min: 220, max: 650 },
            scale: { start: 1, end: 0 },
            alpha: { start: 1, end: 0 },
            blendMode: BlendModes.ADD,
            tint: [COLORS.cyan, COLORS.magenta, COLORS.white],
            emitting: false
        });
        this.sparkBurst.setDepth(30);

        this.dust = this.add.particles(0, 0, 'spark', {
            speedX: { min: -80, max: 80 },
            speedY: { min: -80, max: -10 },
            lifespan: { min: 200, max: 420 },
            scale: { start: 0.6, end: 0 },
            alpha: { start: 0.5, end: 0 },
            blendMode: BlendModes.ADD,
            tint: COLORS.cyan,
            emitting: false
        });
        this.dust.setDepth(18);
    }

    private buildPlatforms(): void {
        this.platforms = this.physics.add.staticGroup();
        const art = this.add.graphics().setDepth(10);

        for (const spec of this.level.platforms) {
            this.paintPlatform(art, spec, ACCENTS[spec.accent ?? 'cyan']);
            this.addStaticBody(spec);
        }

        for (const spec of this.level.movers) {
            this.createMover(spec);
        }
    }

    private paintPlatform(g: Phaser.GameObjects.Graphics, spec: PlatformSpec, color: number): void {
        const left = spec.x - spec.w / 2;
        const top = spec.y - spec.h / 2;

        g.fillStyle(0x110829, 0.94);
        g.fillRoundedRect(left, top, spec.w, spec.h, 5);

        g.fillStyle(color, 0.07);
        g.fillRoundedRect(left, top, spec.w, spec.h, 5);

        // Layered strokes fake a soft bloom around the deck.
        g.lineStyle(12, color, 0.045);
        g.strokeRoundedRect(left - 3, top - 3, spec.w + 6, spec.h + 6, 8);
        g.lineStyle(6, color, 0.1);
        g.strokeRoundedRect(left - 1, top - 1, spec.w + 2, spec.h + 2, 6);
        g.lineStyle(1.7, color, 0.95);
        g.strokeRoundedRect(left, top, spec.w, spec.h, 5);

        // Bright top edge + circuit ticks.
        g.fillStyle(0xffffff, 0.55);
        g.fillRect(left + 10, top + 2, Math.max(8, spec.w - 20), 1);
        g.fillStyle(color, 0.8);
        g.fillRect(left + 8, top + spec.h - 4, Math.min(18, spec.w * 0.3), 1.5);
        g.fillRect(left + spec.w - 26, top + spec.h - 4, Math.min(18, spec.w * 0.3), 1.5);
    }

    private addStaticBody(spec: PlatformSpec): void {
        const body = this.platforms.create(spec.x, spec.y, 'px') as Phaser.Physics.Arcade.Sprite;
        body.setVisible(false);
        body.setDisplaySize(spec.w, spec.h);
        body.refreshBody();
    }

    private createMover(spec: MoverSpec): void {
        const color = ACCENTS[spec.accent ?? 'cyan'];

        const glow = this.add
            .image(spec.x, spec.y, 'glow')
            .setScale(spec.w / 90, 0.6)
            .setTint(color)
            .setAlpha(0.35)
            .setBlendMode(BlendModes.ADD)
            .setDepth(9);

        const bar = this.physics.add.image(spec.x, spec.y, 'px');
        bar.setDisplaySize(spec.w, spec.h);
        bar.setTint(color);
        bar.setDepth(10);
        bar.setAlpha(0.9);

        const body = bar.body as Phaser.Physics.Arcade.Body;
        body.setAllowGravity(false);
        body.setImmovable(true);

        this.tweens.add({
            targets: [bar, glow],
            x: spec.toX,
            duration: spec.duration,
            ease: 'Sine.easeInOut',
            yoyo: true,
            repeat: -1
        });

        this.movers.push({ spec, bar, glow });
    }

    private buildSpikes(): void {
        const art = this.add.graphics().setDepth(11);

        for (const spec of this.level.spikes) {
            this.paintSpikes(art, spec);

            this.hazards.push(
                new Geom.Rectangle(spec.x + 3, spec.y - 19, spec.w - 6, 19)
            );
        }
    }

    private paintSpikes(g: Phaser.GameObjects.Graphics, spec: SpikeSpec): void {
        const step = 20;
        const count = Math.max(1, Math.round(spec.w / step));
        const width = spec.w / count;

        g.fillStyle(0x2a0714, 0.95);
        g.fillRect(spec.x, spec.y - 3, spec.w, 3);

        for (let i = 0; i < count; i++) {
            const x0 = spec.x + i * width;

            g.fillStyle(COLORS.red, 0.16);
            g.fillTriangle(x0 + 1, spec.y, x0 + width / 2, spec.y - 23, x0 + width - 1, spec.y);

            g.lineStyle(1.6, COLORS.red, 0.95);
            g.strokeTriangle(x0 + 1, spec.y, x0 + width / 2, spec.y - 21, x0 + width - 1, spec.y);
        }

        g.lineStyle(5, COLORS.red, 0.12);
        g.lineBetween(spec.x, spec.y, spec.x + spec.w, spec.y);
    }

    private buildOrbs(): void {
        this.totalOrbs = this.level.orbs.length;

        for (const spec of this.level.orbs) {
            const glow = this.add
                .image(spec.x, spec.y, 'glow')
                .setTint(COLORS.cyan)
                .setScale(0.6)
                .setAlpha(0.4)
                .setBlendMode(BlendModes.ADD)
                .setDepth(11);

            const image = this.add
                .image(spec.x, spec.y, 'orb')
                .setTint(COLORS.cyan)
                .setDepth(12);

            this.tweens.add({
                targets: [image, glow],
                y: spec.y - 5,
                duration: 1200 + Math.random() * 500,
                yoyo: true,
                repeat: -1,
                ease: 'Sine.easeInOut'
            });

            this.tweens.add({
                targets: glow,
                scale: { from: 0.48, to: 0.74 },
                alpha: { from: 0.28, to: 0.55 },
                duration: 900 + Math.random() * 400,
                yoyo: true,
                repeat: -1,
                ease: 'Sine.easeInOut'
            });

            this.orbs.push({ x: spec.x, y: spec.y, image, glow, taken: false });
        }
    }

    private buildPortal(): void {
        const { x, y } = this.level.portal;

        this.add
            .rectangle(x, y - 40, 30, 190, COLORS.magenta, 0.05)
            .setDepth(7);

        this.add
            .image(x, y, 'glow')
            .setTint(COLORS.magenta)
            .setScale(1.5)
            .setAlpha(0.45)
            .setBlendMode(BlendModes.ADD)
            .setDepth(8);

        const portal = this.add.image(x, y, 'portal').setDepth(9);

        this.tweens.add({
            targets: portal,
            angle: 360,
            duration: 7000,
            repeat: -1,
            ease: 'Linear'
        });

        this.tweens.add({
            targets: portal,
            scale: { from: 0.94, to: 1.06 },
            duration: 1500,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });

        this.portalPosition = { x, y };
    }

    private portalPosition = { x: 0, y: 0 };

    private buildEnemies(): void {
        this.enemyGroup = this.physics.add.group({
            allowGravity: false,
            immovable: true
        });

        this.level.enemies.forEach((spec, index) => {
            const glow = this.add
                .image(spec.x, spec.y, 'glow')
                .setTint(UI.bloodBright)
                .setScale(0.95)
                .setAlpha(0.26)
                .setBlendMode(BlendModes.ADD)
                .setDepth(16);

            const sprite = this.enemyGroup.create(spec.x, spec.y, 'wraith') as Phaser.Physics.Arcade.Image;
            sprite.setDepth(18);

            const body = sprite.body as Phaser.Physics.Arcade.Body;
            body.setAllowGravity(false);
            body.setImmovable(true);
            body.setSize(34, 48);
            body.setOffset(21, 26);

            const dir = index % 2 === 0 ? 1 : -1;
            sprite.setFlipX(dir < 0);

            this.wraiths.push({
                spec,
                sprite,
                glow,
                dir,
                baseY: spec.y,
                phase: spec.phase ?? Math.random() * Math.PI * 2
            });
        });
    }

    private onWraithTouch(): void {
        if (this.dead || this.won || this.paused) {
            return;
        }

        Synth.wraith();
        this.die('DEVOURED BY THE WRAITHS');
    }

    private createPlayer(): void {
        this.player = this.physics.add.sprite(this.level.spawn.x, this.level.spawn.y, 'player');
        this.player.setDepth(20);
        this.player.setCollideWorldBounds(false);

        this.body = this.player.body as Phaser.Physics.Arcade.Body;
        this.body.setSize(26, 52);
        this.body.setOffset(11, 8);
        this.body.setMaxVelocity(720, 980);

        this.physics.add.collider(this.player, this.platforms);

        for (const mover of this.movers) {
            this.physics.add.collider(this.player, mover.bar);
        }

        this.physics.add.overlap(this.player, this.enemyGroup, () => this.onWraithTouch());
    }

    // ---------------------------------------------------------------------
    // Input
    // ---------------------------------------------------------------------

    private bindInput(): void {
        const keyboard = this.input.keyboard;

        if (!keyboard) {
            return;
        }

        this.cursors = keyboard.createCursorKeys();
        this.keys = keyboard.addKeys('A,D,W,R') as Record<string, Phaser.Input.Keyboard.Key>;

        keyboard.on('keydown-ESC', () => this.togglePause());
        keyboard.on('keydown-P', () => this.togglePause());

        keyboard.on('keydown-M', () => {
            EventBus.emit('audio-muted', Synth.toggleMute());
        });

        keyboard.on('keydown-R', () => {
            if (this.dead) {
                this.scene.start('Game');
            }
        });

        window.addEventListener('blur', this.handleBlur);
        this.events.once('shutdown', () => {
            window.removeEventListener('blur', this.handleBlur);
        });
    }

    private handleBlur = (): void => {
        if (!this.paused && !this.dead && !this.won) {
            this.setPaused(true);
        }
    };

    private togglePause(): void {
        if (this.dead || this.won) {
            return;
        }

        this.setPaused(!this.paused);
    }

    private setPaused(paused: boolean): void {
        if (this.paused === paused) {
            return;
        }

        this.paused = paused;

        if (paused) {
            this.physics.pause();
            this.tweens.pauseAll();
        } else {
            this.physics.resume();
            this.tweens.resumeAll();
        }

        this.pauseLayer.setVisible(paused);
    }

    // ---------------------------------------------------------------------
    // Main loop
    // ---------------------------------------------------------------------

    update(time: number, delta: number): void {
        this.backdrop.update(delta);

        if (this.dead || this.won) {
            return;
        }

        if (this.paused) {
            return;
        }

        const dt = Math.min(delta, 50);
        this.elapsedMs += dt;

        this.updatePlayer(dt);
        this.updateTrail(time);
        this.updateEnemies(dt);
        this.updateOrbs();
        this.checkHazards();
        this.checkPortal();
        this.updateHud();
    }

    private updatePlayer(dt: number): void {
        const body = this.body;
        const left = this.cursors.left.isDown || this.keys.A.isDown;
        const right = this.cursors.right.isDown || this.keys.D.isDown;
        const jumpDown =
            Input.Keyboard.JustDown(this.cursors.space) ||
            Input.Keyboard.JustDown(this.keys.W) ||
            Input.Keyboard.JustDown(this.cursors.up);

        const wasOnGround = this.onGround;
        this.onGround = body.blocked.down || body.touching.down;

        if (this.dashCooldown > 0) {
            this.dashCooldown = Math.max(0, this.dashCooldown - dt);
        }

        if (this.isDashing) {
            this.dashRemaining -= dt;
            if (this.dashRemaining <= 0) {
                this.endDash();
            }
        }

        // --- Jump buffering & coyote time ---
        if (jumpDown) {
            this.jumpBuffer = JUMP_BUFFER;
        } else {
            this.jumpBuffer = Math.max(0, this.jumpBuffer - dt);
        }

        if (this.onGround) {
            this.coyote = COYOTE_TIME;
            this.jumpsLeft = 1;
        } else {
            this.coyote = Math.max(0, this.coyote - dt);
        }

        if (this.jumpBuffer > 0) {
            if (this.coyote > 0) {
                this.doJump(JUMP_VELOCITY, false);
                this.coyote = 0;
                this.jumpBuffer = 0;
            } else if (this.jumpsLeft > 0) {
                this.jumpsLeft = 0;
                this.jumpBuffer = 0;
                this.doJump(AIR_JUMP_VELOCITY, true);
            }
        }

        // Variable jump height: release early to cut the arc.
        const spaceHeld =
            this.cursors.space.isDown || this.keys.W.isDown || this.cursors.up.isDown;

        if (this.cuttingJump && !spaceHeld && body.velocity.y < -280) {
            body.setVelocityY(body.velocity.y * 0.55);
            this.cuttingJump = false;
        }

        if (this.onGround) {
            this.cuttingJump = false;
        }

        // --- Horizontal control ---
        if (!this.isDashing) {
            const direction = (right ? 1 : 0) - (left ? 1 : 0);

            if (direction !== 0) {
                this.facing = direction;
            }

            const target = direction * MOVE_SPEED;
            const responsiveness = this.onGround ? 0.28 : 0.15;
            const factor = Math.min(1, (dt / 16.666) * responsiveness);

            body.velocity.x = PhaserMath.Linear(body.velocity.x, target, factor);
            this.player.setFlipX(this.facing < 0);
        }

        // --- Dash ---
        const dashDown = Input.Keyboard.JustDown(this.cursors.shift);
        if (dashDown && !this.isDashing && this.dashCooldown <= 0) {
            this.startDash();
        }

        // --- Landing feedback ---
        if (!wasOnGround && this.onGround && this.previousVy > 240) {
            this.onLand();
        }

        this.previousVy = body.velocity.y;

        if (this.player.y > this.level.height + 140) {
            this.die('LOST TO THE ABYSS');
        }
    }

    private doJump(velocity: number, airJump: boolean): void {
        this.body.setVelocityY(velocity);
        this.cuttingJump = true;

        this.tweens.killTweensOf(this.player);
        this.player.setScale(1);
        this.tweens.add({
            targets: this.player,
            scaleX: 0.86,
            scaleY: 1.14,
            duration: 80,
            yoyo: true,
            onComplete: () => this.player.setScale(1)
        });

        if (airJump) {
            Synth.doubleJump();
            this.sparkBurst.explode(10, this.player.x, this.player.y + 22);
        } else {
            Synth.jump();
        }
    }

    private startDash(): void {
        this.isDashing = true;
        this.dashRemaining = DASH_DURATION;
        this.dashCooldown = DASH_COOLDOWN;

        this.body.setAllowGravity(false);
        this.body.setVelocity(this.facing * DASH_SPEED, 0);

        Synth.dash();
        this.cameras.main.shake(110, 0.0035);
        this.lastGhost = 0;
    }

    private endDash(): void {
        this.isDashing = false;
        this.body.setAllowGravity(true);
        this.body.setVelocityX(this.facing * MOVE_SPEED * 0.85);
    }

    private updateTrail(time: number): void {
        if (!this.isDashing || time - this.lastGhost < 32) {
            return;
        }

        this.lastGhost = time;

        const ghost = this.add
            .image(this.player.x, this.player.y, 'player')
            .setDepth(19)
            .setFlipX(this.player.flipX)
            .setTint(COLORS.magenta)
            .setAlpha(0.45)
            .setBlendMode(BlendModes.ADD);

        this.tweens.add({
            targets: ghost,
            alpha: 0,
            scaleX: 0.8,
            scaleY: 0.8,
            duration: 220,
            onComplete: () => ghost.destroy()
        });
    }

    private onLand(): void {
        Synth.land();
        this.cameras.main.shake(70, 0.0018);
        this.sparkBurst.explode(6, this.player.x, this.player.y + 26);

        this.tweens.killTweensOf(this.player);
        this.player.setScale(1);
        this.tweens.add({
            targets: this.player,
            scaleX: 1.14,
            scaleY: 0.86,
            duration: 70,
            yoyo: true,
            onComplete: () => this.player.setScale(1)
        });
    }

    private updateEnemies(dt: number): void {
        for (const wraith of this.wraiths) {
            const { spec, sprite, glow } = wraith;

            sprite.x += wraith.dir * spec.speed * (dt / 1000);

            if (sprite.x <= spec.minX) {
                sprite.x = spec.minX;
                wraith.dir = 1;
            } else if (sprite.x >= spec.maxX) {
                sprite.x = spec.maxX;
                wraith.dir = -1;
            }

            const t = this.elapsedMs * 0.004 + wraith.phase;

            sprite.y = wraith.baseY + Math.sin(t) * 7;
            sprite.setFlipX(wraith.dir < 0);
            sprite.setAngle(Math.sin(t * 0.6) * 2.2);
            sprite.setAlpha(0.94 + Math.sin(t * 2.1) * 0.05);

            glow.setPosition(sprite.x, sprite.y);
            glow.setAlpha(0.2 + (Math.sin(t * 1.3) + 1) * 0.09);
            glow.setScale(0.9 + Math.sin(t * 1.1) * 0.07, 0.72 + Math.sin(t * 1.1) * 0.05);
        }
    }

    private updateOrbs(): void {
        for (const orb of this.orbs) {
            if (orb.taken) {
                continue;
            }

            const dx = orb.x - this.player.x;
            const dy = orb.y - this.player.y;

            if (dx * dx + dy * dy < 42 * 42) {
                orb.taken = true;
                this.collected++;
                this.score += 25;

                Synth.orb(this.collected - 1);
                this.sparkBurst.explode(14, orb.x, orb.y);

                this.tweens.add({
                    targets: [orb.image, orb.glow],
                    scale: 0,
                    alpha: 0,
                    duration: 180,
                    onComplete: () => {
                        orb.image.destroy();
                        orb.glow.destroy();
                    }
                });
            }
        }
    }

    private checkHazards(): void {
        const rect = new Geom.Rectangle(this.body.x, this.body.y, this.body.width, this.body.height);

        for (const hazard of this.hazards) {
            if (Geom.Intersects.RectangleToRectangle(rect, hazard)) {
                this.die('BROKEN ON THE SPIRES');
                return;
            }
        }
    }

    private checkPortal(): void {
        const dx = this.portalPosition.x - this.player.x;
        const dy = this.portalPosition.y - this.player.y;

        if (dx * dx + dy * dy < 58 * 58) {
            this.finish();
        }
    }

    // ---------------------------------------------------------------------
    // HUD
    // ---------------------------------------------------------------------

    private createHud(): void {
        const hudDepth = 1000;

        // Dark fantasy header band.
        const band = this.add.graphics().setScrollFactor(0).setDepth(hudDepth - 1);
        band.fillStyle(UI.ink, 0.68);
        band.fillRect(0, 0, GAME_WIDTH, 76);
        band.fillStyle(UI.shadow, 0.5);
        band.fillRect(0, 74, GAME_WIDTH, 2);
        band.lineStyle(1, UI.gold, 0.32);
        band.lineBetween(22, 74, GAME_WIDTH - 22, 74);
        band.lineStyle(1, UI.gold, 0.12);
        band.lineBetween(172, 0, 172, 74);
        band.lineBetween(GAME_WIDTH - 186, 0, GAME_WIDTH - 186, 74);
        band.fillStyle(UI.gold, 0.6);
        band.fillTriangle(16, 71, 20, 75, 16, 79);
        band.fillTriangle(16, 71, 12, 75, 16, 79);
        band.fillTriangle(GAME_WIDTH - 16, 71, GAME_WIDTH - 12, 75, GAME_WIDTH - 16, 79);
        band.fillTriangle(GAME_WIDTH - 16, 71, GAME_WIDTH - 20, 75, GAME_WIDTH - 16, 79);

        neonText(this, 26, 18, 'SCORE', {
            size: 10,
            color: UI_HEX.gold,
            glow: UI_HEX.gold,
            mono: true,
            letterSpacing: 4
        })
            .setScrollFactor(0)
            .setAlpha(0.8)
            .setDepth(hudDepth);

        this.scoreText = neonText(this, 26, 30, '0000', {
            size: 30,
            color: UI_HEX.bone,
            glow: UI_HEX.gold,
            mono: true,
            letterSpacing: 2
        })
            .setScrollFactor(0)
            .setDepth(hudDepth);

        neonText(this, 190, 18, 'DATA SHARDS', {
            size: 10,
            color: UI_HEX.bloodBright,
            glow: UI_HEX.blood,
            mono: true,
            letterSpacing: 3
        })
            .setScrollFactor(0)
            .setAlpha(0.8)
            .setDepth(hudDepth);

        this.shardText = neonText(this, 190, 32, `00/${this.totalOrbs.toString().padStart(2, '0')}`, {
            size: 20,
            color: UI_HEX.bloodBright,
            glow: UI_HEX.blood,
            mono: true,
            letterSpacing: 2
        })
            .setScrollFactor(0)
            .setDepth(hudDepth);

        neonText(this, GAME_WIDTH / 2, 20, `${this.level.name} // ${this.level.subtitle}`, {
            size: 11,
            color: UI_HEX.boneDim,
            glow: UI_HEX.gold,
            mono: true,
            letterSpacing: 4
        })
            .setOrigin(0.5, 0)
            .setAlpha(0.6)
            .setScrollFactor(0)
            .setDepth(hudDepth);

        this.timeText = neonText(this, GAME_WIDTH / 2, 40, '00:00', {
            size: 14,
            color: UI_HEX.gold,
            glow: UI_HEX.gold,
            mono: true,
            letterSpacing: 3
        })
            .setOrigin(0.5, 0)
            .setAlpha(0.9)
            .setScrollFactor(0)
            .setDepth(hudDepth);

        // Dash meter (top right).
        neonText(this, GAME_WIDTH - 26, 18, 'DASH', {
            size: 10,
            color: UI_HEX.gold,
            glow: UI_HEX.gold,
            mono: true,
            letterSpacing: 4
        })
            .setOrigin(1, 0)
            .setAlpha(0.8)
            .setScrollFactor(0)
            .setDepth(hudDepth);

        const track = this.add.graphics().setScrollFactor(0).setDepth(hudDepth);
        track.fillStyle(UI.shadow, 0.85);
        track.fillRect(GAME_WIDTH - 167, 39, 142, 7);
        track.lineStyle(1, UI.gold, 0.42);
        track.strokeRect(GAME_WIDTH - 167, 39, 142, 7);

        this.dashFill = this.add
            .image(GAME_WIDTH - 166, 42, 'px')
            .setOrigin(0, 0.5)
            .setDisplaySize(140, 5)
            .setTint(UI.gold)
            .setScrollFactor(0)
            .setDepth(hudDepth + 1);

        neonText(this, GAME_WIDTH - 26, 58, 'ESC  PAUSE', {
            size: 9,
            color: UI_HEX.boneDim,
            glow: UI_HEX.gold,
            mono: true,
            letterSpacing: 2
        })
            .setOrigin(1, 0)
            .setAlpha(0.42)
            .setScrollFactor(0)
            .setDepth(hudDepth);
    }

    private updateHud(): void {
        this.scoreText.setText(this.score.toString().padStart(4, '0'));
        this.shardText.setText(
            `${this.collected.toString().padStart(2, '0')}/${this.totalOrbs.toString().padStart(2, '0')}`
        );

        const seconds = Math.floor(this.elapsedMs / 1000);
        const mm = Math.floor(seconds / 60).toString().padStart(2, '0');
        const ss = (seconds % 60).toString().padStart(2, '0');
        this.timeText.setText(`${mm}:${ss}`);

        const ratio = PhaserMath.Clamp(1 - this.dashCooldown / DASH_COOLDOWN, 0, 1);
        this.dashFill
            .setDisplaySize(Math.max(1, 140 * ratio), 5)
            .setTint(ratio >= 1 ? UI.gold : UI.bloodBright);
    }

    private createPauseLayer(): void {
        const cx = GAME_WIDTH / 2;
        const cy = GAME_HEIGHT / 2;

        const dim = this.add
            .rectangle(cx, cy, GAME_WIDTH, GAME_HEIGHT, UI.void, 0.76)
            .setScrollFactor(0);

        const panel = gothicPanel(this, cx - 230, cy - 108, 460, 216, {
            accent: UI.gold,
            fillAlpha: 0.94
        });
        panel.setScrollFactor(0);

        const kicker = neonText(this, cx, cy - 62, 'THE WORLD HOLDS ITS BREATH', {
            size: 9,
            color: UI_HEX.gold,
            glow: UI_HEX.gold,
            mono: true,
            letterSpacing: 5
        })
            .setOrigin(0.5)
            .setAlpha(0.7)
            .setScrollFactor(0);

        const title = neonText(this, cx, cy - 18, 'PAUSED', {
            size: 46,
            color: UI_HEX.bone,
            glow: UI_HEX.gold,
            letterSpacing: 10
        })
            .setOrigin(0.5)
            .setScrollFactor(0);

        const rule = ornamentalRule(this, cx, cy + 30, 300, UI.gold, 0.55);
        rule.setScrollFactor(0);

        const hint = neonText(this, cx, cy + 50, 'ESC / P TO RESUME', {
            size: 12,
            color: UI_HEX.goldBright,
            glow: UI_HEX.gold,
            mono: true,
            letterSpacing: 4
        })
            .setOrigin(0.5)
            .setScrollFactor(0);

        this.pauseLayer = this.add
            .container(0, 0, [dim, panel, kicker, title, rule, hint])
            .setDepth(2000)
            .setVisible(false);
    }

    private showIntro(): void {
        const title = neonText(this, GAME_WIDTH / 2, GAME_HEIGHT / 2 - 18, `${this.level.name} // ${this.level.subtitle}`, {
            size: 24,
            color: UI_HEX.bone,
            glow: UI_HEX.gold,
            mono: true,
            letterSpacing: 5
        })
            .setOrigin(0.5)
            .setScrollFactor(0)
            .setDepth(1500)
            .setAlpha(0);

        const subtitle = neonText(this, GAME_WIDTH / 2, GAME_HEIGHT / 2 + 18, 'REACH THE GATE', {
            size: 11,
            color: UI_HEX.bloodBright,
            glow: UI_HEX.blood,
            mono: true,
            letterSpacing: 5
        })
            .setOrigin(0.5)
            .setScrollFactor(0)
            .setDepth(1500)
            .setAlpha(0);

        this.tweens.add({
            targets: [title, subtitle],
            alpha: 1,
            duration: 360,
            hold: 1150,
            yoyo: true,
            onComplete: () => {
                title.destroy();
                subtitle.destroy();
            }
        });
    }

    // ---------------------------------------------------------------------
    // Outcomes
    // ---------------------------------------------------------------------

    private die(reason: string): void {
        if (this.dead || this.won) {
            return;
        }

        this.dead = true;

        Synth.hurt();
        Synth.death();

        this.body.setVelocity(0, 0);
        this.body.setAllowGravity(false);
        this.physics.pause();

        this.player.setTint(COLORS.red);
        this.sparkBurst.explode(30, this.player.x, this.player.y);
        this.cameras.main.shake(240, 0.012);
        this.cameras.main.flash(160, 255, 43, 92);

        this.tweens.add({
            targets: this.player,
            angle: 92,
            alpha: 0.15,
            y: this.player.y + 46,
            duration: 480,
            ease: 'Quad.easeIn'
        });

        this.time.delayedCall(900, () => this.leave({ reason }));
    }

    private finish(): void {
        if (this.dead || this.won) {
            return;
        }

        this.won = true;

        Synth.win();

        this.body.setVelocity(0, 0);
        this.body.setAllowGravity(false);
        this.physics.pause();

        this.player.setTint(COLORS.cyan);
        this.sparkBurst.explode(46, this.portalPosition.x, this.portalPosition.y);
        this.cameras.main.flash(220, 33, 243, 255);

        this.tweens.add({
            targets: this.player,
            alpha: 0,
            scale: 0.2,
            duration: 640,
            ease: 'Quad.easeIn'
        });

        this.time.delayedCall(1050, () => this.leave({ won: true, reason: 'THE GATE YIELDS' }));
    }

    private leave(extra: { won?: boolean; reason: string }): void {
        const data: GameOverData = {
            score: this.score,
            collected: this.collected,
            total: this.totalOrbs,
            elapsedMs: this.elapsedMs,
            won: extra.won ?? false,
            reason: extra.reason
        };

        this.cameras.main.fadeOut(320, 5, 1, 13);
        this.cameras.main.once('camerafadeoutcomplete', () => {
            this.scene.start('GameOver', data);
        });
    }
}
