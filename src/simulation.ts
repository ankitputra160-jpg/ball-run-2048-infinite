import {
  STAGES,
  createChunk,
  type Chunk,
  type Mode,
  type CourseObject,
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
  physics: Physics;
  chunks: Chunk[] = [];
  private accumulator = 0;
  private hurtUntil = 0;
  private shieldReadyAt = 0;
  private blockedUntil = new Map<number, number>();
  private nextChunk = 0;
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
      (this.mode === "endless" ? Math.min(4.2, this.distance / 520) : 0);
    // Keep speed slightly smoother and more controllable during long auto-pilot runs
    return this.autoPilot ? Math.min(base, 8.6) : base;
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
  reset(mode: Mode = this.mode, stageIndex = this.stageIndex) {
    this.physics.dispose();
    this.mode = mode;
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
    this.accumulator = 0;
    this.hurtUntil = 0;
    this.shieldReadyAt = 0;
    this.nextChunk = 0;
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
  private appendChunk() {
    const last = this.chunks.at(-1);
    const chunk = createChunk(
      this.nextChunk++,
      last?.end ?? 0,
      this.stageIndex,
      this.mode,
      this.rank,
    );
    this.chunks.push(chunk);
    this.physics.addChunk(chunk);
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
    if (
      this.rank >= 8 &&
      (this.rank === 8 || this.rank === 10 || this.rank >= 11)
    ) {
      this.emit("milestone");
    }
  }
  private damage(direction: number) {
    if (this.time < this.hurtUntil) return;
    // Easy Shield absorbs hits without shrinking or losing during Auto-Pilot / Easy Balance
    if (
      (this.autoPilot || this.easyShield) &&
      this.time >= this.shieldReadyAt
    ) {
      this.hurtUntil = this.time + 0.9;
      this.shieldReadyAt = this.time + (this.autoPilot ? 2.5 : 4.5);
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
    } else this.damage(Math.sign(this.x - object.x) || 1);
  }
  private computeAutoPilotX(): number {
    const dNow = this.distance;
    const spd = Math.max(4, this.speed);
    // 1. Determine safe lateral corridor from current and upcoming surfaces
    let safeHalf = 2.65;
    let mustCenter = false;
    for (const chunk of this.chunks) {
      for (const s of chunk.surfaces) {
        if (s.end >= dNow - 1 && s.start <= dNow + 11) {
          const margin = s.rails ? 1.15 : 1.05;
          const half = Math.max(0.25, s.width / 2 - margin);
          safeHalf = Math.min(safeHalf, half);
          if (!s.rails || s.width < 4.5) mustCenter = true;
        }
      }
    }
    const objects = this.chunks.flatMap((c) => c.objects);
    // 2. Align cleanly for upcoming jump pads
    const upcomingJump = objects.find(
      (o) =>
        o.kind === "jump" && o.distance > dNow - 0.5 && o.distance < dNow + 11,
    );
    if (upcomingJump) {
      return upcomingJump.x;
    }
    if (mustCenter) {
      return 0;
    }
    // 3. Score candidate X positions across safe corridor
    let bestX = 0;
    let bestScore = -Infinity;
    const stepSize = 0.25;
    for (let cx = -safeHalf; cx <= safeHalf + 0.001; cx += stepSize) {
      let score = -Math.abs(cx - this.x) * 0.22 - Math.abs(cx) * 0.08;
      for (const chunk of this.chunks) {
        for (const o of chunk.objects) {
          if (o.consumed) continue;
          const dd = o.distance - dNow;
          if (dd < -0.6 || dd > 17) continue;
          const urgency = 1 / Math.max(1.2, dd + 1.2);
          if (
            o.kind === "wild" ||
            (o.kind === "ball" && o.rank === this.rank)
          ) {
            // Strongly seek matching-rank or rainbow x2 balls
            const distX = Math.abs(cx - o.x);
            const reward = (o.kind === "wild" ? 28 : 22) * urgency;
            score += reward * Math.exp(-distX * distX * 0.65);
          } else if (o.kind === "ball") {
            // Mildly avoid mismatched balls so we don't bounce off-track
            const distX = Math.abs(cx - o.x);
            if (distX < 1.25 && dd < 8) {
              score -= 9 * urgency * (1.25 - distX);
            }
          } else if (o.kind === "spike" || o.kind === "gate") {
            const dangerRadius = o.width + this.physics.radius + 0.55;
            const distX = Math.abs(cx - o.x);
            if (distX < dangerRadius && dd < 14) {
              score -= 85 * urgency * (dangerRadius - distX);
            }
          } else if (o.kind === "bumper") {
            const arrival = this.time + Math.max(0, dd) / spd;
            const bx =
              o.x +
              Math.sin(arrival * (o.frequency ?? 1.6) + o.id) *
                (o.travel ?? 2.3);
            const dangerRadius = o.width + this.physics.radius + 0.85;
            const distX = Math.abs(cx - bx);
            if (distX < dangerRadius && dd < 14) {
              score -= 110 * urgency * (dangerRadius - distX);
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
  update(dt: number): GameEvent[] {
    this.events = [];
    if (this.phase !== "running" || !Number.isFinite(dt) || dt <= 0)
      return this.events;
    this.accumulator += Math.min(dt, 0.1);
    while (this.accumulator >= STEP && this.phase === "running") {
      this.accumulator -= STEP;
      this.time += STEP;
      if (this.autoPilot) {
        const rawDesiredX = this.computeAutoPilotX();
        const dampA = 1 - Math.exp(-STEP * 10.5);
        const steerA = 1 - Math.exp(-STEP * 12);
        this.autoDesiredX += (rawDesiredX - this.autoDesiredX) * dampA;
        this.targetX += (this.autoDesiredX - this.targetX) * steerA;
      }
      this.targetX = Math.max(
        -STEERING_LIMIT,
        Math.min(STEERING_LIMIT, this.targetX),
      );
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
        if (this.distance > (this.chunks.at(-1)?.end ?? 0) - 35)
          this.appendChunk();
        while (
          this.chunks.length > 2 &&
          this.chunks[0].end < this.distance - 18
        ) {
          const chunk = this.chunks.shift()!;
          this.physics.removeChunk(chunk);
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
    return this.events;
  }
  private findObject(id: number): CourseObject | undefined {
    for (const chunk of this.chunks) {
      for (const o of chunk.objects) {
        if (o.id === id) return o;
      }
    }
    return undefined;
  }
  dispose() {
    this.physics.dispose();
  }
}
