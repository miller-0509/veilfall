import { BlendModes, GameObjects, Scene } from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, UI } from '../theme';

/**
 * Small set of procedural ornaments that give the interface its dark fantasy
 * flavour. Everything is drawn with Graphics, so there are no extra assets.
 */

export interface PanelOptions {
    accent?: number;
    fill?: number;
    fillAlpha?: number;
    lineAlpha?: number;
    crest?: boolean;
}

export function gothicPanel(
    scene: Scene,
    x: number,
    y: number,
    width: number,
    height: number,
    options: PanelOptions = {}
): GameObjects.Graphics {
    const accent = options.accent ?? UI.gold;
    const fill = options.fill ?? UI.ink;
    const g = scene.add.graphics();

    // Outer haze + stone slab.
    g.lineStyle(18, accent, 0.03);
    g.strokeRect(x - 7, y - 7, width + 14, height + 14);
    g.fillStyle(fill, options.fillAlpha ?? 0.9);
    g.fillRect(x, y, width, height);
    g.fillStyle(UI.shadow, 0.32);
    g.fillRect(x + 7, y + 7, width - 14, height - 14);

    // Double border with a worn inner line.
    g.lineStyle(1.5, accent, options.lineAlpha ?? 0.78);
    g.strokeRect(x, y, width, height);
    g.lineStyle(1, accent, 0.18);
    g.strokeRect(x + 7, y + 7, width - 14, height - 14);

    // Corner brackets.
    const inset = 13;
    const arm = 24;
    g.lineStyle(2, accent, 0.92);

    const corner = (cx: number, cy: number, sx: number, sy: number): void => {
        g.lineBetween(cx, cy, cx + arm * sx, cy);
        g.lineBetween(cx, cy, cx, cy + arm * sy);
    };

    corner(x + inset, y + inset, 1, 1);
    corner(x + width - inset, y + inset, -1, 1);
    corner(x + inset, y + height - inset, 1, -1);
    corner(x + width - inset, y + height - inset, -1, -1);

    // Crest on the top edge.
    if (options.crest !== false) {
        const cx = x + width / 2;

        g.fillStyle(fill, options.fillAlpha ?? 0.9);
        g.fillRect(cx - 34, y - 2, 68, 4);
        g.lineStyle(1.5, accent, 0.9);
        g.lineBetween(cx - 60, y, cx - 22, y);
        g.lineBetween(cx + 22, y, cx + 60, y);
        g.fillStyle(accent, 0.95);
        g.fillTriangle(cx, y - 6, cx + 6, y, cx, y + 6);
        g.fillTriangle(cx, y - 6, cx - 6, y, cx, y + 6);
        g.lineStyle(1, accent, 0.55);
        g.lineBetween(cx, y + 8, cx, y + 15);
    }

    // Bottom seal.
    const bx = x + width / 2;
    const by = y + height;

    g.fillStyle(fill, options.fillAlpha ?? 0.9);
    g.fillRect(bx - 16, by - 2, 32, 4);
    g.fillStyle(accent, 0.75);
    g.fillTriangle(bx, by - 4, bx + 4, by, bx, by + 4);
    g.fillTriangle(bx, by - 4, bx - 4, by, bx, by + 4);

    return g;
}

/** Screen-edge corner ornaments shared by the menus. */
export function gothicFrame(scene: Scene, inset = 14, accent: number = UI.gold): GameObjects.Graphics {
    const g = scene.add.graphics();
    const arm = 42;

    g.lineStyle(1, accent, 0.3);
    g.lineBetween(inset, inset + 8, inset, inset + arm);
    g.lineBetween(inset + 8, inset, inset + arm, inset);
    g.lineBetween(GAME_WIDTH - inset, inset + 8, GAME_WIDTH - inset, inset + arm);
    g.lineBetween(GAME_WIDTH - inset - 8, inset, GAME_WIDTH - inset - arm, inset);
    g.lineBetween(inset, GAME_HEIGHT - inset - 8, inset, GAME_HEIGHT - inset - arm);
    g.lineBetween(inset + 8, GAME_HEIGHT - inset, inset + arm, GAME_HEIGHT - inset);
    g.lineBetween(GAME_WIDTH - inset, GAME_HEIGHT - inset - 8, GAME_WIDTH - inset, GAME_HEIGHT - inset - arm);
    g.lineBetween(GAME_WIDTH - inset - 8, GAME_HEIGHT - inset, GAME_WIDTH - inset - arm, GAME_HEIGHT - inset);

    g.fillStyle(accent, 0.55);
    const diamonds: Array<[number, number]> = [
        [inset, inset],
        [GAME_WIDTH - inset, inset],
        [inset, GAME_HEIGHT - inset],
        [GAME_WIDTH - inset, GAME_HEIGHT - inset]
    ];

    for (const [dx, dy] of diamonds) {
        g.fillTriangle(dx, dy - 4, dx + 4, dy, dx, dy + 4);
        g.fillTriangle(dx, dy - 4, dx - 4, dy, dx, dy + 4);
    }

    return g;
}

