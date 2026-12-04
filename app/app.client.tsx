import { useEffect, useState } from 'react';
import { PhaserGame } from './PhaserGame';
import { EventBus } from './game/EventBus';
import { Synth } from './game/audio/Synth';

function App() {
    const [muted, setMuted] = useState(false);
    const [fullscreen, setFullscreen] = useState(false);

    useEffect(() => {
        try {
            if (window.localStorage.getItem('veilfall:muted') === '1') {
                Synth.setMuted(true);
                setMuted(true);
            }
        } catch {
            // Storage can be unavailable in private windows; audio still works.
        }

        const onMute = (value: boolean) => {
            setMuted(value);

            try {
                window.localStorage.setItem('veilfall:muted', value ? '1' : '0');
            } catch {
                // Ignore storage failures.
            }
        };

        const onFullscreen = () => {
            setFullscreen(Boolean(document.fullscreenElement));
        };

        EventBus.on('audio-muted', onMute);
        document.addEventListener('fullscreenchange', onFullscreen);

        return () => {
            EventBus.removeListener('audio-muted', onMute);
            document.removeEventListener('fullscreenchange', onFullscreen);
        };
    }, []);

    const toggleMute = () => {
        const next = Synth.toggleMute();
        setMuted(next);

        try {
            window.localStorage.setItem('veilfall:muted', next ? '1' : '0');
        } catch {
            // Ignore storage failures.
        }
    };

    const toggleFullscreen = async () => {
        try {
            if (document.fullscreenElement) {
                await document.exitFullscreen();
            } else {
                await document.documentElement.requestFullscreen();
            }
        } catch {
            // Fullscreen can be blocked by the browser; nothing to recover.
        }
    };

    return (
        <div id="app">
            <PhaserGame />

            <header className="ui-top">
                <div className="brand">
                    <span className="brand-main">VEILFALL</span>
                    <span className="brand-sub">SECTOR I · THE NEON DISTRICT</span>
                </div>

                <div className="ui-actions">
                    <button className="ui-btn" type="button" onClick={toggleMute} aria-pressed={muted}>
                        {muted ? 'SOUND OFF' : 'SOUND ON'}
                    </button>
                    <button className="ui-btn" type="button" onClick={toggleFullscreen}>
                        {fullscreen ? 'EXIT FULL' : 'FULLSCREEN'}
                    </button>
                </div>
            </header>

            <footer className="ui-hint">
                ← → / A D mover · SPACE saltar · SHIFT dash · ESC pausa · M silencio
            </footer>
        </div>
    );
}

export default App;
