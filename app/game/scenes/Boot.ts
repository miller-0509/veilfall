import { Scene } from 'phaser';
import { createGameTextures } from '../gfx/textures';

/**
 * Generates every runtime texture, waits for the display font, then hands
 * control to the preloader.
 */
export class Boot extends Scene {
    constructor() {
        super('Boot');
    }

    create(): void {
        createGameTextures(this);

        let started = false;

        const start = (): void => {
            if (started) {
                return;
            }
            started = true;
            this.scene.start('Preloader');
        };

        if (typeof document !== 'undefined' && document.fonts?.ready) {
            document.fonts.ready.then(start).catch(start);
        } else {
            start();
        }

        // Safety net in case the font request hangs.
        this.time.delayedCall(1800, start);
    }
}
