import { Scene } from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, HEX, UI_HEX } from '../theme';

/**
 * All of the game's artwork is generated at runtime with the Canvas 2D API.
 * No external asset pipeline is required: the neon look comes from gradients,
 * layered strokes and generous shadow blur.
 */

type Ctx = CanvasRenderingContext2D;
type DrawFn = (ctx: Ctx, width: number, height: number) => void;

function make(scene: Scene, key: string, width: number, height: number, draw: DrawFn): void {
    if (scene.textures.exists(key)) {
        return;
    }

    const texture = scene.textures.createCanvas(key, width, height);

    if (!texture) {
        return;
    }

    draw(texture.getContext(), width, height);
    texture.refresh();
}

function roundRect(ctx: Ctx, x: number, y: number, width: number, height: number, radius: number): void {
    const r = Math.min(radius, width / 2, height / 2);

    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + width, y, x + width, y + height, r);
    ctx.arcTo(x + width, y + height, x, y + height, r);
    ctx.arcTo(x, y + height, x, y, r);
    ctx.arcTo(x, y, x + width, y, r);
    ctx.closePath();
}

function circle(ctx: Ctx, x: number, y: number, radius: number): void {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
}

/** Deterministic PRNG so the skyline looks identical on every run. */
function mulberry32(seed: number): () => number {
    let a = seed >>> 0;

    return () => {
        a = (a + 0x6d2b79f5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

function glowTexture(scene: Scene): void {
    make(scene, 'glow', 128, 128, (ctx, w, h) => {
        const gradient = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
        gradient.addColorStop(0, 'rgba(255,255,255,1)');
        gradient.addColorStop(0.22, 'rgba(255,255,255,0.62)');
        gradient.addColorStop(0.55, 'rgba(255,255,255,0.18)');
        gradient.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, w, h);
    });
}

function orbTexture(scene: Scene): void {
    make(scene, 'orb', 56, 56, (ctx, w, h) => {
        const cx = w / 2;
        const cy = h / 2;

        ctx.save();
        ctx.shadowColor = HEX.cyan;
        ctx.shadowBlur = 16;

        const gradient = ctx.createRadialGradient(cx - 3, cy - 3, 1, cx, cy, 13);
        gradient.addColorStop(0, '#ffffff');
        gradient.addColorStop(0.45, HEX.cyan);
        gradient.addColorStop(1, 'rgba(33,243,255,0.15)');
        ctx.fillStyle = gradient;
        circle(ctx, cx, cy, 11);
        ctx.fill();

        ctx.shadowBlur = 8;
        ctx.strokeStyle = 'rgba(255,255,255,0.9)';
        ctx.lineWidth = 1.5;
        circle(ctx, cx, cy, 14);
        ctx.stroke();

        ctx.globalAlpha = 0.35;
        ctx.strokeStyle = HEX.cyan;
        ctx.lineWidth = 1;
        circle(ctx, cx, cy, 20);
        ctx.stroke();
        ctx.restore();
    });
}

function playerTexture(scene: Scene): void {
    make(scene, 'player', 48, 64, (ctx) => {
        ctx.save();

        // Outer neon aura
        ctx.shadowColor = HEX.cyan;
        ctx.shadowBlur = 18;
        ctx.fillStyle = 'rgba(33,243,255,0.22)';
        roundRect(ctx, 11, 5, 26, 54, 9);
        ctx.fill();

        // Chassis
        const body = ctx.createLinearGradient(0, 6, 0, 58);
        body.addColorStop(0, '#1b2942');
        body.addColorStop(0.5, '#0d1424');
        body.addColorStop(1, '#070b16');
        ctx.fillStyle = body;
        roundRect(ctx, 12, 6, 24, 52, 7);
        ctx.fill();

        ctx.shadowBlur = 10;
        ctx.strokeStyle = HEX.cyan;
        ctx.lineWidth = 2;
        roundRect(ctx, 12, 6, 24, 52, 7);
        ctx.stroke();

        // Visor
        ctx.shadowColor = HEX.magenta;
        ctx.shadowBlur = 14;
        ctx.fillStyle = HEX.magenta;
        roundRect(ctx, 17, 17, 14, 6, 2);
        ctx.fill();

        // Chest core
        ctx.shadowColor = HEX.cyan;
        ctx.shadowBlur = 10;
        ctx.fillStyle = HEX.white;
        circle(ctx, 24, 37, 2.6);
        ctx.fill();

        // Legs
        ctx.strokeStyle = 'rgba(33,243,255,0.75)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(19, 58);
        ctx.lineTo(19, 62);
        ctx.moveTo(29, 58);
        ctx.lineTo(29, 62);
        ctx.stroke();

        ctx.restore();
    });
}

function wraithTexture(scene: Scene): void {
    make(scene, 'wraith', 76, 88, (ctx, w, h) => {
        const cx = w / 2;

        ctx.save();

        // Spectral aura.
        ctx.shadowColor = UI_HEX.bloodBright;
        ctx.shadowBlur = 18;

        // Tattered cloak.
        const cloak = ctx.createLinearGradient(0, 6, 0, 86);
        cloak.addColorStop(0, '#1d0a13');
        cloak.addColorStop(0.55, '#0d0409');
        cloak.addColorStop(1, '#050206');

        ctx.fillStyle = cloak;
        ctx.beginPath();
        ctx.moveTo(cx, 6);
        ctx.bezierCurveTo(18, 10, 10, 32, 9, 54);
        ctx.lineTo(4, 80);
        ctx.lineTo(14, 72);
        ctx.lineTo(17, 85);
        ctx.lineTo(26, 70);
        ctx.lineTo(31, 84);
        ctx.lineTo(cx, 68);
        ctx.lineTo(45, 84);
        ctx.lineTo(50, 70);
        ctx.lineTo(59, 85);
        ctx.lineTo(62, 72);
        ctx.lineTo(72, 80);
        ctx.lineTo(67, 54);
        ctx.bezierCurveTo(66, 32, 58, 10, cx, 6);
        ctx.closePath();
        ctx.fill();

        ctx.shadowBlur = 9;
        ctx.strokeStyle = 'rgba(194,53,72,0.72)';
        ctx.lineWidth = 1.4;
        ctx.stroke();

        // Hood cavity.
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#040205';
        ctx.beginPath();
        ctx.ellipse(cx, 35, 13, 15, 0, 0, Math.PI * 2);
        ctx.fill();

        // Bone mask.
        const bone = ctx.createLinearGradient(0, 24, 0, 46);
        bone.addColorStop(0, '#e5d9c1');
        bone.addColorStop(1, '#9a8a72');
        ctx.fillStyle = bone;
        ctx.beginPath();
        ctx.ellipse(cx, 35, 9, 11, 0, 0, Math.PI * 2);
        ctx.fill();

        // Eye sockets + ember pupils.
        ctx.shadowColor = '#ff3b2f';
        ctx.shadowBlur = 8;
        ctx.fillStyle = '#12040a';
        circle(ctx, cx - 4, 33, 2.5);
        ctx.fill();
        circle(ctx, cx + 4, 33, 2.5);
        ctx.fill();

        ctx.fillStyle = '#ff5a3c';
        circle(ctx, cx - 4, 33, 1.1);
        ctx.fill();
        circle(ctx, cx + 4, 33, 1.1);
        ctx.fill();

        // Jaw line.
        ctx.shadowBlur = 0;
        ctx.strokeStyle = 'rgba(70,48,40,0.8)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(cx - 5, 42);
        ctx.lineTo(cx, 44);
        ctx.lineTo(cx + 5, 42);
        ctx.stroke();

        // Bone antlers.
        ctx.strokeStyle = 'rgba(208,190,158,0.85)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(cx - 9, 21);
        ctx.quadraticCurveTo(cx - 20, 12, cx - 18, 3);
        ctx.moveTo(cx - 15, 10);
        ctx.lineTo(cx - 10, 8);
        ctx.moveTo(cx + 9, 21);
        ctx.quadraticCurveTo(cx + 20, 12, cx + 18, 3);
        ctx.moveTo(cx + 15, 10);
        ctx.lineTo(cx + 10, 8);
        ctx.stroke();

        // Gold clasp with a blood stone.
        ctx.shadowColor = UI_HEX.gold;
        ctx.shadowBlur = 6;
        ctx.fillStyle = UI_HEX.gold;
        ctx.fillRect(cx - 3, 53, 6, 6);
        ctx.fillStyle = UI_HEX.bloodBright;
        circle(ctx, cx, 56, 2);
        ctx.fill();

        // Wispy hem.
        ctx.shadowColor = UI_HEX.bloodBright;
        ctx.shadowBlur = 10;
        ctx.strokeStyle = 'rgba(194,53,72,0.45)';
        ctx.lineWidth = 1;
        for (let i = 0; i < 5; i++) {
            const x = 12 + i * 13;
            ctx.beginPath();
            ctx.moveTo(x, 74);
            ctx.quadraticCurveTo(x + 3, 82, x - 2, 87);
            ctx.stroke();
        }

        ctx.restore();
    });
}

function portalTexture(scene: Scene): void {
    make(scene, 'portal', 160, 160, (ctx, w, h) => {
        const cx = w / 2;
        const cy = h / 2;

        ctx.save();

        const core = ctx.createRadialGradient(cx, cy, 2, cx, cy, 44);
        core.addColorStop(0, 'rgba(255,255,255,0.95)');
        core.addColorStop(0.25, 'rgba(255,43,214,0.75)');
        core.addColorStop(0.7, 'rgba(138,59,255,0.22)');
        core.addColorStop(1, 'rgba(5,1,13,0)');
        ctx.fillStyle = core;
        circle(ctx, cx, cy, 46);
        ctx.fill();

        ctx.shadowColor = HEX.magenta;
        ctx.shadowBlur = 18;
        ctx.strokeStyle = HEX.magenta;
        ctx.lineWidth = 3;
        circle(ctx, cx, cy, 56);
        ctx.stroke();

        ctx.shadowColor = HEX.cyan;
        ctx.strokeStyle = HEX.cyan;
        ctx.lineWidth = 2;
        ctx.setLineDash([7, 11]);
        ctx.lineDashOffset = 4;
        circle(ctx, cx, cy, 44);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.globalAlpha = 0.6;
        ctx.strokeStyle = HEX.white;
        ctx.lineWidth = 1;
        circle(ctx, cx, cy, 30);
        ctx.stroke();

        ctx.restore();
    });
}

function vignetteTexture(scene: Scene): void {
    make(scene, 'vignette', GAME_WIDTH, GAME_HEIGHT, (ctx, w, h) => {
        const gradient = ctx.createRadialGradient(w / 2, h / 2, h * 0.3, w / 2, h / 2, h * 0.8);
        gradient.addColorStop(0, 'rgba(5,1,13,0)');
        gradient.addColorStop(0.65, 'rgba(5,1,13,0.22)');
        gradient.addColorStop(1, 'rgba(5,1,13,0.92)');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, w, h);
    });
}

function scanlineTexture(scene: Scene): void {
    make(scene, 'scanlines', 4, 4, (ctx) => {
        ctx.fillStyle = 'rgba(200,245,255,0.35)';
        ctx.fillRect(0, 0, 4, 1);
    });
}

function starTexture(scene: Scene): void {
    make(scene, 'stars', GAME_WIDTH, GAME_HEIGHT, (ctx, w, h) => {
        const rng = mulberry32(1337);

        for (let i = 0; i < 160; i++) {
            const x = rng() * w;
            const y = rng() * h * 0.7;
            const size = 0.4 + rng() * 1.4;
            const alpha = 0.15 + rng() * 0.7;

            ctx.fillStyle = `rgba(190,235,255,${alpha})`;
            ctx.fillRect(x, y, size, size);
        }

        // A handful of brighter cross-shaped stars.
        for (let i = 0; i < 9; i++) {
            const x = rng() * w;
            const y = rng() * h * 0.55;
            const alpha = 0.4 + rng() * 0.5;

            ctx.strokeStyle = `rgba(220,245,255,${alpha})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(x - 3, y);
            ctx.lineTo(x + 3, y);
            ctx.moveTo(x, y - 3);
            ctx.lineTo(x, y + 3);
            ctx.stroke();
        }
    });
}

function sunTexture(scene: Scene): void {
    make(scene, 'sun', 420, 420, (ctx, w, h) => {
        const cx = w / 2;
        const cy = h / 2;
        const radius = w * 0.41;

        ctx.save();
        ctx.shadowColor = HEX.magenta;
        ctx.shadowBlur = 42;

        const gradient = ctx.createLinearGradient(0, cy - radius, 0, cy + radius);
        gradient.addColorStop(0, '#fee86b');
        gradient.addColorStop(0.42, '#ff9d3d');
        gradient.addColorStop(0.75, '#ff4ba8');
        gradient.addColorStop(1, '#c22bff');

        ctx.fillStyle = gradient;
        circle(ctx, cx, cy, radius);
        ctx.fill();

        // Neon cut-out stripes.
        ctx.shadowBlur = 0;
        ctx.globalCompositeOperation = 'destination-out';
        for (let i = 0; i < 7; i++) {
            const y = cy + radius * 0.02 + i * radius * 0.13;
            const thickness = 1.5 + i * 1.6;
            ctx.fillRect(0, y, w, thickness);
        }
        ctx.globalCompositeOperation = 'source-over';

        ctx.restore();
    });
}

function gridTexture(scene: Scene): void {
    make(scene, 'grid', GAME_WIDTH, GAME_HEIGHT, (ctx, w, h) => {
        const horizon = Math.round(h * 0.56);

        ctx.save();
        ctx.beginPath();
        ctx.rect(0, horizon, w, h - horizon);
        ctx.clip();

        const floor = ctx.createLinearGradient(0, horizon, 0, h);
        floor.addColorStop(0, 'rgba(10,4,26,0.05)');
        floor.addColorStop(0.5, 'rgba(8,3,22,0.4)');
        floor.addColorStop(1, 'rgba(5,1,13,0.92)');
        ctx.fillStyle = floor;
        ctx.fillRect(0, horizon, w, h - horizon);

        // Horizontal lines with exponential spacing.
        ctx.strokeStyle = 'rgba(33,243,255,0.22)';
        ctx.lineWidth = 1;
        for (let i = 0; i < 18; i++) {
            const y = horizon + Math.pow(i / 17, 1.9) * (h - horizon);
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(w, y);
            ctx.stroke();
        }

        // Perspective lines converging on the vanishing point.
        const vx = w / 2;
        for (let x = -260; x <= w + 260; x += 62) {
            ctx.beginPath();
            ctx.moveTo(vx, horizon);
            ctx.lineTo(x, h);
            ctx.stroke();
        }

        // Horizon glow.
        ctx.shadowColor = HEX.cyan;
        ctx.shadowBlur = 16;
        ctx.strokeStyle = 'rgba(33,243,255,0.7)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, horizon);
        ctx.lineTo(w, horizon);
        ctx.stroke();

        ctx.restore();
    });
}

interface SkylineOptions {
    base: string;
    edge: string;
    windows: string;
    minHeight: number;
    maxHeight: number;
    windowChance: number;
    edgeChance: number;
    seed: number;
}

function drawTower(
    ctx: Ctx,
    x: number,
    width: number,
    height: number,
    options: SkylineOptions,
    rng: () => number,
    baseY: number
): void {
    const top = baseY - height;

    ctx.fillStyle = options.base;
    ctx.fillRect(x, top, width, height);

    // Subtle top edge so the silhouette reads against the sky.
    ctx.fillStyle = 'rgba(150,180,255,0.12)';
    ctx.fillRect(x, top, width, 1.5);

    // Windows.
    const columns = Math.max(1, Math.floor((width - 6) / 8));
    const rows = Math.max(1, Math.floor((height - 10) / 11));

    for (let c = 0; c < columns; c++) {
        for (let r = 0; r < rows; r++) {
            if (rng() > options.windowChance) {
                continue;
            }

            ctx.globalAlpha = 0.18 + rng() * 0.65;
            ctx.fillStyle = options.windows;
            ctx.fillRect(x + 4 + (c * (width - 8)) / columns, top + 6 + (r * (height - 10)) / rows, 2, 3);
        }
    }
    ctx.globalAlpha = 1;

    // Antenna + blinking beacon.
    if (rng() > 0.62) {
        const ax = x + width * (0.3 + rng() * 0.4);
        const ah = 10 + rng() * 26;
        ctx.strokeStyle = options.edge;
        ctx.globalAlpha = 0.5;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(ax, top);
        ctx.lineTo(ax, top - ah);
        ctx.stroke();
        ctx.globalAlpha = 0.9;
        ctx.fillStyle = rng() > 0.5 ? HEX.magenta : HEX.cyan;
        ctx.fillRect(ax - 1, top - ah - 1, 2, 2);
        ctx.globalAlpha = 1;
    }

    // Neon rim light on some buildings.
    if (rng() < options.edgeChance) {
        ctx.strokeStyle = options.edge;
        ctx.globalAlpha = 0.4;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x, top);
        ctx.lineTo(x + width, top);
        ctx.stroke();
        ctx.globalAlpha = 1;
    }
}

function skylineTexture(scene: Scene, key: string, options: SkylineOptions): void {
    make(scene, key, GAME_WIDTH, GAME_HEIGHT, (ctx, w, h) => {
        const rng = mulberry32(options.seed);
        const baseY = h + 10;
        let x = -30;

        while (x < w + 40) {
            const width = 22 + rng() * 74;
            const height = options.minHeight + rng() * (options.maxHeight - options.minHeight);

            drawTower(ctx, x, width, height, options, rng, baseY);

            // Wrap towers that cross the texture edge so the layer tiles cleanly.
            if (x < 0) {
                drawTower(ctx, x + w, width, height, options, rng, baseY);
            }
            if (x + width > w) {
                drawTower(ctx, x - w, width, height, options, rng, baseY);
            }

            x += width + 3 + rng() * 9;
        }

        // Haze at street level.
        const haze = ctx.createLinearGradient(0, h - 90, 0, h);
        haze.addColorStop(0, 'rgba(5,1,13,0)');
        haze.addColorStop(1, 'rgba(5,1,13,0.75)');
        ctx.fillStyle = haze;
        ctx.fillRect(0, h - 90, w, 90);
    });
}

function rainTexture(scene: Scene): void {
    make(scene, 'rain', 3, 18, (ctx, w, h) => {
        const gradient = ctx.createLinearGradient(0, 0, 0, h);
        gradient.addColorStop(0, 'rgba(150,240,255,0)');
        gradient.addColorStop(0.5, 'rgba(150,240,255,0.7)');
        gradient.addColorStop(1, 'rgba(150,240,255,0)');
        ctx.fillStyle = gradient;
        ctx.fillRect(w / 2 - 0.5, 0, 1, h);
    });
}

export function createGameTextures(scene: Scene): void {
    make(scene, 'px', 2, 2, (ctx, w, h) => {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
    });

    make(scene, 'spark', 8, 8, (ctx, w, h) => {
        ctx.shadowColor = '#ffffff';
        ctx.shadowBlur = 6;
        ctx.fillStyle = '#ffffff';
        circle(ctx, w / 2, h / 2, 2.4);
        ctx.fill();
    });

    glowTexture(scene);
    orbTexture(scene);
    playerTexture(scene);
    wraithTexture(scene);
    portalTexture(scene);
    vignetteTexture(scene);
    scanlineTexture(scene);
    starTexture(scene);
    sunTexture(scene);
    gridTexture(scene);
    rainTexture(scene);

    skylineTexture(scene, 'sky-far', {
        base: '#15123c',
        edge: 'rgba(33,243,255,0.55)',
        windows: '#746cf0',
        minHeight: 90,
        maxHeight: 260,
        windowChance: 0.42,
        edgeChance: 0.18,
        seed: 90210
    });

    skylineTexture(scene, 'sky-mid', {
        base: '#0d0a2b',
        edge: 'rgba(255,43,214,0.6)',
        windows: '#21f3ff',
        minHeight: 130,
        maxHeight: 330,
        windowChance: 0.34,
        edgeChance: 0.26,
        seed: 424242
    });

    skylineTexture(scene, 'sky-near', {
        base: '#08051a',
        edge: 'rgba(33,243,255,0.85)',
        windows: '#ff2bd6',
        minHeight: 60,
        maxHeight: 190,
        windowChance: 0.22,
        edgeChance: 0.5,
        seed: 777
    });
}
