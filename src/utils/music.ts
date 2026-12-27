/**
 * Adaptive procedural Web Audio soundtrack engine for «DEEPLY CONCERNED».
 * Synthesizes two distinct cinematic orchestral-ambient scores offline:
 *  - Peace / Menu ("Diplomatic Horizon"): warm D Dorian strings, cello drone,
 *    sparse felt-piano motifs, distant harmonic bell fifths.
 *  - War ("Frontline Resolve"): tense D minor / Phrygian spiccato string
 *    ostinato, deep war drums (taiko/timpani), muted snare pulse, dark brass
 *    swells, and sustained high-string tension.
 *
 * Works 100% offline in both browser and Electron with zero external files.
 * Smoothly crossfades between states and unlocks automatically on first gesture.
 */

export type MusicMood = 'menu' | 'peace' | 'war';

const NOTE_HZ: Record<string, number> = {
  A1: 55.0,
  Bb1: 58.27,
  C2: 65.41,
  D2: 73.42,
  Eb2: 77.78,
  E2: 82.41,
  F2: 87.31,
  G2: 98.0,
  A2: 110.0,
  Bb2: 116.54,
  C3: 130.81,
  D3: 146.83,
  Eb3: 155.56,
  E3: 164.81,
  F3: 174.61,
  G3: 196.0,
  A3: 220.0,
  Bb3: 233.08,
  C4: 261.63,
  D4: 293.66,
  Eb4: 311.13,
  E4: 329.63,
  F4: 349.23,
  G4: 392.0,
  A4: 440.0,
  Bb4: 466.16,
  C5: 523.25,
  D5: 587.33,
  E5: 659.25,
  F5: 698.46,
  G5: 783.99,
  A5: 880.0,
};

// --- Peace / Menu progressions (D Dorian / D Minor-7, warm & contemplative) ---
interface ChordDef {
  bass: string;
  pad: string[];
  melody: string[];
}

const PEACE_CHORDS: ChordDef[] = [
  { bass: 'D2', pad: ['D3', 'A3', 'E4', 'F4'], melody: ['A4', 'D5', 'E5', 'F4', 'A4'] },
  { bass: 'Bb1', pad: ['Bb2', 'F3', 'D4', 'A4'], melody: ['D5', 'A4', 'F4', 'C5', 'D5'] },
  { bass: 'C2', pad: ['C3', 'G3', 'D4', 'E4'], melody: ['G4', 'E4', 'D5', 'C5', 'G4'] },
  { bass: 'A1', pad: ['A2', 'E3', 'A3', 'D4'], melody: ['E4', 'A4', 'D5', 'C5', 'E4'] },
];

const PEACE_CHORDS_ALT: ChordDef[] = [
  { bass: 'D2', pad: ['D3', 'A3', 'F4', 'C5'], melody: ['F4', 'A4', 'C5', 'D5'] },
  { bass: 'G2', pad: ['G2', 'D3', 'Bb3', 'F4'], melody: ['Bb3', 'D4', 'F4', 'A4'] },
  { bass: 'C2', pad: ['C3', 'G3', 'E4', 'A4'], melody: ['G4', 'C5', 'E5', 'D5'] },
  { bass: 'A1', pad: ['A2', 'E3', 'G3', 'C4'], melody: ['E4', 'G4', 'A4', 'D4'] },
];

// --- War progressions (D Minor / Phrygian tension, urgent & resolute) ---
interface WarBarDef {
  bass: string;
  ostinato: string[]; // 8 eighth-notes per bar
  brass: string[];
  tensionTop: string;
}

const WAR_BARS: WarBarDef[] = [
  {
    bass: 'D2',
    ostinato: ['D2', 'D2', 'F2', 'D2', 'E2', 'D2', 'C2', 'D2'],
    brass: ['D3', 'A3', 'D4'],
    tensionTop: 'A4',
  },
  {
    bass: 'Bb1',
    ostinato: ['Bb1', 'Bb1', 'D2', 'Bb1', 'F2', 'Bb1', 'D2', 'C2'],
    brass: ['Bb2', 'F3', 'Bb3'],
    tensionTop: 'Bb4',
  },
  {
    bass: 'G2',
    ostinato: ['G2', 'G2', 'Bb2', 'G2', 'A2', 'G2', 'F2', 'E2'],
    brass: ['G2', 'D3', 'Bb3'],
    tensionTop: 'A4',
  },
  {
    bass: 'A1',
    ostinato: ['A1', 'A1', 'Eb2', 'D2', 'A1', 'C2', 'E2', 'D2'],
    brass: ['A2', 'E3', 'A3'],
    tensionTop: 'F4',
  },
];

