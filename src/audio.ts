export type Sound =
  | "merge"
  | "milestone"
  | "shield"
  | "bounce"
  | "damage"
  | "glass_break"
  | "jump"
  | "land"
  | "finish"
  | "fall"
  | "checkpoint"
  | "click";
export type AudioChannel = "core" | "meme" | "bgm";
export interface CustomMusicTrack {
  id: string;
  name: string;
  blob: Blob;
}

export const CORE_SFX_FILES = [
  "merge_pop_1",
  "merge_pop_2",
  "merge_pop_3",
  "merge_pop_4",
  "merge_pop_5",
  "merge_pop_6",
  "merge_pop_7",
  "merge_pop_8",
  "wrong_ball_tok",
  "spike_hit",
  "water_splash",
  "jump_boing",
  "land_thump",
  "checkpoint_ding",
  "level_complete",
] as const;

type SfxCategory = "accent" | "streak" | "celebrate" | "react";

interface SfxClip {
  id: string;
  file: string;
  category: SfxCategory;
  voice: boolean;
  gain: number;
}

export const SFX_CATALOG: readonly SfxClip[] = [
  // Short punchy / cartoon / whistle / pop accents (subtle highlights)
  {
    id: "accent_cartoon_whistle",
    file: "./sfx/accent_cartoon_whistle.mp3",
    category: "accent",
    voice: false,
    gain: 0.36,
  },
  {
    id: "accent_anime_ahh",
    file: "./sfx/accent_anime_ahh.mp3",
    category: "accent",
    voice: false,
    gain: 0.34,
  },
  {
    id: "accent_slap_pop",
    file: "./sfx/accent_slap_pop.mp3",
    category: "accent",
    voice: false,
    gain: 0.35,
  },
  {
    id: "accent_vine_boom",
    file: "./sfx/accent_vine_boom.mp3",
    category: "accent",
    voice: false,
    gain: 0.35,
  },
  {
    id: "accent_huh",
    file: "./sfx/accent_huh.mp3",
    category: "accent",
    voice: true,
    gain: 0.38,
  },
  {
    id: "accent_aayein",
    file: "./sfx/accent_aayein.mp3",
    category: "accent",
    voice: true,
    gain: 0.38,
  },

  // Energetic percussion / fast-beat / hype streaks
  {
    id: "streak_fast_beat",
    file: "./sfx/streak_fast_beat.mp3",
    category: "streak",
    voice: false,
    gain: 0.36,
  },
  {
    id: "streak_gop_rhythm",
    file: "./sfx/streak_gop_rhythm.mp3",
    category: "streak",
    voice: false,
    gain: 0.35,
  },
  {
    id: "streak_tudum_beat",
    file: "./sfx/streak_tudum_beat.mp3",
    category: "streak",
    voice: false,
    gain: 0.36,
  },
  {
    id: "streak_chalo",
    file: "./sfx/streak_chalo.mp3",
    category: "streak",
    voice: true,
    gain: 0.38,
  },
  {
    id: "streak_yoooo_hype",
    file: "./sfx/streak_yoooo_hype.mp3",
    category: "streak",
    voice: true,
    gain: 0.36,
  },

  // Cheerful / celebration / fanfare milestones
  {
    id: "celebrate_anime_wow",
    file: "./sfx/celebrate_anime_wow.mp3",
    category: "celebrate",
    voice: true,
    gain: 0.4,
  },
  {
    id: "celebrate_kids_yay",
    file: "./sfx/celebrate_kids_yay.mp3",
    category: "celebrate",
    voice: true,
    gain: 0.4,
  },
  {
    id: "celebrate_brass_fanfare",
    file: "./sfx/celebrate_brass_fanfare.mp3",
    category: "celebrate",
    voice: false,
    gain: 0.38,
  },

  // Funny / meme / laugh / reaction / fail clips
  {
    id: "react_cat_laugh",
    file: "./sfx/react_cat_laugh.mp3",
    category: "react",
    voice: true,
    gain: 0.38,
  },
  {
    id: "react_funny_laugh",
    file: "./sfx/react_funny_laugh.mp3",
    category: "react",
    voice: true,
    gain: 0.38,
  },
  {
    id: "react_oh_no_laugh",
    file: "./sfx/react_oh_no_laugh.mp3",
    category: "react",
    voice: true,
    gain: 0.38,
  },
  {
    id: "react_ye_kya_hai",
    file: "./sfx/react_ye_kya_hai.mp3",
    category: "react",
    voice: true,
    gain: 0.38,
  },
  {
    id: "react_are_baap_re",
    file: "./sfx/react_are_baap_re.mp3",
    category: "react",
    voice: true,
    gain: 0.38,
  },
  {
    id: "react_cid_meme",
    file: "./sfx/react_cid_meme.mp3",
    category: "react",
    voice: true,
    gain: 0.38,
  },
  {
    id: "react_chappal_scream",
    file: "./sfx/react_chappal_scream.mp3",
    category: "react",
    voice: true,
    gain: 0.36,
  },
  {
    id: "react_chicken_scream",
    file: "./sfx/react_chicken_scream.mp3",
    category: "react",
    voice: true,
    gain: 0.36,
  },
  {
    id: "react_chicken_cluck_scream",
    file: "./sfx/react_chicken_cluck_scream.mp3",
    category: "react",
    voice: true,
    gain: 0.36,
  },
  {
    id: "react_awkward_cricket",
    file: "./sfx/react_awkward_cricket.mp3",
    category: "react",
    voice: false,
    gain: 0.34,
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

const BGM_BASE_GAIN = 0.44;
const BGM_DUCK_GAIN = 0.24;

export class GameAudio {
  enabled = true;
  bgmEnabled = true;
  volume = 0.7;
  coreVolume = 0.85;
  memeVolume = 0.7;
  bgmVolume = 0.55;
  private context: AudioContext | null = null;
  private master: GainNode | null = null;
  private bgmBus: GainNode | null = null;
  private coreBus: GainNode | null = null;
  private memeBus: GainNode | null = null;
  private rolling: GainNode | null = null;
  private filter: BiquadFilterNode | null = null;
  private noise: AudioBuffer | null = null;
  private bgmStep = 0;
  private nextBeatTime = 0;
  private lastMergeTime = 0;
  private combo = 0;
  private customTracks: CustomMusicTrack[] = [];
  private customIndex = 0;
  private customSource: AudioBufferSourceNode | null = null;
  private customToken = 0;
  private readonly customBuffers = new Map<string, AudioBuffer>();

  // Decoded AudioBuffer caches
  private coreBuffers = new Map<string, AudioBuffer>();
  private memeBuffers = new Map<string, AudioBuffer>();
  private preloadStarted = false;
  private bags = new Map<SfxCategory, SfxClip[]>();
  private lastClipId = new Map<SfxCategory, string>();
  private categoryReadyAt = new Map<SfxCategory, number>();
  private voiceBusyUntil = 0;
  private duckUntil = 0;

  async enable(enabled: boolean) {
    this.enabled = enabled;
    if (enabled) {
      try {
        this.setup();
        await this.context!.resume();
        void this.preloadAllSfx();
        void this.restartCustomMusic();
      } catch {
        this.enabled = false;
      }
    } else {
      this.stopCustomMusic();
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

  private bgmTarget(ducked = false): number {
    if (!this.bgmEnabled) return 0;
    return this.bgmVolume * (ducked ? BGM_DUCK_GAIN : BGM_BASE_GAIN);
  }

  setBgm(enabled: boolean) {
    this.bgmEnabled = enabled;
    if (this.context && this.bgmBus) {
      const now = this.context.currentTime;
      this.bgmBus.gain.setTargetAtTime(
        this.bgmTarget(now < this.duckUntil),
        now,
        0.05,
      );
    }
    if (enabled) void this.restartCustomMusic();
    else this.stopCustomMusic();
  }

  setChannelVolume(channel: AudioChannel, value: number) {
    const gain = Math.max(0, Math.min(1, value));
    if (channel === "core") this.coreVolume = gain;
    else if (channel === "meme") this.memeVolume = gain;
    else this.bgmVolume = gain;
    if (!this.context) return;
    const now = this.context.currentTime;
    if (channel === "core" && this.coreBus)
      this.coreBus.gain.setTargetAtTime(gain, now, 0.03);
    else if (channel === "meme" && this.memeBus)
      this.memeBus.gain.setTargetAtTime(gain, now, 0.03);
    else if (channel === "bgm" && this.bgmBus)
      this.bgmBus.gain.setTargetAtTime(
        this.bgmTarget(now < this.duckUntil),
        now,
        0.05,
      );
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

  get customTrackCount() {
    return this.customTracks.length;
  }

  setCustomTracks(tracks: CustomMusicTrack[]) {
    this.customTracks = tracks.slice();
    this.customIndex = 0;
    this.stopCustomMusic();
    const live = new Set(tracks.map((track) => track.id));
    for (const id of this.customBuffers.keys())
      if (!live.has(id)) this.customBuffers.delete(id);
    if (this.enabled && this.bgmEnabled) void this.restartCustomMusic();
  }

  private async loadCustomBuffer(track: CustomMusicTrack) {
    if (!this.context) return null;
    const cached = this.customBuffers.get(track.id);
    if (cached) return cached;
    try {
      const buffer = await this.context.decodeAudioData(
        await track.blob.arrayBuffer(),
      );
      this.customBuffers.set(track.id, buffer);
      return buffer;
    } catch {
      return null;
    }
  }

  private stopCustomMusic() {
    this.customToken++;
    if (this.customSource) {
      this.customSource.onended = null;
      try {
        this.customSource.stop();
      } catch {
        /* Source may already have ended. */
      }
      this.customSource.disconnect();
      this.customSource = null;
    }
  }

  private async restartCustomMusic() {
    this.stopCustomMusic();
    if (
      !this.context ||
      !this.bgmBus ||
      !this.enabled ||
      !this.bgmEnabled ||
      !this.customTracks.length
    )
      return;
    const token = this.customToken;
    const count = this.customTracks.length;
    // Skip undecodable tracks so a single bad file cannot stall the playlist.
    for (let attempt = 0; attempt < count; attempt++) {
      const track = this.customTracks[this.customIndex % count];
      const buffer = await this.loadCustomBuffer(track);
      if (
        token !== this.customToken ||
        !this.context ||
        !this.bgmBus ||
        !this.enabled ||
        !this.bgmEnabled
      )
        return;
      if (!buffer) {
        this.customIndex = (this.customIndex + 1) % count;
        continue;
      }
      const source = this.context.createBufferSource();
      source.buffer = buffer;
      source.loop = count === 1;
      source.connect(this.bgmBus);
      source.onended = () => {
        source.disconnect();
        if (token !== this.customToken) return;
        this.customSource = null;
        this.customIndex = (this.customIndex + 1) % count;
        void this.restartCustomMusic();
      };
      this.customSource = source;
      source.start();
      return;
    }
  }

  private setup() {
    if (this.context) return;
    const ctx = (this.context = new AudioContext());
    this.master = ctx.createGain();
    this.master.gain.value = this.volume;
    this.master.connect(ctx.destination);

    this.bgmBus = ctx.createGain();
    this.bgmBus.gain.value = this.bgmTarget();
    this.bgmBus.connect(this.master);

    this.coreBus = ctx.createGain();
    this.coreBus.gain.value = this.coreVolume;
    this.coreBus.connect(this.master);

    this.memeBus = ctx.createGain();
    this.memeBus.gain.value = this.memeVolume;
    this.memeBus.connect(this.master);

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

  private async decodeAsset(url: string): Promise<AudioBuffer | null> {
    if (!this.context) return null;
    try {
      const response = await fetch(url);
      if (!response.ok) return null;
      const data = await response.arrayBuffer();
      return await this.context.decodeAudioData(data);
    } catch {
      return null;
    }
  }

  private async preloadAllSfx() {
    if (this.preloadStarted || !this.context) return;
    this.preloadStarted = true;

    // 1. Preload all 15 primary core gameplay SFX immediately for zero-latency playback
    await Promise.all(
      CORE_SFX_FILES.map(async (name) => {
        const decoded = await this.decodeAsset(`./sfx/core/${name}.mp3`);
        if (decoded) this.coreBuffers.set(name, decoded);
      }),
    );

    // 2. Preload custom meme highlights in small batches
    const batchSize = 6;
    for (let i = 0; i < SFX_CATALOG.length; i += batchSize) {
      const batch = SFX_CATALOG.slice(i, i + batchSize);
      await Promise.all(
        batch.map(async (clip) => {
          const decoded = await this.decodeAsset(clip.file);
          if (decoded) this.memeBuffers.set(clip.id, decoded);
        }),
      );
    }
  }

  private playCoreBuffer(
    name: (typeof CORE_SFX_FILES)[number],
    playbackRate = 1.0,
    gain = 1.0,
  ): boolean {
    if (!this.context || !this.coreBus || !this.enabled) return false;
    const buffer = this.coreBuffers.get(name);
    if (!buffer) return false;
    const now = this.context.currentTime;
    const source = this.context.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = playbackRate;
    const g = this.context.createGain();
    g.gain.value = gain;
    source.connect(g);
    g.connect(this.coreBus);
    source.start(now);
    source.onended = () => {
      source.disconnect();
      g.disconnect();
    };
    return true;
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

    for (let attempt = 0; attempt < 2; attempt++) {
      for (let idx = bag.length - 1; idx >= 0; idx--) {
        const candidate = bag[idx];
        if (candidate.voice && !allowVoice) continue;
        const buf = this.memeBuffers.get(candidate.id);
        if (!buf) continue;
        bag.splice(idx, 1);
        this.lastClipId.set(category, candidate.id);
        return { clip: candidate, buffer: buf };
      }
      if (attempt === 0) bag = this.refillBag(category);
    }
    return null;
  }

  private tryPlayMeme(
    category: SfxCategory,
    minCooldown: number,
    maxCooldown: number,
  ): boolean {
    if (!this.context || !this.memeBus || !this.enabled) return false;
    const now = this.context.currentTime;
    const readyAt = this.categoryReadyAt.get(category) ?? 0;
    if (now < readyAt) return false;

    const allowVoice = now >= this.voiceBusyUntil;
    const picked = this.nextClip(category, allowVoice);
    if (!picked) return false;

    const { clip, buffer } = picked;
    const source = this.context.createBufferSource();
    source.buffer = buffer;
    const gainNode = this.context.createGain();
    gainNode.gain.value = clip.gain;
    source.connect(gainNode);
    gainNode.connect(this.memeBus);
    source.start(now);
    source.onended = () => {
      source.disconnect();
      gainNode.disconnect();
    };

    const cooldown =
      minCooldown + Math.random() * Math.max(0, maxCooldown - minCooldown);
    this.categoryReadyAt.set(category, now + cooldown);

    if (clip.voice) {
      this.voiceBusyUntil = now + buffer.duration + 0.45;
      this.duckUntil = now + buffer.duration;
      if (this.bgmBus && this.bgmEnabled) {
        this.bgmBus.gain.setTargetAtTime(this.bgmTarget(true), now, 0.04);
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
      g.gain.setValueAtTime(0.34, time);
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
      g.gain.setValueAtTime(0.12, time);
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
      g.gain.linearRampToValueAtTime(0.24, time + 0.01);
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
      g.gain.linearRampToValueAtTime(0.13, time + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, time + 0.16);
      osc.connect(g);
      g.connect(this.bgmBus);
      osc.start(time);
      osc.stop(time + 0.17);
    }
  }

  update(speed: number, grounded: boolean, running: boolean, _dt = 1 / 60) {
    if (!this.context || !this.rolling || !this.filter) return;
    const now = this.context.currentTime;
    this.rolling.gain.setTargetAtTime(
      running && grounded ? Math.min(0.07, speed * 0.0055) : 0,
      now,
      0.08,
    );
    this.filter.frequency.setTargetAtTime(160 + speed * 34, now, 0.1);

    if (this.bgmBus && this.bgmEnabled && now >= this.duckUntil) {
      this.bgmBus.gain.setTargetAtTime(this.bgmTarget(), now, 0.18);
    }

    if (
      running &&
      this.enabled &&
      !this.customSource &&
      this.context.state === "running"
    ) {
      const stepDuration = 0.117;
      if (this.nextBeatTime < now - 0.3) this.nextBeatTime = now + 0.02;
      while (this.nextBeatTime < now + 0.12) {
        this.scheduleBgmStep(this.nextBeatTime, this.bgmStep++);
        this.nextBeatTime += stepDuration;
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
    destination: AudioNode | null = null,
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
    envelope.connect(destination ?? this.master!);
    osc.start(time);
    osc.stop(time + duration + 0.01);
    osc.onended = () => {
      osc.disconnect();
      envelope.disconnect();
    };
  }

  private burst(
    duration: number,
    frequency: number,
    gain: number,
    destination: AudioNode | null = null,
  ) {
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
    envelope.connect(destination ?? this.master!);
    source.start();
    source.stop(ctx.currentTime + duration);
    source.onended = () => {
      source.disconnect();
      filter.disconnect();
      envelope.disconnect();
    };
  }

  private glassShatter() {
    if (!this.context || !this.coreBus) return;
    const bus = this.coreBus;
    const ctx = this.context;
    const now = ctx.currentTime;
    if (this.noise) {
      const source = ctx.createBufferSource();
      source.buffer = this.noise;
      const high = ctx.createBiquadFilter();
      high.type = "highpass";
      high.frequency.setValueAtTime(2400, now);
      high.frequency.exponentialRampToValueAtTime(7200, now + 0.28);
      const envelope = ctx.createGain();
      envelope.gain.setValueAtTime(0.22, now);
      envelope.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);
      source.connect(high);
      high.connect(envelope);
      envelope.connect(bus);
      source.start(now);
      source.stop(now + 0.36);
      source.onended = () => {
        source.disconnect();
        high.disconnect();
        envelope.disconnect();
      };
    }
    [2600, 3400, 4200, 5100].forEach((frequency, index) =>
      this.tone(
        frequency,
        frequency * 0.62,
        index * 0.012,
        0.1 + index * 0.035,
        0.075,
        index % 2 ? "triangle" : "sine",
        bus,
      ),
    );
  }

  play(kind: Sound, rank = 4) {
    if (!this.enabled || !this.context || this.context.state !== "running")
      return;
    const now = this.context.currentTime;

    if (kind === "merge") {
      if (now - this.lastMergeTime <= 2.5) {
        this.combo = Math.min(7, this.combo + 1);
      } else {
        this.combo = 0;
      }
      this.lastMergeTime = now;
      const popKey = CORE_SFX_FILES[this.combo];
      if (!this.playCoreBuffer(popKey, 1.0, 1.0)) {
        const base = 360 * 2 ** (((rank + this.combo) % 14) / 12);
        this.tone(
          base * 0.75,
          base * 1.15,
          0,
          0.08,
          0.14,
          "sine",
          this.coreBus,
        );
        this.tone(
          base,
          base * 1.02,
          0.02,
          0.14,
          0.14,
          "triangle",
          this.coreBus,
        );
      }
      // Subtle occasional streak/accent highlight (never loud or repetitive)
      if (this.combo >= 4) {
        this.tryPlayMeme("streak", 8.0, 12.0);
      } else {
        this.tryPlayMeme("accent", 5.5, 8.5);
      }
    } else if (kind === "milestone" || kind === "finish") {
      if (!this.playCoreBuffer("level_complete", 1.0, 1.0)) {
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
          this.tone(f, f * 1.01, i * 0.06, 0.28, 0.12, "sine", this.coreBus),
        );
      }
      this.tryPlayMeme("celebrate", 9.0, 14.0);
    } else if (kind === "checkpoint") {
      if (!this.playCoreBuffer("checkpoint_ding", 1.0, 1.0)) {
        [523, 659, 784].forEach((f, i) =>
          this.tone(f, f, i * 0.08, 0.28, 0.1, "triangle", this.coreBus),
        );
      }
      this.tryPlayMeme("streak", 8.5, 13.0);
    } else if (kind === "jump") {
      if (!this.playCoreBuffer("jump_boing", 1.0, 1.0)) {
        this.tone(280, 860, 0, 0.22, 0.12, "sine", this.coreBus);
      }
    } else if (kind === "glass_break") {
      this.glassShatter();
    } else if (kind === "land") {
      if (!this.playCoreBuffer("land_thump", 1.0, 0.95)) {
        this.tone(110, 48, 0, 0.12, 0.12, "triangle", this.coreBus);
      }
    } else if (kind === "bounce") {
      const rate = 0.94 + Math.random() * 0.12;
      if (!this.playCoreBuffer("wrong_ball_tok", rate, 1.0)) {
        this.tone(240, 480, 0, 0.09, 0.1, "sine", this.coreBus);
      }
      this.tryPlayMeme("react", 11.0, 16.0);
    } else if (kind === "shield") {
      this.tone(880, 1480, 0, 0.12, 0.11, "sine", this.coreBus);
      this.tone(1320, 1760, 0.04, 0.14, 0.08, "triangle", this.coreBus);
      this.tryPlayMeme("react", 11.0, 16.0);
    } else if (kind === "damage") {
      if (!this.playCoreBuffer("spike_hit", 1.0, 1.0)) {
        this.tone(180, 55, 0, 0.2, 0.13, "triangle", this.coreBus);
        this.burst(0.12, 700, 0.16, this.coreBus);
      }
      this.tryPlayMeme("react", 10.5, 15.0);
    } else if (kind === "fall") {
      if (!this.playCoreBuffer("water_splash", 1.0, 1.0)) {
        this.burst(0.55, 1700, 0.18, this.coreBus);
      }
      this.tryPlayMeme("react", 9.0, 14.0);
    } else {
      this.tone(620, 460, 0, 0.07, 0.07, "sine", this.coreBus);
    }
  }
}
