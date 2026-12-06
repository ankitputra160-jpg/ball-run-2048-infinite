import {
  STAGES,
  createChunk,
  type Chunk,
  type Difficulty,
  type Mode,
  type CourseObject,
  type TrackPattern,
  type ThemeMix,
  type TrackStyle,
  type BallStyle,
  type CameraView,
} from "./course";
import { Physics, STEP } from "./physics";
export const STEERING_LIMIT = 6.5;
export type Phase = "ready" | "running" | "paused" | "won" | "lost";
export interface GameEvent {
  type:
    | "merge"
    | "milestone"
    | "shield"
    | "damage"
    | "glass_break"
    | "blocked"
    | "jump"
    | "land"
    | "finish"
    | "fall"
    | "checkpoint";
  rank: number;
  x: number;
  distance: number;
}
export class Simulation {
  phase: Phase = "ready";
  mode: Mode = "endless";
  difficulty: Difficulty = "normal";
  stageIndex = 0;
  rank = 4;
  peakRank = 4;
  score = 0;
  distance = 0;
  time = 0;
  damageCount = 0;
  targetX = 0;
  autoPilot = false;
  easyShield = true;
  speedMultiplier = 1.0;
  nearDanger = false;
  trackPattern: TrackPattern = "classic";
  themeMix: ThemeMix = "aqua";
  trackStyle: TrackStyle = "classic";
  ballStyle: BallStyle = "classic";
  cameraView: CameraView = "normal";
  physics: Physics;
  chunks: Chunk[] = [];
  private accumulator = 0;
  private hurtUntil = 0;
  private shieldReadyAt = 0;
  private jumpReadyAt = 0;
  private blockedUntil = new Map<number, number>();
  private nextChunk = 0;
  private readonly physicsChunks = new Set<number>();
  private readonly chunkRanks = new Map<number, number>();
  private readonly physicsAhead = 35;
  private events: GameEvent[] = [];
  private wasGrounded = true;
  private airTime = 0;
  private checkpoint = 0;
  private autoDesiredX = 0;
  constructor() {
    this.physics = new Physics(4);
    this.reset();
  }
  get stage() {
    return STAGES[this.stageIndex];
  }
  get finished() {
    return this.phase === "won" || this.phase === "lost";
  }
  get x() {
    return this.physics.pose().x;
  }
  get speed() {
    const base =
      this.stage.speed +
      (this.mode === "endless" ? Math.min(4.6, this.distance / 480) : 0);
    const diffBoost =
      this.difficulty === "extraHard"
        ? 1.28
        : this.difficulty === "hard"
          ? 1.14
          : 1.0;
    const raw = base * diffBoost * this.speedMultiplier;
    // Allow full speed slider scaling in Auto-Pilot too, with a gentle ceiling only at extreme distances
    return this.autoPilot
      ? Math.min(raw, 10.5 * Math.max(1, this.speedMultiplier))
      : raw;
  }
  get goalRank() {
    return this.stage.goalRank;
  }
  get stars() {
    return this.phase === "won"
      ? this.rank >= this.goalRank + 1
        ? 3
        : this.damageCount <= 1
          ? 2
          : 1
      : 0;
  }
  reset(
    mode: Mode = this.mode,
    stageIndex = this.stageIndex,
    difficulty: Difficulty = this.difficulty,
  ) {
    this.physics.dispose();
    this.mode = mode;
    this.difficulty = difficulty;
    this.stageIndex = Math.max(0, Math.min(STAGES.length - 1, stageIndex));
    this.rank = mode === "endless" ? 4 : this.stage.startRank;
    this.peakRank = this.rank;
    this.physics = new Physics(this.rank);
    this.phase = "ready";
    this.score = 0;
    this.distance = 0;
    this.time = 0;
    this.targetX = 0;
    this.damageCount = 0;
    this.nearDanger = false;
    this.accumulator = 0;
    this.hurtUntil = 0;
    this.shieldReadyAt = 0;
    this.jumpReadyAt = 0;
    this.nextChunk = 0;
    this.physicsChunks.clear();
    this.chunkRanks.clear();
    this.blockedUntil.clear();
    this.chunks = [];
    this.events = [];
    this.airTime = 0;
    this.wasGrounded = true;
    this.checkpoint = 0;
    this.autoDesiredX = 0;
    this.appendChunk();
  }
  start() {
    if (this.phase === "ready") this.phase = "running";
  }
  jump() {
    if (
      this.phase !== "running" ||
      this.time < this.jumpReadyAt ||
      !this.physics.grounded
    )
      return false;
    this.physics.jump(this.speed);
    this.jumpReadyAt = this.time + 0.55;
    this.emit("jump");
    return true;
  }
  private appendChunk() {
    const last = this.chunks.at(-1);
    const chunk = createChunk(
      this.nextChunk++,
      last?.end ?? 0,
      this.stageIndex,
      this.mode,
      this.rank,
      this.difficulty,
      this.trackPattern,
    );
    this.chunks.push(chunk);
    this.chunkRanks.set(chunk.id, this.rank);
    if (chunk.start <= this.distance + this.physicsAhead)
      this.addChunkPhysics(chunk);
  }
  private addChunkPhysics(chunk: Chunk) {
    const createdRank = this.chunkRanks.get(chunk.id);
    if (createdRank !== undefined && createdRank !== this.rank) {
      // The chunk was pre-spawned for rendering; refresh collectible ranks as
      // if it had been generated at collider-attach distance.
      const delta = this.rank - createdRank;
      for (const o of chunk.objects)
        if (o.kind === "ball" || o.kind === "wild") o.rank += delta;
    }
    this.physics.addChunk(chunk);
    this.physicsChunks.add(chunk.id);
  }
  private emit(type: GameEvent["type"]) {
    this.events.push({
      type,
      rank: this.rank,
      x: this.x,
      distance: this.distance,
    });
  }
  private grow() {
    this.rank++;
    this.peakRank = Math.max(this.rank, this.peakRank);
    this.score += 100 + this.rank * 10;
    this.physics.resize(this.rank);
    this.emit("merge");
    if (this.rank >= 8) {
      this.emit("milestone");
    }
  }
  private damage(direction: number) {
    if (this.time < this.hurtUntil) return;
    if (
      (this.autoPilot || this.easyShield) &&
      this.time >= this.shieldReadyAt
    ) {
      this.hurtUntil = this.time + 0.9;
      this.shieldReadyAt = this.time + (this.autoPilot ? 2.4 : 4.5);
      this.emit("shield");
      return;
    }
    this.hurtUntil = this.time + 0.75;
    this.damageCount++;
    if (this.rank <= 1) {
      if (this.autoPilot) {
        this.emit("shield");
        return;
      }
      this.phase = "lost";
    } else {
      this.rank--;
      this.physics.resize(this.rank);
      this.physics.hurt(direction);
    }
    this.emit("damage");
  }
  private breakGlass(object: CourseObject, direction: number) {
    if (object.consumed) return;
    object.consumed = true;
    this.physics.removeObject(object.id);
    if (
      (this.autoPilot || this.easyShield) &&
      this.time >= this.shieldReadyAt
    ) {
      this.hurtUntil = this.time + 0.55;
      this.shieldReadyAt = this.time + (this.autoPilot ? 2.2 : 3.6);
      this.emit("glass_break");
      this.emit("shield");
      return;
    }
    this.hurtUntil = this.time + 0.65;
    this.damageCount++;
    if (this.rank <= 1) {
      if (this.autoPilot) {
        this.emit("glass_break");
        this.emit("shield");
        return;
      }
      this.phase = "lost";
    } else {
      this.rank--;
      this.physics.resize(this.rank);
      this.physics.hurt(direction * 0.45);
    }
    this.emit("glass_break");
  }
  private contact(object: CourseObject) {
    if (object.consumed) return;
    if (object.kind === "jump") {
      if (this.physics.velocity().y < 4) {
        this.physics.jump(this.speed);
        this.emit("jump");
      }
      return;
    }
    if (object.kind === "ball" || object.kind === "wild") {
      if (object.kind === "wild" || object.rank === this.rank) {
        object.consumed = true;
        this.physics.removeObject(object.id);
        this.grow();
      } else if (this.time >= (this.blockedUntil.get(object.id) ?? 0)) {
        this.blockedUntil.set(object.id, this.time + 0.35);
        this.physics.repel(object.id);
        this.emit("blocked");
      }
    } else if (object.kind === "glass")
      this.breakGlass(object, Math.sign(this.x - object.x) || 1);
    else this.damage(Math.sign(this.x - object.x) || 1);
  }
  private checkNearDanger() {
    const dNow = this.distance;
    const px = this.x;
    const r = this.physics.radius;
    for (const chunk of this.chunks) {
      for (const o of chunk.objects) {
        if (o.consumed) continue;
        if (
          o.kind !== "spike" &&
          o.kind !== "spike_wall" &&
          o.kind !== "glass" &&
          o.kind !== "gate" &&
          o.kind !== "bumper"
        )
          continue;
        const dd = o.distance - dNow;
        if (dd < -0.4 || dd > 5.2) continue;
        const ox =
          o.kind === "bumper"
            ? o.x +
              Math.sin(this.time * (o.frequency ?? 1.6) + (o.phase ?? o.id)) *
                (o.travel ?? 2.3)
            : o.x;
        if (o.kind === "spike_wall" || Math.abs(px - ox) < o.width + r + 0.95) {
          this.nearDanger = true;
          return;
        }
      }
    }
    this.nearDanger = false;
  }
  private computeAutoPilotX(): number {
    const dNow = this.distance;
    const spd = Math.max(4, this.speed);
    // Scale lookahead proportionally with ball speed so high/Turbo speeds stay sharp
    const look = Math.min(28, 12.5 + spd * 1.05);
    const surfaceLook = Math.min(15, 7.5 + spd * 0.65);

    // 1. Determine safe lateral corridor from current and upcoming surfaces
    let safeHalf = 2.35;
    let mustCenter = false;
    for (const chunk of this.chunks) {
      for (const s of chunk.surfaces) {
        if (s.end >= dNow - 0.8 && s.start <= dNow + surfaceLook) {
          const margin = s.rails ? (s.friction < 0.15 ? 1.55 : 1.18) : 1.02;
          const half = Math.max(0.22, s.width / 2 - margin);
          safeHalf = Math.min(safeHalf, half);
          if (!s.rails || s.width < 4.5) mustCenter = true;
        }
      }
    }
    // 2. Align cleanly for upcoming jump pads
    let upcomingJump: CourseObject | undefined;
    for (const chunk of this.chunks) {
      for (const o of chunk.objects) {
        if (
          o.kind === "jump" &&
          o.distance > dNow - 0.5 &&
          o.distance < dNow + surfaceLook
        ) {
          upcomingJump = o;
          break;
        }
      }
      if (upcomingJump) break;
    }
    if (upcomingJump) {
      return upcomingJump.x;
    }
    if (mustCenter) {
      return 0;
    }
    // 3. Score candidate X positions across safe corridor
    let bestX = 0;
    let bestScore = -Infinity;
    const stepSize = 0.2;
    const dangerScale =
      this.difficulty === "extraHard"
        ? 1.25
        : this.difficulty === "hard"
          ? 1.12
          : 1.0;

    for (let cx = -safeHalf; cx <= safeHalf + 0.001; cx += stepSize) {
      let score = -Math.abs(cx - this.x) * 0.18 - Math.abs(cx) * 0.06;
      for (const chunk of this.chunks) {
        for (const o of chunk.objects) {
          if (o.consumed) continue;
          const dd = o.distance - dNow;
          if (dd < -0.6 || dd > look) continue;
          const urgency = 1 / Math.max(1.0, dd + 1.0);
          if (
            o.kind === "wild" ||
            (o.kind === "ball" && o.rank === this.rank)
          ) {
            const distX = Math.abs(cx - o.x);
            const reward = (o.kind === "wild" ? 28 : 22) * urgency;
            score += reward * Math.exp(-distX * distX * 0.65);
          } else if (o.kind === "ball") {
            const distX = Math.abs(cx - o.x);
            if (distX < 1.25 && dd < look * 0.55) {
              score -= 9 * urgency * (1.25 - distX);
            }
          } else if (o.kind === "spike" || o.kind === "gate") {
            const dangerRadius = o.width + this.physics.radius + 0.55;
            const distX = Math.abs(cx - o.x);
            if (distX < dangerRadius && dd < look * 0.85) {
              score -= 95 * dangerScale * urgency * (dangerRadius - distX);
            }
          } else if (o.kind === "bumper") {
            const arrival = this.time + Math.max(0, dd) / spd;
            const bx =
              o.x +
              Math.sin(arrival * (o.frequency ?? 1.6) + (o.phase ?? o.id)) *
                (o.travel ?? 2.3);
            const dangerRadius = o.width + this.physics.radius + 1.05;
            const distX = Math.abs(cx - bx);
            if (distX < dangerRadius && dd < look * 0.85) {
              score -= 120 * dangerScale * urgency * (dangerRadius - distX);
            }
          } else if (o.kind === "glass") {
            const dangerRadius = o.width + this.physics.radius + 0.3;
            const distX = Math.abs(cx - o.x);
            if (distX < dangerRadius && dd < look * 0.9) {
              let rewardBehind = false;
              for (const otherChunk of this.chunks) {
                for (const reward of otherChunk.objects) {
                  if (reward.consumed) continue;
                  if (
                    (reward.kind === "wild" ||
                      (reward.kind === "ball" && reward.rank === this.rank)) &&
                    reward.distance > o.distance - 0.5 &&
                    reward.distance < o.distance + 9 &&
                    Math.abs(reward.x - o.x) < 1.5
                  ) {
                    rewardBehind = true;
                    break;
                  }
                }
                if (rewardBehind) break;
              }
              score += rewardBehind
                ? 70 * urgency
                : -115 * dangerScale * urgency * (dangerRadius - distX);
            }
          }
        }
      }
      if (score > bestScore) {
        bestScore = score;
        bestX = cx;
      }
    }
    return Math.max(-safeHalf, Math.min(safeHalf, bestX));
  }
  private findObject(id: number): CourseObject | undefined {
    for (const chunk of this.chunks) {
      for (const o of chunk.objects) {
        if (o.id === id) return o;
      }
    }
    return undefined;
  }
  private autoJumpIfNeeded() {
    if (
      !this.autoPilot ||
      !this.physics.grounded ||
      this.time < this.jumpReadyAt
    )
      return;
    const threshold = Math.max(2.1, Math.max(4, this.speed) * 0.45);
    for (const chunk of this.chunks) {
      for (const o of chunk.objects) {
        if (o.kind !== "spike_wall") continue;
        const dd = o.distance - this.distance;
        if (dd > 0.15 && dd <= threshold) {
          this.physics.jump(this.speed);
          this.jumpReadyAt = this.time + 0.9;
          this.emit("jump");
          return;
        }
      }
    }
  }
  update(dt: number): GameEvent[] {
    this.events = [];
    if (this.phase !== "running" || !Number.isFinite(dt) || dt <= 0)
      return this.events;
    // Cap dt and physics substeps per frame (max 4) to prevent lag-spike spirals on mobile
    this.accumulator = Math.min(
      this.accumulator + Math.min(dt, 0.05),
      STEP * 4,
    );
    let substeps = 0;
    while (
      this.accumulator >= STEP &&
      this.phase === "running" &&
      substeps < 4
    ) {
      substeps++;
      this.accumulator -= STEP;
      this.time += STEP;
      if (this.autoPilot) {
        const rawDesiredX = this.computeAutoPilotX();
        const steerRate =
          this.difficulty === "extraHard"
            ? 20
            : this.difficulty === "hard"
              ? 16
              : 12;
        const dampA = 1 - Math.exp(-STEP * steerRate);
        const steerA = 1 - Math.exp(-STEP * (steerRate + 2));
        this.autoDesiredX += (rawDesiredX - this.autoDesiredX) * dampA;
        this.targetX += (this.autoDesiredX - this.targetX) * steerA;
      }
      this.targetX = Math.max(
        -STEERING_LIMIT,
        Math.min(STEERING_LIMIT, this.targetX),
      );
      this.autoJumpIfNeeded();
      const contacts = this.physics.step(this.targetX, this.speed, this.time);
      this.distance = Math.max(
        this.distance,
        this.physics.origin - this.physics.pose().z,
      );
      for (const id of contacts) {
        const object = this.findObject(id);
        if (object) this.contact(object);
        if (this.finished) break;
      }
      if (!this.physics.grounded) this.airTime += STEP;
      if (this.physics.grounded && !this.wasGrounded) {
        if (this.airTime > 0.22) this.emit("land");
        this.airTime = 0;
      }
      this.wasGrounded = this.physics.grounded;
      if (this.physics.pose().y < -3.2) {
        this.phase = "lost";
        this.emit("fall");
      }
      if (
        this.mode === "normal" &&
        this.distance >= this.stage.length &&
        this.phase === "running"
      ) {
        this.phase = this.rank >= this.goalRank ? "won" : "lost";
        this.emit("finish");
      }
      if (this.mode === "endless") {
        if (this.distance > (this.chunks.at(-1)?.end ?? 0) - 115)
          this.appendChunk();
        for (const chunk of this.chunks)
          if (
            !this.physicsChunks.has(chunk.id) &&
            chunk.start <= this.distance + this.physicsAhead
          )
            this.addChunkPhysics(chunk);
        while (
          this.chunks.length > 2 &&
          this.chunks[0].end < this.distance - 18
        ) {
          const chunk = this.chunks.shift()!;
          if (this.physicsChunks.delete(chunk.id))
            this.physics.removeChunk(chunk);
          this.chunkRanks.delete(chunk.id);
          for (const o of chunk.objects) this.blockedUntil.delete(o.id);
        }
        const current = Math.floor(this.distance / 88);
        if (current > this.checkpoint) {
          this.checkpoint = current;
          this.emit("checkpoint");
        }
        this.physics.rebase(this.distance);
      }
    }
    this.checkNearDanger();
    return this.events;
  }
  dispose() {
    this.physics.dispose();
  }
}
