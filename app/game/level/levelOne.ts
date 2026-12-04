export type Accent = 'cyan' | 'magenta' | 'purple';

export interface PlatformSpec {
    x: number;
    y: number;
    w: number;
    h: number;
    accent?: Accent;
}

export interface OrbSpec {
    x: number;
    y: number;
}

export interface SpikeSpec {
    x: number;
    y: number;
    w: number;
}

export interface MoverSpec {
    x: number;
    y: number;
    w: number;
    h: number;
    toX: number;
    duration: number;
    accent?: Accent;
}

export interface EnemySpec {
    x: number;
    y: number;
    minX: number;
    maxX: number;
    speed: number;
    phase?: number;
}

export interface LevelSpec {
    name: string;
    subtitle: string;
    width: number;
    height: number;
    spawn: { x: number; y: number };
    platforms: PlatformSpec[];
    movers: MoverSpec[];
    orbs: OrbSpec[];
    spikes: SpikeSpec[];
    enemies: EnemySpec[];
    portal: { x: number; y: number };
}

/**
 * Sector 01 — a hand-authored vertical slice.
 * Coordinates are world-space centres unless noted otherwise.
 */
export const LEVEL_ONE: LevelSpec = {
    name: 'SECTOR 01',
    subtitle: 'NEON DISTRICT',
    width: 3840,
    height: 540,
    spawn: { x: 100, y: 400 },
    platforms: [
        // Main ground segments (top edge sits at y = 468).
        { x: 430, y: 490, w: 860, h: 44 },
        { x: 1310, y: 490, w: 620, h: 44 },
        { x: 2060, y: 490, w: 560, h: 44 },
        { x: 2740, y: 490, w: 480, h: 44 },
        { x: 3490, y: 490, w: 700, h: 44 },

        // Floating neon decks.
        { x: 940, y: 392, w: 150, h: 22, accent: 'magenta' },
        { x: 1180, y: 372, w: 170, h: 22 },
        { x: 1690, y: 410, w: 150, h: 22, accent: 'purple' },
        { x: 1900, y: 348, w: 150, h: 22 },
        { x: 2110, y: 286, w: 150, h: 22, accent: 'magenta' },
        { x: 2960, y: 380, w: 150, h: 22 },
        { x: 3330, y: 356, w: 190, h: 22, accent: 'purple' }
    ],
    movers: [
        { x: 2420, y: 404, w: 150, h: 22, toX: 2620, duration: 2600, accent: 'cyan' }
    ],
    orbs: [
        { x: 700, y: 410 },
        { x: 940, y: 330 },
        { x: 1140, y: 410 },
        { x: 1270, y: 410 },
        { x: 1480, y: 410 },
        { x: 1690, y: 345 },
        { x: 1900, y: 285 },
        { x: 2110, y: 225 },
        { x: 2240, y: 420 },
        { x: 2510, y: 330 },
        { x: 2740, y: 410 },
        { x: 2930, y: 410 },
        { x: 3330, y: 295 },
        { x: 3450, y: 410 }
    ],
    spikes: [
        { x: 1150, y: 468, w: 110 },
        { x: 1960, y: 468, w: 130 },
        { x: 2650, y: 468, w: 130 },
        { x: 3260, y: 468, w: 100 }
    ],
    enemies: [
        { x: 760, y: 424, minX: 590, maxX: 930, speed: 54, phase: 0 },
        { x: 1480, y: 422, minX: 1330, maxX: 1780, speed: 68, phase: 1.4 },
        { x: 2200, y: 300, minX: 2030, maxX: 2360, speed: 46, phase: 2.2 },
        { x: 3040, y: 422, minX: 2880, maxX: 3220, speed: 72, phase: 0.7 },
        { x: 3450, y: 296, minX: 3330, maxX: 3590, speed: 52, phase: 3.1 }
    ],
    portal: { x: 3730, y: 380 }
};
