/**
 * Tiny procedural audio engine built on the Web Audio API.
 *
 * Everything you hear — the dark synth loop and all sound effects — is
 * generated in real time. No audio files are loaded.
 */

const BPM = 100;
const STEP_DURATION = 60 / BPM / 4; // one 16th note

const BASS_PATTERN = [0, 0, 3, 0, 5, 3, 0, -2];
const ARP_PATTERN = [0, 7, 12, 15, 12, 7, 3, 7, 0, 10, 12, 15, 19, 15, 12, 7];
const PAD_ROOTS = [0, 0, 3, 5];
const ORB_STEPS = [0, 2, 4, 7, 9, 12, 14, 16];

interface ToneOptions {
    type: OscillatorType;
    freq: number;
    endFreq?: number;
    at: number;
    duration: number;
    volume: number;
    attack?: number;
    bus: 'sfx' | 'music';
    wet?: number;
    filterFrequency?: number;
    filterEndFrequency?: number;
}

interface NoiseOptions {
    at: number;
    duration: number;
    volume: number;
    freq: number;
    endFreq?: number;
    q?: number;
    type?: BiquadFilterType;
    bus?: 'sfx' | 'music';
}

class SynthEngine {
    private ctx: AudioContext | null = null;
    private master!: GainNode;
    private sfxBus!: GainNode;
    private musicBus!: GainNode;
    private delaySend!: GainNode;
    private delay!: DelayNode;
    private delayFeedback!: GainNode;
    private noiseBuffer!: AudioBuffer;

    private musicTimer: number | null = null;
    private nextStepTime = 0;
    private stepIndex = 0;
    private musicPlaying = false;
    private mutedState = false;

    get muted(): boolean {
        return this.mutedState;
    }

    private ensure(): AudioContext | null {
        if (typeof window === 'undefined') {
            return null;
        }

        if (this.ctx) {
            return this.ctx;
        }

        const Ctor: typeof AudioContext | undefined =
            window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;

        if (!Ctor) {
            return null;
        }

        const ctx = new Ctor();
        this.ctx = ctx;

        const master = ctx.createGain();
        master.gain.value = this.mutedState ? 0 : 0.85;

        const compressor = ctx.createDynamicsCompressor();
        compressor.threshold.value = -18;
        compressor.knee.value = 22;
        compressor.ratio.value = 7;
        compressor.attack.value = 0.004;
        compressor.release.value = 0.24;

        master.connect(compressor);
        compressor.connect(ctx.destination);

        this.master = master;

        this.sfxBus = ctx.createGain();
        this.sfxBus.gain.value = 0.85;
        this.sfxBus.connect(master);

        this.musicBus = ctx.createGain();
        this.musicBus.gain.value = 0;
        this.musicBus.connect(master);

        // Feedback delay used as a send for arps and pads.
        this.delay = ctx.createDelay(1);
        this.delay.delayTime.value = STEP_DURATION * 3;

        this.delaySend = ctx.createGain();
        this.delaySend.gain.value = 1;

        this.delayFeedback = ctx.createGain();
        this.delayFeedback.gain.value = 0.36;

        const delayWet = ctx.createGain();
        delayWet.gain.value = 0.34;

        this.delaySend.connect(this.delay);
        this.delay.connect(this.delayFeedback);
        this.delayFeedback.connect(this.delay);
        this.delay.connect(delayWet);
        delayWet.connect(this.musicBus);

        // One second of white noise, reused by every percussive sound.
        const length = Math.floor(ctx.sampleRate);
        this.noiseBuffer = ctx.createBuffer(1, length, ctx.sampleRate);
        const data = this.noiseBuffer.getChannelData(0);
        for (let i = 0; i < length; i++) {
            data[i] = Math.random() * 2 - 1;
        }

        return ctx;
    }

    async unlock(): Promise<void> {
        const ctx = this.ensure();

        if (!ctx) {
            return;
        }

        if (ctx.state === 'suspended') {
            try {
                await ctx.resume();
            } catch {
                // Browser refused to resume; the next gesture will retry.
            }
        }
    }