function createHallImpulse(ctx: AudioContext, durationSec = 2.8, decay = 2.6): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const length = Math.floor(sampleRate * durationSec);
  const impulse = ctx.createBuffer(2, length, sampleRate);

  for (let ch = 0; ch < 2; ch++) {
    const data = impulse.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < length; i++) {
      const t = i / length;
      const env = Math.pow(1 - t, decay);
      // One-pole low-pass filtered noise for warm dark hall tail
      const raw = Math.random() * 2 - 1;
      lp = lp * 0.72 + raw * 0.28;
      // Subtle early-reflection lift
      const preDelay = i < sampleRate * 0.018 ? i / (sampleRate * 0.018) : 1;
      data[i] = lp * env * preDelay * 0.7;
    }
  }
  return impulse;
}

function createNoiseBuffer(ctx: AudioContext, durationSec = 1.0): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * durationSec);
  const buf = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return buf;
}

class AdaptiveMusicEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private peaceBus: GainNode | null = null;
  private warBus: GainNode | null = null;
  private peaceReverbSend: GainNode | null = null;
  private warReverbSend: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private schedulerTimer: number | null = null;
  private enabled = true;
  private volume = 0.42; // 0..1
  private mood: MusicMood = 'menu';
  private initialized = false;
  private unlockBound = false;

  // Musical clock counters
  private peaceBar = 0;
  private peaceNextBarTime = 0;
  private warEighth = 0;
  private warNextEighthTime = 0;

  private bindUnlockListeners(): void {
    if (this.unlockBound || typeof window === 'undefined') return;
    this.unlockBound = true;
    const onGesture = () => {
      if (!this.enabled) return;
      this.ensureStarted();
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      if (this.ctx && this.ctx.state === 'running') {
        window.removeEventListener('pointerdown', onGesture, true);
        window.removeEventListener('keydown', onGesture, true);
        this.unlockBound = false;
      }
    };
    window.addEventListener('pointerdown', onGesture, true);
    window.addEventListener('keydown', onGesture, true);
  }

  public setState(params: { enabled: boolean; volume: number; mood: MusicMood }): void {
    const prevEnabled = this.enabled;
    const prevMood = this.mood;
    this.enabled = params.enabled;
    this.volume = Math.max(0, Math.min(1, params.volume));
    this.mood = params.mood;

    if (!this.enabled) {
      if (this.masterGain && this.ctx) {
        const now = this.ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setTargetAtTime(0, now, 0.22);
      }
      return;
    }

    if (!this.initialized) {
      this.ensureStarted();
      this.bindUnlockListeners();
    } else if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
      this.bindUnlockListeners();
    }

    if (this.masterGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(this.computeTargetMasterGain(), now, prevEnabled ? 0.15 : 0.45);
    }

    if (prevMood !== this.mood || !prevEnabled) {
      this.applyMoodMix();
    }
  }

  private computeTargetMasterGain(): number {
    // Menu is slightly quieter and more spacious than active gameplay
    const moodTrim = this.mood === 'menu' ? 0.72 : 1.0;
    return this.enabled ? this.volume * 0.52 * moodTrim : 0;
  }

  private ensureStarted(): void {
    if (this.initialized || typeof window === 'undefined') return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    try {
      this.ctx = new AudioCtx();
    } catch {
      return;
    }

    const ctx = this.ctx;

    // Master dynamics glue & warmth filter
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -16;
    compressor.knee.value = 18;
    compressor.ratio.value = 3.2;
    compressor.attack.value = 0.02;
    compressor.release.value = 0.28;

    const masterFilter = ctx.createBiquadFilter();
    masterFilter.type = 'lowpass';
    masterFilter.frequency.value = 5200;
    masterFilter.Q.value = 0.6;

    this.masterGain = ctx.createGain();
    this.masterGain.gain.value = 0.0001;

    compressor.connect(masterFilter);
    masterFilter.connect(this.masterGain);
    this.masterGain.connect(ctx.destination);

    // Shared stereo concert-hall convolution reverb
    const convolver = ctx.createConvolver();
    convolver.buffer = createHallImpulse(ctx, 2.8, 2.7);
    const reverbReturn = ctx.createGain();
    reverbReturn.gain.value = 0.55;
    convolver.connect(reverbReturn);
    reverbReturn.connect(compressor);

    // Peace & War crossfade buses
    this.peaceBus = ctx.createGain();
    this.peaceBus.gain.value = this.mood === 'war' ? 0.0 : 1.0;
    this.peaceBus.connect(compressor);

    this.peaceReverbSend = ctx.createGain();
    this.peaceReverbSend.gain.value = 0.68;
    this.peaceBus.connect(this.peaceReverbSend);
    this.peaceReverbSend.connect(convolver);

    this.warBus = ctx.createGain();
    this.warBus.gain.value = this.mood === 'war' ? 1.0 : 0.0;
    this.warBus.connect(compressor);

    this.warReverbSend = ctx.createGain();
    this.warReverbSend.gain.value = 0.42;
    this.warBus.connect(this.warReverbSend);
    this.warReverbSend.connect(convolver);

    this.noiseBuffer = createNoiseBuffer(ctx, 1.2);

    const now = ctx.currentTime;
    this.peaceNextBarTime = now + 0.15;
    this.warNextEighthTime = now + 0.15;

    this.masterGain.gain.setTargetAtTime(this.computeTargetMasterGain(), now, 0.55);
    this.applyMoodMix();

    this.schedulerTimer = window.setInterval(() => this.tickScheduler(), 120);
    this.initialized = true;
  }

  private applyMoodMix(): void {
    if (!this.ctx || !this.peaceBus || !this.warBus) return;
    const now = this.ctx.currentTime;
    const isWar = this.mood === 'war';

    this.peaceBus.gain.cancelScheduledValues(now);
    this.warBus.gain.cancelScheduledValues(now);

    if (isWar) {
      // Crossfade into wartime score
      this.peaceBus.gain.setTargetAtTime(0.0, now, 0.9);
      this.warBus.gain.setTargetAtTime(1.0, now, 0.85);
    } else {
      // Smoothly resolve back to calm diplomatic score
      this.warBus.gain.setTargetAtTime(0.0, now, 1.15);
      this.peaceBus.gain.setTargetAtTime(1.0, now, 1.1);
    }

    if (this.masterGain) {
      this.masterGain.gain.setTargetAtTime(this.computeTargetMasterGain(), now, 0.45);
    }
  }

  private tickScheduler(): void {
    if (!this.ctx || !this.enabled || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const lookAhead = 0.45;

    // Prevent clock drift if tab was backgrounded
    if (this.peaceNextBarTime < now - 0.5) this.peaceNextBarTime = now + 0.08;
    if (this.warNextEighthTime < now - 0.5) this.warNextEighthTime = now + 0.08;

    // Keep peace clock ticking while peace/menu is audible
    if (this.mood !== 'war' || (this.peaceBus && this.peaceBus.gain.value > 0.02)) {
      const peaceBarSec = (60 / 68) * 4; // 68 BPM, ~3.53s per bar
      while (this.peaceNextBarTime < now + lookAhead) {
        this.schedulePeaceBar(this.peaceNextBarTime, peaceBarSec);
        this.peaceNextBarTime += peaceBarSec;
        this.peaceBar += 1;
      }
    } else {
      this.peaceNextBarTime = now + 0.1;
    }

    // Keep war clock ticking while war is audible
    if (this.mood === 'war' || (this.warBus && this.warBus.gain.value > 0.02)) {
      const warEighthSec = 60 / 92 / 2; // 92 BPM, ~0.326s per eighth-note
      while (this.warNextEighthTime < now + lookAhead) {
        this.scheduleWarEighth(this.warNextEighthTime, warEighthSec);
        this.warNextEighthTime += warEighthSec;
        this.warEighth += 1;
      }
    } else {
      this.warNextEighthTime = now + 0.1;
    }
  }

  // =========================================================================
  // PEACETIME / MENU SCORE ("Diplomatic Horizon")
  // =========================================================================
  private schedulePeaceBar(startTime: number, barSec: number): void {
    if (!this.ctx || !this.peaceBus) return;

    const cycle = Math.floor(this.peaceBar / 4);
    const barInCycle = this.peaceBar % 4;
    const isAlt = cycle % 2 === 1;
    const chord = (isAlt ? PEACE_CHORDS_ALT : PEACE_CHORDS)[barInCycle];

    // Alternate chords held every bar; cello bass swells gently across each bar
    this.playWarmPad(chord.pad, startTime, barSec * 1.18, this.mood === 'menu' ? 0.085 : 0.105);
    this.playCelloDrone(chord.bass, startTime, barSec * 1.08, this.mood === 'menu' ? 0.11 : 0.14);

    // Sparse felt-piano motif (quieter & rarer in menu)
    const motifDensity = this.mood === 'menu' ? 0.55 : 0.85;
    if (Math.random() < motifDensity) {
      const beatSec = barSec / 4;
      const firstBeat = Math.random() < 0.5 ? 0 : 0.5;
      const note1 = chord.melody[Math.floor(Math.random() * chord.melody.length)];
      this.playFeltPiano(note1, startTime + firstBeat * beatSec, 1.9 + Math.random() * 0.8, 0.095);

      if (Math.random() < 0.72) {
        const secondBeat = 1.5 + (Math.random() < 0.5 ? 0 : 0.5);
        const note2 = chord.melody[Math.floor(Math.random() * chord.melody.length)];
        this.playFeltPiano(note2, startTime + secondBeat * beatSec, 1.7 + Math.random() * 0.9, 0.08);
      }

      if (this.mood === 'peace' && Math.random() < 0.52) {
        const thirdBeat = 3.0;
        const note3 = chord.melody[Math.floor(Math.random() * chord.melody.length)];
        this.playFeltPiano(note3, startTime + thirdBeat * beatSec, 2.2, 0.068);
      }
    }

    // Subtle distant harmonic bell on phrase downbeats
    if (barInCycle === 0) {
      this.playGlassBell(chord.pad[chord.pad.length - 1], startTime + 0.05, barSec * 1.4, 0.032);
    }
  }

  private playWarmPad(notes: string[], time: number, dur: number, peakGain: number): void {
    const ctx = this.ctx!;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420, time);
    filter.frequency.linearRampToValueAtTime(760, time + dur * 0.45);
    filter.frequency.linearRampToValueAtTime(380, time + dur);
    filter.Q.value = 0.7;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(peakGain, time + dur * 0.34);
    env.gain.setValueAtTime(peakGain * 0.92, time + dur * 0.72);
    env.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    filter.connect(env);
    env.connect(this.peaceBus!);

    notes.forEach((n, idx) => {
      const hz = NOTE_HZ[n];
      if (!hz) return;
      // Dual detuned voices for lush ensemble chorus
      const oscA = ctx.createOscillator();
      const oscB = ctx.createOscillator();
      oscA.type = idx % 2 === 0 ? 'triangle' : 'sine';
      oscB.type = 'sawtooth';
      oscA.frequency.setValueAtTime(hz, time);
      oscB.frequency.setValueAtTime(hz, time);
      oscA.detune.value = (idx % 2 === 0 ? -1 : 1) * 4.5;
      oscB.detune.value = (idx % 2 === 0 ? 1 : -1) * 6.5;

      const voiceGainA = ctx.createGain();
      voiceGainA.gain.value = 0.24 / notes.length;
      const voiceGainB = ctx.createGain();
      voiceGainB.gain.value = 0.09 / notes.length;

      oscA.connect(voiceGainA);
      oscB.connect(voiceGainB);
      voiceGainA.connect(filter);
      voiceGainB.connect(filter);

      oscA.start(time);
      oscB.start(time);
      oscA.stop(time + dur + 0.05);
      oscB.stop(time + dur + 0.05);
    });
  }

  private playCelloDrone(note: string, time: number, dur: number, peakGain: number): void {
    const ctx = this.ctx!;
    const hz = NOTE_HZ[note];
    if (!hz) return;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(160, time);
    filter.frequency.linearRampToValueAtTime(290, time + dur * 0.45);
    filter.frequency.linearRampToValueAtTime(140, time + dur);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(peakGain, time + dur * 0.28);
    env.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    const oscSub = ctx.createOscillator();
    oscSub.type = 'sine';
    oscSub.frequency.setValueAtTime(hz, time);

    const oscBody = ctx.createOscillator();
    oscBody.type = 'sawtooth';
    oscBody.frequency.setValueAtTime(hz, time);
    oscBody.detune.value = 2;
    const bodyGain = ctx.createGain();
    bodyGain.gain.value = 0.32;

    oscSub.connect(filter);
    oscBody.connect(bodyGain);
    bodyGain.connect(filter);
    filter.connect(env);
    env.connect(this.peaceBus!);

    oscSub.start(time);
    oscBody.start(time);
    oscSub.stop(time + dur + 0.05);
    oscBody.stop(time + dur + 0.05);
  }

  private playFeltPiano(note: string, time: number, dur: number, peakGain: number): void {
    const ctx = this.ctx!;
    const hz = NOTE_HZ[note];
    if (!hz) return;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(2200, hz * 5.2), time);
    filter.frequency.exponentialRampToValueAtTime(Math.max(320, hz * 1.4), time + dur * 0.75);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(peakGain, time + 0.018);
    env.gain.exponentialRampToValueAtTime(peakGain * 0.34, time + 0.28);
    env.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(hz, time);

    const overtone = ctx.createOscillator();
    overtone.type = 'sine';
    overtone.frequency.setValueAtTime(hz * 2, time);
    const overGain = ctx.createGain();
    overGain.gain.value = 0.22;

    osc.connect(filter);
    overtone.connect(overGain);
    overGain.connect(filter);
    filter.connect(env);
    env.connect(this.peaceBus!);

    osc.start(time);
    overtone.start(time);
    osc.stop(time + dur + 0.05);
    overtone.stop(time + dur + 0.05);
  }

  private playGlassBell(note: string, time: number, dur: number, peakGain: number): void {
    const ctx = this.ctx!;
    const hz = NOTE_HZ[note];
    if (!hz) return;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(peakGain, time + 0.08);
    env.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(hz, time);

    const fifth = ctx.createOscillator();
    fifth.type = 'sine';
    fifth.frequency.setValueAtTime(hz * 1.498, time);
    const fGain = ctx.createGain();
    fGain.gain.value = 0.28;

    osc.connect(env);
    fifth.connect(fGain);
    fGain.connect(env);
    env.connect(this.peaceBus!);

    osc.start(time);
    fifth.start(time);
    osc.stop(time + dur + 0.05);
    fifth.stop(time + dur + 0.05);
  }

  // =========================================================================
  // WARTIME SCORE ("Frontline Resolve")
  // =========================================================================
  private scheduleWarEighth(time: number, eighthSec: number): void {
    if (!this.ctx || !this.warBus) return;

    const barIndex = Math.floor(this.warEighth / 8);
    const step = this.warEighth % 8;
    const barInPhrase = barIndex % 4;
    const phraseIndex = Math.floor(barIndex / 4);
    const bar = WAR_BARS[barInPhrase];

    // 1. Driving spiccato low-string ostinato on every eighth note
    const isAccent = step === 0 || step === 3 || step === 6;
    const ostNote = bar.ostinato[step];
    this.playSpiccatoString(ostNote, time, eighthSec * 0.92, isAccent ? 0.145 : 0.095);

    // 2. Heavy cinematic war drums (taiko / timpani)
    if (step === 0) {
      this.playWarDrum(time, barInPhrase % 2 === 0 ? 0.26 : 0.21, 96, 38);
    } else if (step === 3 && phraseIndex % 2 === 0) {
      this.playWarDrum(time, 0.15, 84, 42);
    } else if (step === 6) {
      this.playWarDrum(time, 0.175, 112, 46);
    } else if (step === 7 && barInPhrase === 3) {
      // Pickup drum fill into next phrase
      this.playWarDrum(time, 0.13, 125, 52);
    }

    // 3. Muted military snare / tactical rim pulse
    if (step === 2 || step === 6 || (step === 7 && barInPhrase >= 2)) {
      this.playTacticalSnare(time, step === 7 ? 0.048 : 0.036);
    }

    // 4. Bar-downbeat brass swell & tense high string pedal
    if (step === 0) {
      const barDur = eighthSec * 8;
      // Brass horn enters strong on bars 0 and 2, softer tension sustain on 1 and 3
      if (barInPhrase === 0 || barInPhrase === 2) {
        this.playDarkBrassSwell(bar.brass, time, barDur * 1.45, 0.11);
      }
      this.playTensionString(bar.tensionTop, time, barDur * 1.12, 0.034);
    }
  }

  private playSpiccatoString(note: string, time: number, dur: number, peakGain: number): void {
    const ctx = this.ctx!;
    const hz = NOTE_HZ[note];
    if (!hz) return;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(980, time);
    filter.frequency.exponentialRampToValueAtTime(240, time + dur);
    filter.Q.value = 1.6;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(peakGain, time + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    const oscA = ctx.createOscillator();
    oscA.type = 'sawtooth';
    oscA.frequency.setValueAtTime(hz, time);

    const oscB = ctx.createOscillator();
    oscB.type = 'triangle';
    oscB.frequency.setValueAtTime(hz * 2, time);
    oscB.detune.value = -4;
    const gB = ctx.createGain();
    gB.gain.value = 0.25;

    oscA.connect(filter);
    oscB.connect(gB);
    gB.connect(filter);
    filter.connect(env);
    env.connect(this.warBus!);

    oscA.start(time);
    oscB.start(time);
    oscA.stop(time + dur + 0.03);
    oscB.stop(time + dur + 0.03);
  }

  private playWarDrum(time: number, peakGain: number, startHz: number, endHz: number): void {
    const ctx = this.ctx!;
    const dur = 0.56;

    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(startHz, time);
    osc.frequency.exponentialRampToValueAtTime(endHz, time + 0.16);

    const bodyEnv = ctx.createGain();
    bodyEnv.gain.setValueAtTime(0.0001, time);
    bodyEnv.gain.linearRampToValueAtTime(peakGain, time + 0.008);
    bodyEnv.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 260;

    osc.connect(lp);
    lp.connect(bodyEnv);
    bodyEnv.connect(this.warBus!);
    osc.start(time);
    osc.stop(time + dur + 0.05);

    // Filtered skin attack thump
    if (this.noiseBuffer) {
      const noise = ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 175;
      bp.Q.value = 1.2;

      const nEnv = ctx.createGain();
      nEnv.gain.setValueAtTime(0.0001, time);
      nEnv.gain.linearRampToValueAtTime(peakGain * 0.52, time + 0.005);
      nEnv.gain.exponentialRampToValueAtTime(0.0001, time + 0.18);

      noise.connect(bp);
      bp.connect(nEnv);
      nEnv.connect(this.warBus!);
      noise.start(time);
      noise.stop(time + 0.22);
    }
  }

  private playTacticalSnare(time: number, peakGain: number): void {
    if (!this.noiseBuffer) return;
    const ctx = this.ctx!;
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1650;
    bp.Q.value = 1.8;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(peakGain, time + 0.004);
    env.gain.exponentialRampToValueAtTime(0.0001, time + 0.095);

    noise.connect(bp);
    bp.connect(env);
    env.connect(this.warBus!);
    noise.start(time);
    noise.stop(time + 0.12);
  }

  private playDarkBrassSwell(notes: string[], time: number, dur: number, peakGain: number): void {
    const ctx = this.ctx!;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(240, time);
    filter.frequency.linearRampToValueAtTime(1020, time + dur * 0.42);
    filter.frequency.exponentialRampToValueAtTime(290, time + dur);
    filter.Q.value = 1.1;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(peakGain, time + dur * 0.36);
    env.gain.setValueAtTime(peakGain * 0.85, time + dur * 0.68);
    env.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    filter.connect(env);
    env.connect(this.warBus!);

    notes.forEach((n, idx) => {
      const hz = NOTE_HZ[n];
      if (!hz) return;
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(hz, time);
      osc.detune.value = (idx - 1) * 5;
      const g = ctx.createGain();
      g.gain.value = 0.28 / notes.length;
      osc.connect(g);
      g.connect(filter);
      osc.start(time);
      osc.stop(time + dur + 0.05);
    });
  }

  private playTensionString(note: string, time: number, dur: number, peakGain: number): void {
    const ctx = this.ctx!;
    const hz = NOTE_HZ[note];
    if (!hz) return;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = hz * 1.4;
    filter.Q.value = 1.5;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(peakGain, time + dur * 0.4);
    env.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(hz, time);
    osc.detune.value = 3;

    // Gentle bow tremolo LFO
    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 5.5;
    const lfoDepth = ctx.createGain();
    lfoDepth.gain.value = peakGain * 0.22;
    lfo.connect(lfoDepth);
    lfoDepth.connect(env.gain);

    osc.connect(filter);
    filter.connect(env);
    env.connect(this.warBus!);

    osc.start(time);
    lfo.start(time);
    osc.stop(time + dur + 0.05);
    lfo.stop(time + dur + 0.05);
  }
}

export const musicEngine = new AdaptiveMusicEngine();