/** Horizontal rule with a central rune diamond. */
export function ornamentalRule(
    scene: Scene,
    x: number,
    y: number,
    width: number,
    color: number = UI.gold,
    alpha = 0.7
): GameObjects.Graphics {
    const g = scene.add.graphics();
    const half = width / 2;

    g.lineStyle(1, color, alpha);
    g.lineBetween(x - half, y, x - 18, y);
    g.lineBetween(x + 18, y, x + half, y);
    g.lineBetween(x - half, y - 3, x - half + 8, y);
    g.lineBetween(x + half - 8, y, x + half, y - 3);

    g.fillStyle(color, alpha + 0.15);
    g.fillTriangle(x, y - 5, x + 5, y, x, y + 5);
    g.fillTriangle(x, y - 5, x - 5, y, x, y + 5);

    return g;
}

/**
 * Soft vertical veil: a stack of translucent slices that fades in and out.
 * Used behind headlines so bone lettering stays readable over the neon sun.
 */
export function veilBand(
    scene: Scene,
    x: number,
    y: number,
    width: number,
    height: number,
    color: number = UI.void,
    peakAlpha = 0.66
): GameObjects.Graphics {
    const g = scene.add.graphics();
    const slices = 24;

    for (let i = 0; i < slices; i++) {
        const t = i / (slices - 1);
        // Ease in over the first 35%, hold, then ease out.
        const fadeIn = Math.min(1, t / 0.35);
        const fadeOut = Math.min(1, (1 - t) / 0.4);
        const alpha = peakAlpha * Math.min(fadeIn, fadeOut) ** 1.4;

        if (alpha <= 0.002) {
            continue;
        }

        g.fillStyle(color, alpha);
        g.fillRect(x, y + (height / slices) * i - 0.5, width, height / slices + 1);
    }

    return g;
}

/** Slow embers drifting up the screen. */export function emberMotes(scene: Scene, depth = -50): GameObjects.Particles.ParticleEmitter {
    return scene.add
        .particles(0, 0, 'spark', {
            x: { min: 0, max: GAME_WIDTH },
            y: { min: GAME_HEIGHT * 0.35, max: GAME_HEIGHT + 20 },
            lifespan: { min: 2800, max: 5600 },
            speedX: { min: -12, max: 12 },
            speedY: { min: -26, max: -8 },
            scale: { start: 0.32, end: 0 },
            alpha: { start: 0.55, end: 0 },
            tint: [UI.ember, UI.gold, UI.bloodBright],
            frequency: 210,
            blendMode: BlendModes.ADD
        })
        .setScrollFactor(0)
        .setDepth(depth);
}

/** Rotating arcane sigil used behind big titles. */
export function runeSigil(scene: Scene, x: number, y: number, radius: number, color: number = UI.gold): GameObjects.Graphics {
    const g = scene.add.graphics().setPosition(x, y);

    g.lineStyle(1, color, 0.28);
    g.strokeCircle(0, 0, radius);
    g.lineStyle(1, color, 0.14);
    g.strokeCircle(0, 0, radius * 0.78);
    g.lineStyle(2, color, 0.32);
    g.strokeCircle(0, 0, radius * 0.9);

    for (let i = 0; i < 24; i++) {
        const angle = (i / 24) * Math.PI * 2;
        const inner = i % 3 === 0 ? radius * 0.8 : radius * 0.86;
        const outer = radius * 0.96;

        g.lineStyle(i % 3 === 0 ? 1.4 : 1, color, i % 3 === 0 ? 0.42 : 0.2);
        g.lineBetween(
            Math.cos(angle) * inner,
            Math.sin(angle) * inner,
            Math.cos(angle) * outer,
            Math.sin(angle) * outer
        );
    }

    for (let i = 0; i < 4; i++) {
        const angle = (i / 4) * Math.PI * 2 - Math.PI / 2;
        const px = Math.cos(angle) * radius;
        const py = Math.sin(angle) * radius;
        const size = 6;

        g.fillStyle(color, 0.55);
        g.fillTriangle(px, py - size, px + size, py, px, py + size);
        g.fillTriangle(px, py - size, px - size, py, px, py + size);
    }

    return g;
}