    setMuted(muted: boolean): void {
        this.mutedState = muted;

        if (!this.ctx) {
            return;
        }

        const now = this.ctx.currentTime;
        this.master.gain.cancelScheduledValues(now);
        this.master.gain.setValueAtTime(Math.max(0.0001, this.master.gain.value), now);
        this.master.gain.exponentialRampToValueAtTime(muted ? 0.0001 : 0.85, now + 0.12);
    }

    toggleMute(): boolean {
        this.setMuted(!this.mutedState);
        return this.mutedState;
    }

    // ---------------------------------------------------------------------
    // Low level voices
    // ---------------------------------------------------------------------

    private tone(options: ToneOptions): void {
        const ctx = this.ctx;

        if (!ctx || this.mutedState) {
            return;
        }

        const osc = ctx.createOscillator();
        osc.type = options.type;
        osc.frequency.setValueAtTime(Math.max(1, options.freq), options.at);

        if (options.endFreq !== undefined) {
            osc.frequency.exponentialRampToValueAtTime(Math.max(1, options.endFreq), options.at + options.duration);
        }

        let node: AudioNode = osc;

        if (options.filterFrequency) {
            const filter = ctx.createBiquadFilter();
            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(options.filterFrequency, options.at);
            if (options.filterEndFrequency) {
                filter.frequency.exponentialRampToValueAtTime(
                    Math.max(40, options.filterEndFrequency),
                    options.at + options.duration
                );
            }
            filter.Q.value = 1.1;
            osc.connect(filter);
            node = filter;
        }

        const gain = ctx.createGain();
        const attack = Math.min(options.attack ?? 0.008, options.duration * 0.5);
        gain.gain.setValueAtTime(0.0001, options.at);
        gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, options.volume), options.at + attack);
        gain.gain.exponentialRampToValueAtTime(0.0001, options.at + options.duration);

        node.connect(gain);

        if (options.bus === 'music') {
            gain.connect(this.musicBus);

            if ((options.wet ?? 0) > 0) {
                const send = ctx.createGain();
                send.gain.value = options.wet as number;
                gain.connect(send);
                send.connect(this.delaySend);
            }
        } else {
            gain.connect(this.sfxBus);
        }

        osc.start(options.at);
        osc.stop(options.at + options.duration + 0.03);
    }

    private noise(options: NoiseOptions): void {
        const ctx = this.ctx;

        if (!ctx || this.mutedState) {
            return;
        }

        const source = ctx.createBufferSource();
        source.buffer = this.noiseBuffer;

        const filter = ctx.createBiquadFilter();
        filter.type = options.type ?? 'bandpass';
        filter.frequency.setValueAtTime(options.freq, options.at);
        if (options.endFreq) {
            filter.frequency.exponentialRampToValueAtTime(Math.max(60, options.endFreq), options.at + options.duration);
        }
        filter.Q.value = options.q ?? 1;

        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.0001, options.at);
        gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, options.volume), options.at + 0.006);
        gain.gain.exponentialRampToValueAtTime(0.0001, options.at + options.duration);

        source.connect(filter);
        filter.connect(gain);
        gain.connect(options.bus === 'music' ? this.musicBus : this.sfxBus);

        const offset = Math.random() * 0.8;
        source.start(options.at, offset);
        source.stop(options.at + options.duration + 0.02);
    }

    private freq(root: number, semitones: number): number {
        return root * Math.pow(2, semitones / 12);
    }

    // ---------------------------------------------------------------------
    // Sound effects
    // ---------------------------------------------------------------------

    private now(): number {
        return this.ctx ? this.ctx.currentTime : 0;
    }

    select(): void {
        this.ensure();
        const t = this.now();
        this.tone({ type: 'square', freq: 740, endFreq: 1180, at: t, duration: 0.08, volume: 0.05, bus: 'sfx' });
        this.tone({ type: 'square', freq: 1180, endFreq: 1560, at: t + 0.07, duration: 0.09, volume: 0.04, bus: 'sfx' });
    }

    jump(): void {
        this.ensure();
        const t = this.now();
        this.tone({ type: 'square', freq: 300, endFreq: 660, at: t, duration: 0.13, volume: 0.07, bus: 'sfx' });
        this.tone({ type: 'sine', freq: 170, endFreq: 300, at: t, duration: 0.1, volume: 0.05, bus: 'sfx' });
    }

    doubleJump(): void {
        this.ensure();
        const t = this.now();
        this.tone({ type: 'square', freq: 520, endFreq: 1040, at: t, duration: 0.12, volume: 0.055, bus: 'sfx' });
        this.tone({ type: 'triangle', freq: 780, endFreq: 1560, at: t + 0.02, duration: 0.1, volume: 0.03, bus: 'sfx' });
    }

    dash(): void {
        this.ensure();
        const t = this.now();
        this.noise({ at: t, duration: 0.18, volume: 0.11, freq: 900, endFreq: 3800, q: 0.8 });
        this.tone({ type: 'sawtooth', freq: 220, endFreq: 70, at: t, duration: 0.2, volume: 0.05, bus: 'sfx' });
    }

    land(): void {
        this.ensure();
        const t = this.now();
        this.noise({ at: t, duration: 0.07, volume: 0.05, freq: 520, type: 'lowpass', q: 0.7 });
        this.tone({ type: 'sine', freq: 120, endFreq: 60, at: t, duration: 0.12, volume: 0.05, bus: 'sfx' });
    }

    orb(index: number): void {
        this.ensure();
        const t = this.now();
        const step = ORB_STEPS[Math.min(index, ORB_STEPS.length - 1)];
        const base = this.freq(660, step);
        this.tone({ type: 'triangle', freq: base, at: t, duration: 0.11, volume: 0.055, bus: 'sfx', wet: 0 });
        this.tone({ type: 'sine', freq: base * 1.5, at: t + 0.05, duration: 0.14, volume: 0.04, bus: 'sfx' });
    }

    hurt(): void {
        this.ensure();
        const t = this.now();
        this.tone({ type: 'square', freq: 190, endFreq: 65, at: t, duration: 0.2, volume: 0.1, bus: 'sfx' });
    }

    wraith(): void {
        this.ensure();
        const t = this.now();
        this.noise({ at: t, duration: 0.5, volume: 0.065, freq: 1500, endFreq: 180, q: 0.5 });
        this.tone({
            type: 'sawtooth',
            freq: 420,
            endFreq: 58,
            at: t,
            duration: 0.7,
            volume: 0.055,
            bus: 'sfx',
            filterFrequency: 1800,
            filterEndFrequency: 200
        });
        this.tone({ type: 'triangle', freq: 92, endFreq: 38, at: t + 0.04, duration: 0.8, volume: 0.04, bus: 'sfx' });
    }

    death(): void {
        this.ensure();
        const t = this.now();
        this.tone({
            type: 'sawtooth',
            freq: 320,
            endFreq: 40,
            at: t,
            duration: 0.75,
            volume: 0.1,
            bus: 'sfx',
            filterFrequency: 1400,
            filterEndFrequency: 180
        });
        this.tone({ type: 'square', freq: 160, endFreq: 30, at: t + 0.04, duration: 0.6, volume: 0.045, bus: 'sfx' });
        this.noise({ at: t, duration: 0.55, volume: 0.06, freq: 1600, endFreq: 120, q: 0.6 });
    }

    win(): void {
        this.ensure();
        const t = this.now();
        const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];

        notes.forEach((freq, i) => {
            this.tone({
                type: 'triangle',
                freq,
                at: t + i * 0.09,
                duration: 0.5,
                volume: 0.06,
                bus: 'sfx',
                wet: 0
            });
        });

        this.tone({ type: 'sine', freq: 130.81, at: t, duration: 1.4, volume: 0.05, attack: 0.2, bus: 'sfx' });
        this.tone({ type: 'sine', freq: 196, at: t + 0.02, duration: 1.4, volume: 0.035, attack: 0.2, bus: 'sfx' });
    }

    // ---------------------------------------------------------------------
    // Music
    // ---------------------------------------------------------------------

    startMusic(): void {
        const ctx = this.ensure();

        if (!ctx || this.musicPlaying) {
            return;
        }

        this.musicPlaying = true;
        this.stepIndex = 0;
        this.nextStepTime = ctx.currentTime + 0.08;

        const now = ctx.currentTime;
        this.musicBus.gain.cancelScheduledValues(now);
        this.musicBus.gain.setValueAtTime(Math.max(0.0001, this.musicBus.gain.value), now);
        this.musicBus.gain.exponentialRampToValueAtTime(0.9, now + 1.4);

        this.musicTimer = window.setInterval(() => this.schedule(), 25);
    }

    stopMusic(fadeSeconds = 0.8): void {
        if (this.musicTimer !== null) {
            window.clearInterval(this.musicTimer);
            this.musicTimer = null;
        }

        this.musicPlaying = false;

        if (!this.ctx) {
            return;
        }

        const now = this.ctx.currentTime;
        this.musicBus.gain.cancelScheduledValues(now);
        this.musicBus.gain.setValueAtTime(Math.max(0.0001, this.musicBus.gain.value), now);
        this.musicBus.gain.exponentialRampToValueAtTime(0.0001, now + fadeSeconds);
    }

    private schedule(): void {
        const ctx = this.ctx;

        if (!ctx || !this.musicPlaying) {
            return;
        }

        if (typeof document !== 'undefined' && document.hidden) {
            this.nextStepTime = ctx.currentTime + 0.1;
            return;
        }

        while (this.nextStepTime < ctx.currentTime + 0.12) {
            this.playStep(this.stepIndex, this.nextStepTime);
            this.stepIndex = (this.stepIndex + 1) % 64;
            this.nextStepTime += STEP_DURATION;
        }
    }

    private playStep(index: number, at: number): void {
        const beat = index % 16;
        const bar = Math.floor(index / 16) % 4;

        if (beat % 4 === 0) {
            this.kick(at);
        }
        if (beat === 4 || beat === 12) {
            this.snare(at);
        }
        if (beat % 2 === 1) {
            this.hat(at);
        }

        if (beat % 2 === 0) {
            const note = BASS_PATTERN[((beat / 2 + bar) | 0) % BASS_PATTERN.length];
            this.bass(at, this.freq(55, note));
        }

        const arpNote = ARP_PATTERN[(beat + bar * 5) % ARP_PATTERN.length];
        this.arp(at, this.freq(220, arpNote), beat);

        if (beat === 0) {
            this.pad(at, this.freq(110, PAD_ROOTS[bar]));
        }
    }

    private kick(at: number): void {
        this.tone({ type: 'sine', freq: 150, endFreq: 42, at, duration: 0.2, volume: 0.13, bus: 'music' });
        this.noise({ at, duration: 0.02, volume: 0.02, freq: 2400, type: 'highpass', bus: 'music' });
    }

    private snare(at: number): void {
        this.noise({ at, duration: 0.11, volume: 0.05, freq: 1900, q: 0.9, bus: 'music' });
        this.tone({ type: 'triangle', freq: 190, endFreq: 120, at, duration: 0.08, volume: 0.025, bus: 'music' });
    }

    private hat(at: number): void {
        this.noise({ at, duration: 0.035, volume: 0.018, freq: 7600, type: 'highpass', q: 0.8, bus: 'music' });
    }

    private bass(at: number, freq: number): void {
        this.tone({ type: 'sawtooth', freq, at, duration: 0.2, volume: 0.06, bus: 'music', filterFrequency: 520, wet: 0.12 });
        this.tone({ type: 'sine', freq: freq / 2, at, duration: 0.22, volume: 0.035, bus: 'music' });
    }

    private arp(at: number, freq: number, beat: number): void {
        const volume = beat % 4 === 0 ? 0.024 : 0.017;
        this.tone({
            type: 'square',
            freq,
            at,
            duration: STEP_DURATION * 1.15,
            volume,
            bus: 'music',
            filterFrequency: 2600,
            wet: 0.72
        });
    }

    private pad(at: number, freq: number): void {
        const chord = [freq, freq * 1.5, freq * 2];
        chord.forEach((f, i) => {
            this.tone({
                type: 'triangle',
                freq: f,
                at,
                duration: 2.5,
                volume: i === 0 ? 0.012 : 0.008,
                attack: 0.45,
                bus: 'music',
                filterFrequency: 900,
                wet: 0.3
            });
        });
    }
}

export const Synth = new SynthEngine();
