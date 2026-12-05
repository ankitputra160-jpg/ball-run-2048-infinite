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

type SfxCategory = "accent" | "streak" | "celebrate" | "react";

interface SfxClip {
  id: string;
  file: string;
  category: SfxCategory;
  voice: boolean;
  gain: number;
}

export const SFX_CATALOG: readonly SfxClip[] = [
  // Short punchy / cartoon / whistle / pop accents
  {
    id: "accent_cartoon_whistle",
    file: "./sfx/accent_cartoon_whistle.mp3",
    category: "accent",
    voice: false,
    gain: 0.88,
  },
  {
    id: "accent_anime_ahh",
    file: "./sfx/accent_anime_ahh.mp3",
    category: "accent",
    voice: false,
    gain: 0.78,
  },
  {
    id: "accent_slap_pop",
    file: "./sfx/accent_slap_pop.mp3",
    category: "accent",
    voice: false,
    gain: 0.82,
  },
  {
    id: "accent_vine_boom",
    file: "./sfx/accent_vine_boom.mp3",
    category: "accent",
    voice: false,
    gain: 0.82,
  },
  {
    id: "accent_huh",
    file: "./sfx/accent_huh.mp3",
    category: "accent",
    voice: true,
    gain: 0.85,
  },
  {
    id: "accent_aayein",
    file: "./sfx/accent_aayein.mp3",
    category: "accent",
    voice: true,
    gain: 0.85,
  },

  // Energetic percussion / fast-beat / hype streaks
  {
    id: "streak_fast_beat",
    file: "./sfx/streak_fast_beat.mp3",
    category: "streak",
    voice: false,
    gain: 0.84,
  },
  {
    id: "streak_gop_rhythm",
    file: "./sfx/streak_gop_rhythm.mp3",
    category: "streak",
    voice: false,
    gain: 0.82,
  },
  {
    id: "streak_tudum_beat",
    file: "./sfx/streak_tudum_beat.mp3",
    category: "streak",
    voice: false,
    gain: 0.86,
  },
  {
    id: "streak_chalo",
    file: "./sfx/streak_chalo.mp3",
    category: "streak",
    voice: true,
    gain: 0.88,
  },
  {
    id: "streak_yoooo_hype",
    file: "./sfx/streak_yoooo_hype.mp3",
    category: "streak",
    voice: true,
    gain: 0.86,
  },

  // Cheerful / celebration / fanfare milestones
  {
    id: "celebrate_anime_wow",
    file: "./sfx/celebrate_anime_wow.mp3",
    category: "celebrate",
    voice: true,
    gain: 0.92,
  },
  {
    id: "celebrate_kids_yay",
    file: "./sfx/celebrate_kids_yay.mp3",
    category: "celebrate",
    voice: true,
    gain: 0.92,
  },
  {
    id: "celebrate_brass_fanfare",
    file: "./sfx/celebrate_brass_fanfare.mp3",
    category: "celebrate",
    voice: false,
    gain: 0.86,
  },

  // Funny / meme / laugh / reaction / fail clips
  {
    id: "react_cat_laugh",
    file: "./sfx/react_cat_laugh.mp3",
    category: "react",
    voice: true,
    gain: 0.88,
  },
  {
    id: "react_funny_laugh",
    file: "./sfx/react_funny_laugh.mp3",
    category: "react",
    voice: true,
    gain: 0.88,
  },
  {
    id: "react_oh_no_laugh",
    file: "./sfx/react_oh_no_laugh.mp3",
    category: "react",
    voice: true,
    gain: 0.88,
  },
  {
    id: "react_ye_kya_hai",
    file: "./sfx/react_ye_kya_hai.mp3",
    category: "react",
    voice: true,
    gain: 0.9,
  },
  {
    id: "react_are_baap_re",
    file: "./sfx/react_are_baap_re.mp3",
    category: "react",
    voice: true,
    gain: 0.9,
  },
  {
    id: "react_cid_meme",
    file: "./sfx/react_cid_meme.mp3",
    category: "react",
    voice: true,
    gain: 0.88,
  },
  {
    id: "react_chappal_scream",
    file: "./sfx/react_chappal_scream.mp3",
    category: "react",
    voice: true,
    gain: 0.86,
  },
  {
    id: "react_chicken_scream",
    file: "./sfx/react_chicken_scream.mp3",
    category: "react",
    voice: true,
    gain: 0.84,
  },
  {
    id: "react_chicken_cluck_scream",
    file: "./sfx/react_chicken_cluck_scream.mp3",
    category: "react",
    voice: true,
    gain: 0.84,
  },
  {
    id: "react_awkward_cricket",
    file: "./sfx/react_awkward_cricket.mp3",
    category: "react",
    voice: false,
    gain: 0.82,
  },
];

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

