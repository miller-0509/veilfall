/**
 * Global visual identity for VEILFALL.
 *
 * `COLORS` / `HEX` drive the neon world (level art, player, pickups) while
 * `UI` / `UI_HEX` drive the dark fantasy interface: menus, HUD, pause and
 * results. Keeping both palettes here lets us re-skin either layer without
 * hunting through every scene.
 */

export const GAME_WIDTH = 960;
export const GAME_HEIGHT = 540;

/** Neon gameplay palette. */
export const COLORS = {
    void: 0x05010d,
    ink: 0x0b0616,
    cyan: 0x21f3ff,
    magenta: 0xff2bd6,
    purple: 0x8a3bff,
    lime: 0x8dff5a,
    amber: 0xffd166,
    red: 0xff3b5c,
    white: 0xf4f7ff
} as const;

export const HEX = {
    void: '#05010d',
    ink: '#0b0616',
    cyan: '#21f3ff',
    magenta: '#ff2bd6',
    purple: '#8a3bff',
    lime: '#8dff5a',
    amber: '#ffd166',
    red: '#ff3b5c',
    white: '#f4f7ff'
} as const;

/** Dark fantasy interface palette. */
export const UI = {
    void: 0x060409,
    ink: 0x0e070a,
    panel: 0x150c10,
    bone: 0xeadfc8,
    boneDim: 0xb6a588,
    gold: 0xc9a25a,
    goldBright: 0xe8c987,
    blood: 0x8c1f30,
    bloodBright: 0xc23548,
    ember: 0xd77a3f,
    moss: 0x748c5a,
    shadow: 0x030203
} as const;

export const UI_HEX = {
    void: '#060409',
    ink: '#0e070a',
    panel: '#150c10',
    bone: '#eadfc8',
    boneDim: '#b6a588',
    gold: '#c9a25a',
    goldBright: '#e8c987',
    blood: '#8c1f30',
    bloodBright: '#c23548',
    ember: '#d77a3f',
    moss: '#748c5a',
    shadow: '#030203'
} as const;

export const FONT_DISPLAY = '"Cinzel Decorative", "Cinzel", "Times New Roman", serif';
export const FONT_SERIF = '"EB Garamond", "Cormorant Garamond", Georgia, serif';
/** Small-caps readouts used by the HUD. Kept under the old name for callers. */
export const FONT_MONO = '"Cinzel", "EB Garamond", Georgia, serif';
