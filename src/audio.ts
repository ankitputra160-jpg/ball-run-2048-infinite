export type Sound =
  | "merge"
  | "milestone"
  | "shield"
  | "bounce"
  | "damage"
  | "jump"
  | "land"
  | "finish"
  | "fall"
  | "checkpoint"
  | "click";

// Upbeat copyright-free 128 BPM pentatonic groove (C major / A minor arcade feel)
const BGM_BASS = [
  130.81, 0, 130.81, 146.83, 196.0, 0, 196.0, 164.81, 110.0, 0, 110.0, 130.81,
  174.61, 0, 196.0, 164.81,
];
const BGM_LEAD = [
  523.25, 0, 659.25, 783.99, 0, 659.25, 880.0, 783.99, 659.25, 0, 587.33,
  659.25, 783.99, 0, 1046.5, 880.0,
];
const PENTA_CHIMES = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66];

export class GameAudio {
  enabled = true;
  bgmEnabled = true;
  volume = 0.7;
  private context: AudioContext | null = null;
  private master: GainNode | null = null;
  private bgmBus: GainNode | null = null;
  private rolling: GainNode | null = null;
  private filter: BiquadFilterNode | null = null;
  private noise: AudioBuffer | null = null;
  private bgmStep = 0;
  private nextBeatTime = 0;
  private lastMergeTime = 0;
  private combo = 0;
  private microSfxTimer = 0;
  private microIndex = 0;

  async enable(enabled: boolean) {
    this.enabled = enabled;
    if (enabled) {
      try {
        this.setup();
        await this.context!.resume();
      } catch {
        this.enabled = false;
      }
    }
    if (this.context && this.master)
      this.master.gain.setTargetAtTime(
        this.enabled ? this.volume : 0,
        this.context.currentTime,
        0.025,
      );
    return this.enabled;
  }

  setBgm(enabled: boolean) {
    this.bgmEnabled = enabled;
    if (this.context && this.bgmBus) {
      this.bgmBus.gain.setTargetAtTime(
        enabled ? 0.32 : 0,
        this.context.currentTime,
        0.05,
      );
    }
  }

  setVolume(value: number) {
    this.volume = Math.max(0, Math.min(1, value));
    if (this.master && this.context)
      this.master.gain.setTargetAtTime(
        this.enabled ? this.volume : 0,
        this.context.currentTime,
        0.03,
      );
  }

