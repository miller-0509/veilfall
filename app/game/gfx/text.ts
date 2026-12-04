import { GameObjects, Scene } from 'phaser';
import { FONT_DISPLAY, FONT_MONO, UI_HEX } from '../theme';

interface NeonTextOptions {
    size?: number;
    color?: string;
    glow?: string;
    mono?: boolean;
    align?: 'left' | 'center' | 'right';
    letterSpacing?: number;
    stroke?: string;
    strokeThickness?: number;
}

/** Text with a neon bloom shadow baked in. */
export function neonText(
    scene: Scene,
    x: number,
    y: number,
    content: string,
    options: NeonTextOptions = {}
): GameObjects.Text {
    const size = options.size ?? 24;
    const color = options.color ?? UI_HEX.bone;
    const glow = options.glow ?? UI_HEX.gold;

    const text = scene.add.text(x, y, content, {
        fontFamily: options.mono ? FONT_MONO : FONT_DISPLAY,
        fontSize: `${size}px`,
        color,
        align: options.align ?? 'left',
        stroke: options.stroke,
        strokeThickness: options.strokeThickness ?? 0
    });

    text.setLetterSpacing(options.letterSpacing ?? 0);
    text.setShadow(0, 0, glow, Math.max(4, size * 0.24), true, true);

    return text;
}