const BGM_BASE_GAIN = 0.3;
const BGM_DUCK_GAIN = 0.1;

export class GameAudio {
  enabled = true;
  bgmEnabled = true;
  volume = 0.7;
  private context: AudioContext | null = null;
  private master: GainNode | null = null;
  private bgmBus: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private rolling: GainNode | null = null;
  private filter: BiquadFilterNode | null = null;
  private noise: AudioBuffer | null = null;
  private bgmStep = 0;
  private nextBeatTime = 0;
  private lastMergeTime = 0;
  private combo = 0;
  private microSfxTimer = 0;
  private microIndex = 0;

  // Smart SFX manager state
  private buffers = new Map<string, AudioBuffer>();
  private preloadStarted = false;
  private bags = new Map<SfxCategory, SfxClip[]>();
  private lastClipId = new Map<SfxCategory, string>();
  private categoryReadyAt = new Map<SfxCategory, number>();
  private voiceBusyUntil = 0;
  private duckUntil = 0;
  private lastAnySfxAt = 0;

  async enable(enabled: boolean) {
    this.enabled = enabled;
    if (enabled) {
      try {
        this.setup();
        await this.context!.resume();
        void this.preloadSfx();
      } catch {
        this.enabled = false;
      }
    }
    if (this.context && this.master) {
      this.master.gain.setTargetAtTime(
        this.enabled ? this.volume : 0,
        this.context.currentTime,
        0.025,
      );
    }
    return this.enabled;
  }

  setBgm(enabled: boolean) {
    this.bgmEnabled = enabled;
    if (this.context && this.bgmBus) {
      const now = this.context.currentTime;
      const target = enabled
        ? now < this.duckUntil
          ? BGM_DUCK_GAIN
          : BGM_BASE_GAIN
        : 0;
      this.bgmBus.gain.setTargetAtTime(target, now, 0.05);
    }
  }

  setVolume(value: number) {
    this.volume = Math.max(0, Math.min(1, value));
    if (this.master && this.context) {
      this.master.gain.setTargetAtTime(
        this.enabled ? this.volume : 0,
        this.context.currentTime,
        0.03,
      );
    }
  }