  private setup() {
    if (this.context) return;
    const ctx = (this.context = new AudioContext());
    this.master = ctx.createGain();
    this.master.gain.value = this.volume;
    this.master.connect(ctx.destination);

    this.bgmBus = ctx.createGain();
    this.bgmBus.gain.value = this.bgmEnabled ? 0.32 : 0;
    this.bgmBus.connect(this.master);

    const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate),
      samples = buffer.getChannelData(0);
    let smooth = 0;
    for (let i = 0; i < samples.length; i++) {
      smooth = (smooth + Math.random() * 2 - 1) * 0.48;
      samples[i] = smooth;
    }
    this.noise = buffer;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    this.filter = ctx.createBiquadFilter();
    this.filter.type = "lowpass";
    this.filter.frequency.value = 230;
    this.rolling = ctx.createGain();
    this.rolling.gain.value = 0;
    source.connect(this.filter);
    this.filter.connect(this.rolling);
    this.rolling.connect(this.master);
    source.start();
    this.nextBeatTime = ctx.currentTime + 0.05;
  }

  private scheduleBgmStep(time: number, step: number) {
    if (!this.context || !this.bgmBus || !this.bgmEnabled) return;
    const ctx = this.context;
    // Punchy kick on 0, 4, 8, 12
    if (step % 4 === 0) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(145, time);
      osc.frequency.exponentialRampToValueAtTime(42, time + 0.11);
      g.gain.setValueAtTime(0.32, time);
      g.gain.exponentialRampToValueAtTime(0.0001, time + 0.13);
      osc.connect(g);
      g.connect(this.bgmBus);
      osc.start(time);
      osc.stop(time + 0.14);
    }
    // Crisp off-beat hi-hat on 2, 6, 10, 14
    if (step % 4 === 2 && this.noise) {
      const src = ctx.createBufferSource();
      src.buffer = this.noise;
      const hp = ctx.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.value = 4800;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.11, time);
      g.gain.exponentialRampToValueAtTime(0.0001, time + 0.045);
      src.connect(hp);
      hp.connect(g);
      g.connect(this.bgmBus);
      src.start(time);
      src.stop(time + 0.05);
    }
    // Bouncy synth bass
    const bassFreq = BGM_BASS[step % BGM_BASS.length];
    if (bassFreq > 0) {
      const osc = ctx.createOscillator();
      const lp = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(bassFreq, time);
      lp.type = "lowpass";
      lp.frequency.value = 650;
      g.gain.setValueAtTime(0.0001, time);
      g.gain.linearRampToValueAtTime(0.22, time + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, time + 0.14);
      osc.connect(lp);
      lp.connect(g);
      g.connect(this.bgmBus);
      osc.start(time);
      osc.stop(time + 0.15);
    }
    // Catchy bright arcade pluck lead
    const leadFreq = BGM_LEAD[step % BGM_LEAD.length];
    if (leadFreq > 0) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(leadFreq, time);
      g.gain.setValueAtTime(0.0001, time);
      g.gain.linearRampToValueAtTime(0.11, time + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, time + 0.16);
      osc.connect(g);
      g.connect(this.bgmBus);
      osc.start(time);
      osc.stop(time + 0.17);
    }
  }

  private playMicroSfx() {
    if (!this.enabled || !this.context || this.context.state !== "running")
      return;
    // Play a crisp, viral-style arcade micro-sound ("tin", "tan", "pop", "bling", "boop") every ~0.75s
    const pattern = this.microIndex++ % 5;
    const note = PENTA_CHIMES[(this.microIndex * 2) % PENTA_CHIMES.length];
    if (pattern === 0) {
      // "Tin" bright marimba ping
      this.tone(note, note * 1.02, 0, 0.11, 0.065, "sine");
    } else if (pattern === 1) {
      // "Pop" bubbly arcade pop
      this.tone(360, 740, 0, 0.075, 0.07, "sine");
    } else if (pattern === 2) {
      // "Tan" bouncy woodblock/bell accent
      this.tone(note * 0.75, note * 0.72, 0, 0.09, 0.06, "triangle");
    } else if (pattern === 3) {
      // "Sparkle" twin chime
      this.tone(note, note, 0, 0.08, 0.05, "sine");
      this.tone(note * 1.5, note * 1.5, 0.045, 0.1, 0.04, "sine");
    } else {
      // "Bloop" upward arcade blip
      this.tone(420, 620, 0, 0.085, 0.06, "triangle");
    }
  }

  update(speed: number, grounded: boolean, running: boolean, dt = 1 / 60) {
    if (!this.context || !this.rolling || !this.filter) return;
    const now = this.context.currentTime;
    this.rolling.gain.setTargetAtTime(
      running && grounded ? Math.min(0.055, speed * 0.005) : 0,
      now,
      0.08,
    );
    this.filter.frequency.setTargetAtTime(150 + speed * 32, now, 0.1);

    if (running && this.enabled && this.context.state === "running") {
      // 16th-note step duration at ~128 BPM (~0.117s)
      const stepDuration = 0.117;
      if (this.nextBeatTime < now - 0.3) this.nextBeatTime = now + 0.02;
      while (this.nextBeatTime < now + 0.12) {
        this.scheduleBgmStep(this.nextBeatTime, this.bgmStep++);
        this.nextBeatTime += stepDuration;
      }
      // Guarantee a lively satisfying sound effect every ~0.72 seconds
      this.microSfxTimer += Math.min(dt, 0.1);
      if (this.microSfxTimer >= 0.72) {
        this.microSfxTimer = 0;
        this.playMicroSfx();
      }
    } else {
      this.nextBeatTime = now + 0.05;
    }
  }

  private tone(
    frequency: number,
    endFrequency: number,
    offset: number,
    duration: number,
    gain: number,
    type: OscillatorType = "sine",
  ) {
    const ctx = this.context!,
      time = ctx.currentTime + offset,
      osc = ctx.createOscillator(),
      envelope = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, time);
    osc.frequency.exponentialRampToValueAtTime(
      Math.max(30, endFrequency),
      time + duration,
    );
    envelope.gain.setValueAtTime(0.0001, time);
    envelope.gain.linearRampToValueAtTime(gain, time + 0.008);
    envelope.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    osc.connect(envelope);
    envelope.connect(this.master!);
    osc.start(time);
    osc.stop(time + duration + 0.01);
    osc.onended = () => {
      osc.disconnect();
      envelope.disconnect();
    };
  }

  private burst(duration: number, frequency: number, gain: number) {
    const ctx = this.context!,
      source = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter(),
      envelope = ctx.createGain();
    source.buffer = this.noise;
    filter.type = "lowpass";
    filter.frequency.value = frequency;
    envelope.gain.setValueAtTime(gain, ctx.currentTime);
    envelope.gain.exponentialRampToValueAtTime(
      0.0001,
      ctx.currentTime + duration,
    );
    source.connect(filter);
    filter.connect(envelope);
    envelope.connect(this.master!);
    source.start();
    source.stop(ctx.currentTime + duration);
    source.onended = () => {
      source.disconnect();
      filter.disconnect();
      envelope.disconnect();
    };
  }

  play(kind: Sound, rank = 4) {
    if (!this.enabled || !this.context || this.context.state !== "running")
      return;
    const now = this.context.currentTime;
    if (kind === "merge") {
      // Reset micro-SFX timer so sounds stay rhythmic and never collide
      this.microSfxTimer = 0;
      if (now - this.lastMergeTime < 2.6)
        this.combo = Math.min(12, this.combo + 1);
      else this.combo = 0;
      this.lastMergeTime = now;
      const base = 360 * 2 ** (((rank + this.combo) % 14) / 12);
      // Bubbly pop + sparkling ascending chime
      this.tone(base * 0.75, base * 1.15, 0, 0.09, 0.14, "sine");
      this.tone(base, base * 1.02, 0.02, 0.18, 0.15, "triangle");
      this.tone(base * 1.5, base * 1.52, 0.07, 0.22, 0.1, "sine");
      this.tone(base * 2, base * 2.02, 0.12, 0.24, 0.06, "sine");
    } else if (kind === "milestone") {
      this.microSfxTimer = 0;
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) =>
        this.tone(f, f * 1.01, i * 0.065, 0.34, 0.11, "sine"),
      );
    } else if (kind === "shield") {
      this.microSfxTimer = 0;
      this.tone(880, 1480, 0, 0.14, 0.12, "sine");
      this.tone(1320, 1760, 0.05, 0.16, 0.08, "triangle");
    } else if (kind === "finish" || kind === "checkpoint") {
      this.microSfxTimer = 0;
      [523, 659, 784, 1047]
        .slice(0, kind === "finish" ? 4 : 3)
        .forEach((f, i) => this.tone(f, f, i * 0.09, 0.38, 0.11, "triangle"));
    } else if (kind === "damage") {
      this.tone(180, 55, 0, 0.23, 0.14, "triangle");
      this.burst(0.14, 700, 0.2);
    } else if (kind === "bounce") {
      // Fun elastic boing!
      this.tone(240, 480, 0, 0.1, 0.11, "sine");
      this.tone(480, 190, 0.08, 0.14, 0.09, "triangle");
    } else if (kind === "jump") {
      // Arcade boing + whoosh
      this.tone(280, 860, 0, 0.26, 0.12, "sine");
      this.tone(420, 1040, 0.04, 0.2, 0.06, "triangle");
      this.burst(0.22, 2100, 0.06);
    } else if (kind === "land") {
      this.tone(110, 48, 0, 0.14, 0.12, "triangle");
      this.burst(0.1, 500, 0.14);
    } else if (kind === "fall") {
      this.burst(0.65, 1700, 0.24);
      [200, 160, 100].forEach((f, i) =>
        this.tone(f, f * 0.7, i * 0.1, 0.25, 0.075),
      );
    } else this.tone(620, 460, 0, 0.08, 0.055);
  }
}