  private setup() {
    if (this.context) return;
    const ctx = (this.context = new AudioContext());
    this.master = ctx.createGain();
    this.master.gain.value = this.volume;
    this.master.connect(ctx.destination);

    this.bgmBus = ctx.createGain();
    this.bgmBus.gain.value = this.bgmEnabled ? BGM_BASE_GAIN : 0;
    this.bgmBus.connect(this.master);

    this.sfxBus = ctx.createGain();
    this.sfxBus.gain.value = 0.95;
    this.sfxBus.connect(this.master);

    const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const samples = buffer.getChannelData(0);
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

  private async preloadSfx() {
    if (this.preloadStarted || !this.context) return;
    this.preloadStarted = true;
    const ctx = this.context;
    // Decode in small batches so mobile main thread stays silky-smooth
    const batchSize = 6;
    for (let i = 0; i < SFX_CATALOG.length; i += batchSize) {
      const batch = SFX_CATALOG.slice(i, i + batchSize);
      await Promise.all(
        batch.map(async (clip) => {
          try {
            const response = await fetch(clip.file);
            if (!response.ok) return;
            const data = await response.arrayBuffer();
            const decoded = await ctx.decodeAudioData(data);
            this.buffers.set(clip.id, decoded);
          } catch {
            // Synth fallback remains active if offline asset fails
          }
        }),
      );
    }
  }

  private refillBag(category: SfxCategory): SfxClip[] {
    const items = SFX_CATALOG.filter((c) => c.category === category);
    for (let i = items.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [items[i], items[j]] = [items[j], items[i]];
    }
    const lastId = this.lastClipId.get(category);
    if (items.length > 1 && items[items.length - 1].id === lastId) {
      [items[0], items[items.length - 1]] = [items[items.length - 1], items[0]];
    }
    this.bags.set(category, items);
    return items;
  }

  private nextClip(
    category: SfxCategory,
    allowVoice: boolean,
  ): { clip: SfxClip; buffer: AudioBuffer } | null {
    let bag = this.bags.get(category);
    if (!bag || bag.length === 0) bag = this.refillBag(category);

    // Try up to bag length to find a decoded clip matching voice constraint
    for (let attempt = 0; attempt < 2; attempt++) {
      for (let idx = bag.length - 1; idx >= 0; idx--) {
        const candidate = bag[idx];
        if (candidate.voice && !allowVoice) continue;
        const buf = this.buffers.get(candidate.id);
        if (!buf) continue;
        bag.splice(idx, 1);
        this.lastClipId.set(category, candidate.id);
        return { clip: candidate, buffer: buf };
      }
      if (attempt === 0) {
        bag = this.refillBag(category);
      }
    }
    return null;
  }

  private tryPlayCategory(
    category: SfxCategory,
    minCooldown: number,
    maxCooldown: number,
    force = false,
  ): boolean {
    if (!this.context || !this.sfxBus || !this.enabled) return false;
    const now = this.context.currentTime;
    const readyAt = this.categoryReadyAt.get(category) ?? 0;
    if (!force && now < readyAt) return false;

    const allowVoice = now >= this.voiceBusyUntil;
    const picked = this.nextClip(category, allowVoice);
    if (!picked) return false;

    const { clip, buffer } = picked;
    const source = this.context.createBufferSource();
    source.buffer = buffer;
    const gainNode = this.context.createGain();
    gainNode.gain.value = clip.gain;
    source.connect(gainNode);
    gainNode.connect(this.sfxBus);
    source.start(now);
    source.onended = () => {
      source.disconnect();
      gainNode.disconnect();
    };

    const cooldown =
      minCooldown + Math.random() * Math.max(0, maxCooldown - minCooldown);
    this.categoryReadyAt.set(category, now + cooldown);
    this.lastAnySfxAt = now;

    if (clip.voice) {
      this.voiceBusyUntil = now + buffer.duration + 0.22;
      this.duckUntil = now + buffer.duration;
      if (this.bgmBus && this.bgmEnabled) {
        this.bgmBus.gain.setTargetAtTime(BGM_DUCK_GAIN, now, 0.04);
      }
    }
    return true;
  }

  private scheduleBgmStep(time: number, step: number) {
    if (!this.context || !this.bgmBus || !this.bgmEnabled) return;
    const ctx = this.context;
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
    const now = this.context.currentTime;
    if (now - this.lastAnySfxAt < 0.75) return;

    // Try a short punchy accent clip first, otherwise play crisp pentatonic synth pop
    if (this.tryPlayCategory("accent", 0.9, 1.4)) return;

    const pattern = this.microIndex++ % 4;
    const note = PENTA_CHIMES[(this.microIndex * 2) % PENTA_CHIMES.length];
    if (pattern === 0) {
      this.tone(note, note * 1.02, 0, 0.1, 0.055, "sine");
    } else if (pattern === 1) {
      this.tone(360, 740, 0, 0.075, 0.06, "sine");
    } else if (pattern === 2) {
      this.tone(note, note, 0, 0.075, 0.045, "sine");
      this.tone(note * 1.5, note * 1.5, 0.045, 0.09, 0.035, "sine");
    } else {
      this.tone(420, 620, 0, 0.08, 0.05, "triangle");
    }
  }

  update(speed: number, grounded: boolean, running: boolean, dt = 1 / 60) {
    if (!this.context || !this.rolling || !this.filter) return;
    const now = this.context.currentTime;
    this.rolling.gain.setTargetAtTime(
      running && grounded ? Math.min(0.05, speed * 0.0045) : 0,
      now,
      0.08,
    );
    this.filter.frequency.setTargetAtTime(150 + speed * 32, now, 0.1);

    if (this.bgmBus && this.bgmEnabled && now >= this.duckUntil) {
      this.bgmBus.gain.setTargetAtTime(BGM_BASE_GAIN, now, 0.16);
    }

    if (running && this.enabled && this.context.state === "running") {
      const stepDuration = 0.117;
      if (this.nextBeatTime < now - 0.3) this.nextBeatTime = now + 0.02;
      while (this.nextBeatTime < now + 0.12) {
        this.scheduleBgmStep(this.nextBeatTime, this.bgmStep++);
        this.nextBeatTime += stepDuration;
      }
      this.microSfxTimer += Math.min(dt, 0.1);
      if (this.microSfxTimer >= 0.85) {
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
    const ctx = this.context!;
    const time = ctx.currentTime + offset;
    const osc = ctx.createOscillator();
    const envelope = ctx.createGain();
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
    if (!this.noise) return;
    const ctx = this.context!;
    const source = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    const envelope = ctx.createGain();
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
      this.microSfxTimer = 0;
      if (now - this.lastMergeTime < 2.4) {
        this.combo = Math.min(12, this.combo + 1);
      } else {
        this.combo = 0;
      }
      this.lastMergeTime = now;
      const base = 360 * 2 ** (((rank + this.combo) % 14) / 12);
      // Crisp underlying synth pop
      this.tone(base * 0.75, base * 1.15, 0, 0.08, 0.11, "sine");
      this.tone(base, base * 1.02, 0.02, 0.14, 0.11, "triangle");
      this.tone(base * 1.5, base * 1.52, 0.06, 0.16, 0.07, "sine");

      if (this.combo >= 2 && this.tryPlayCategory("streak", 2.4, 3.6)) return;
      this.tryPlayCategory("accent", 0.85, 1.35);
    } else if (kind === "milestone") {
      this.microSfxTimer = 0;
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
        this.tone(f, f * 1.01, i * 0.06, 0.26, 0.08, "sine"),
      );
      if (!this.tryPlayCategory("celebrate", 3.5, 5.0)) {
        this.tryPlayCategory("streak", 2.0, 3.0);
      }
    } else if (kind === "finish") {
      this.microSfxTimer = 0;
      [523, 659, 784, 1047].forEach((f, i) =>
        this.tone(f, f, i * 0.08, 0.34, 0.09, "triangle"),
      );
      this.tryPlayCategory("celebrate", 2.0, 3.0, true);
    } else if (kind === "checkpoint") {
      this.microSfxTimer = 0;
      [523, 659, 784].forEach((f, i) =>
        this.tone(f, f, i * 0.08, 0.28, 0.08, "triangle"),
      );
      if (!this.tryPlayCategory("celebrate", 4.0, 6.0)) {
        this.tryPlayCategory("streak", 2.2, 3.2);
      }
    } else if (kind === "jump") {
      this.microSfxTimer = 0;
      this.tone(280, 860, 0, 0.22, 0.09, "sine");
      this.burst(0.18, 2100, 0.05);
      if (!this.tryPlayCategory("streak", 2.4, 3.5)) {
        this.tryPlayCategory("accent", 0.85, 1.35);
      }
    } else if (kind === "shield") {
      this.microSfxTimer = 0;
      this.tone(880, 1480, 0, 0.12, 0.09, "sine");
      this.tone(1320, 1760, 0.04, 0.14, 0.06, "triangle");
      if (!this.tryPlayCategory("react", 6.5, 9.0)) {
        this.tryPlayCategory("accent", 0.9, 1.4);
      }
    } else if (kind === "bounce") {
      this.tone(240, 480, 0, 0.09, 0.08, "sine");
      this.tone(480, 190, 0.07, 0.12, 0.07, "triangle");
      if (!this.tryPlayCategory("react", 6.5, 9.0)) {
        this.tryPlayCategory("accent", 0.9, 1.4);
      }
    } else if (kind === "damage") {
      this.tone(180, 55, 0, 0.2, 0.11, "triangle");
      this.burst(0.12, 700, 0.15);
      this.tryPlayCategory("react", 6.0, 8.5);
    } else if (kind === "fall") {
      this.burst(0.55, 1700, 0.18);
      [200, 160, 100].forEach((f, i) =>
        this.tone(f, f * 0.7, i * 0.09, 0.22, 0.065),
      );
      this.tryPlayCategory("react", 3.0, 5.0, true);
    } else if (kind === "land") {
      this.tone(110, 48, 0, 0.12, 0.1, "triangle");
      this.burst(0.08, 500, 0.11);
    } else {
      this.tone(620, 460, 0, 0.07, 0.05);
    }
  }
}
