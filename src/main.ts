import "./style.css";
import {
  STAGES,
  formatRank,
  colorOfRank,
  type Difficulty,
  type Mode,
} from "./course";
import { Physics } from "./physics";
import { Simulation, STEERING_LIMIT, type GameEvent } from "./simulation";
import { GameView } from "./render";
import { GameAudio } from "./audio";
import { loadProgress, saveProgress, unlocked } from "./progress";

const el = <T extends HTMLElement = HTMLElement>(id: string) =>
  document.getElementById(id) as T;
const audio = new GameAudio(),
  progress = loadProgress();
let sim: Simulation, view: GameView;
let mode: Mode = progress.mode,
  difficulty: Difficulty = progress.difficulty,
  selectedStage = progress.stage,
  settingsPaused = false,
  finished = false,
  autoRestartPending = false,
  lastTime = 0,
  hintUntil = 0;
const keys = new Set<string>();
let pointer: { id: number; x: number; target: number } | null = null;

function formatTimer(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function releaseInput() {
  keys.clear();
  pointer = null;
}

function formatSpeedLabel(mult: number): string {
  const tag =
    mult >= 1.75
      ? "Turbo"
      : mult >= 1.2
        ? "Fast"
        : mult >= 0.9
          ? "Normal"
          : "Slow";
  return `${mult.toFixed(2)}x · ${tag}`;
}

function persist() {
  progress.mode = mode;
  progress.difficulty = difficulty;
  progress.stage = selectedStage;
  progress.sound = audio.enabled;
  progress.bgm = audio.bgmEnabled;
  progress.volume = audio.volume;
  progress.autoPilot = sim.autoPilot;
  progress.easyShield = sim.easyShield;
  saveProgress(progress);
}

function updateAutoPilotUI() {
  // Stealth toggle: no on-screen banner or toast, only subtle button state
  const btn = el("autopilot");
  btn.setAttribute("aria-pressed", String(sim.autoPilot));
  btn.classList.toggle("active", sim.autoPilot);
  el<HTMLInputElement>("auto-setting").checked = sim.autoPilot;
}

function updateCleanHud() {
  el("game").classList.toggle("clean-hud", progress.cleanHud);
  el<HTMLInputElement>("clean-hud").checked = progress.cleanHud;
}

function updateSound() {
  el("sound").setAttribute("aria-pressed", String(audio.enabled));
  el("sound").setAttribute(
    "aria-label",
    audio.enabled ? "Mute Sound" : "Enable Sound",
  );
  el("sound").style.opacity = audio.enabled ? "1" : ".55";
  el<HTMLInputElement>("effects").checked = audio.enabled;
  el<HTMLInputElement>("bgm-setting").checked = audio.bgmEnabled;
}

function spawnPopup(
  text: string,
  worldX: number,
  distance: number,
  variant: "normal" | "milestone" | "shield" = "normal",
) {
  if (progress.cleanHud || progress.reducedMotion) return;
  const container = el("popups");
  while (container.childElementCount >= 5) {
    container.firstElementChild?.remove();
  }
  const pose = sim.physics.pose();
  const z = sim.physics.origin - distance;
  const pt = view.projectScreen(worldX, pose.y + sim.physics.radius + 1.35, z);
  const w = container.clientWidth || innerWidth;
  const h = container.clientHeight || innerHeight;
  const x = Math.max(56, Math.min(w - 56, pt.x));
  const y = Math.max(54, Math.min(h * 0.52, pt.y - 44));
  const node = document.createElement("span");
  node.className =
    variant === "normal" ? "score-popup" : `score-popup ${variant}`;
  node.textContent = text;
  node.style.left = `${x.toFixed(1)}px`;
  node.style.top = `${y.toFixed(1)}px`;
  node.addEventListener("animationend", () => node.remove(), { once: true });
  container.appendChild(node);
}

function bumpScoreChip() {
  const chip = document.querySelector<HTMLElement>(".score-chip");
  if (!chip) return;
  chip.classList.remove("bump");
  void chip.offsetWidth;
  chip.classList.add("bump");
}

function record() {
  progress.bestRank = Math.max(progress.bestRank, sim.peakRank);
  if (sim.mode === "endless") {
    progress.endlessDistance = Math.max(progress.endlessDistance, sim.distance);
    progress.endlessRank = Math.max(progress.endlessRank, sim.peakRank);
  }
  if (sim.phase === "won")
    progress.stars[sim.stageIndex] = Math.max(
      progress.stars[sim.stageIndex],
      sim.stars,
    );
  persist();
}

function stageGrid() {
  const buttons = STAGES.map((stage, index) => {
    const button = document.createElement("button");
    button.className = "stage-card";
    button.disabled = !unlocked(progress, index);
    button.setAttribute(
      "aria-label",
      `Stage ${index + 1} ${stage.name}${button.disabled ? " locked" : ""}`,
    );
    button.setAttribute("aria-pressed", String(index === selectedStage));
    button.style.setProperty("--stage-color", stage.rail);
    const number = document.createElement("span");
    number.className = "stage-number";
    number.textContent = String(index + 1).padStart(2, "0");
    const title = document.createElement("b");
    title.textContent = stage.name;
    const stars = document.createElement("small");
    stars.textContent = button.disabled
      ? "Clear previous stage to unlock"
      : "★".repeat(progress.stars[index]) +
        "☆".repeat(3 - progress.stars[index]);
    button.append(number, title, stars);
    button.addEventListener("click", () => {
      selectedStage = index;
      el<HTMLDialogElement>("stages").close();
      reset();
      audio.play("click");
      persist();
    });
    return button;
  });
  el("stage-grid").replaceChildren(...buttons);
}

function updateMenu() {
  el("normal-mode").setAttribute("aria-pressed", String(mode === "normal"));
  el("endless-mode").setAttribute("aria-pressed", String(mode === "endless"));
  for (const d of ["normal", "hard", "extraHard"] as const) {
    el(`diff-${d}`).setAttribute("aria-pressed", String(difficulty === d));
  }
  el("stage-select").hidden = mode === "endless";
  el("selected-stage-number").textContent =
    `STAGE ${String(selectedStage + 1).padStart(2, "0")}`;
  el("selected-stage-name").textContent = STAGES[selectedStage].name;
  el("mode-description").textContent =
    mode === "normal"
      ? STAGES[selectedStage].subtitle
      : `Endless 15-Min+ Marathon · Best ${Math.floor(progress.endlessDistance)} m`;
  el("best-label").textContent = mode === "normal" ? "BEST" : "BEST RUN";
  el("best").textContent =
    mode === "normal"
      ? formatRank(progress.bestRank)
      : `${Math.floor(progress.endlessDistance)} m`;
  el("goal-label").textContent = mode === "normal" ? "GOAL" : "PEAK";
  el("goal").textContent = formatRank(
    mode === "normal" ? STAGES[selectedStage].goalRank : progress.endlessRank,
  );
  const label = document.createElement("b");
  label.textContent =
    mode === "normal"
      ? `STAGE ${String(selectedStage + 1).padStart(2, "0")}`
      : "∞ INFINITE";
  const name = document.createElement("span");
  name.className = "stage-name";
  name.textContent =
    mode === "normal" ? ` / ${STAGES[selectedStage].name}` : " / MARATHON";
  el("stage").replaceChildren(label, name);
  stageGrid();
}

function reset(start = false) {
  releaseInput();
  settingsPaused = false;
  for (const id of ["result", "paused", "settings", "stages"])
    el<HTMLDialogElement>(id).close();
  sim.reset(mode, mode === "endless" ? 0 : selectedStage, difficulty);
  sim.speedMultiplier = progress.ballSpeed;
  view.reset(sim);
  view.setFaceEnabled(progress.ballFace);
  view.setEyes(progress.eyes);
  view.reducedMotion = progress.reducedMotion;
  finished = false;
  el("game").classList.toggle("is-playing", start);
  el("popups").replaceChildren();
  el("intro").hidden = start;
  el("playing-hint").hidden = true;
  el("run-stats").hidden = true;
  el("toast").classList.remove("show");
  el("toast").textContent = "";
  el("progress").style.width = "0%";
  el("value").textContent = formatRank(sim.rank);
  el("playing-hint").textContent =
    mode === "normal"
      ? sim.stage.subtitle
      : "Match numbers to double · Rainbow balls always ×2";
  hintUntil = performance.now() + 5500;
  updateMenu();
  updateHUD();
  if (start) {
    sim.start();
    void audio.enable(audio.enabled).then(() => {
      updateSound();
      audio.play("click");
    });
  }
  lastTime = performance.now();
}

function pause() {
  if (sim.phase !== "running") return;
  sim.phase = "paused";
  releaseInput();
  record();
  el<HTMLDialogElement>("paused").showModal();
}

function resume() {
  el<HTMLDialogElement>("paused").close();
  if (sim.phase === "paused") sim.phase = "running";
  releaseInput();
  lastTime = performance.now();
}

function home() {
  record();
  reset();
}

function beginAutoRestart() {
  if (autoRestartPending) return;
  autoRestartPending = true;
  releaseInput();
  record();
  el("playing-hint").hidden = true;
  el("popups").replaceChildren();
  el("toast").classList.remove("show");
  el("toast").textContent = "";
  const scene = el("scene");
  scene.style.transition = "opacity 300ms ease, filter 300ms ease";
  scene.style.opacity = "0.35";
  scene.style.filter = "blur(5px) brightness(0.9)";
  window.setTimeout(() => {
    autoRestartPending = false;
    reset(true);
    sim.autoPilot = true;
    updateAutoPilotUI();
    scene.style.opacity = "1";
    scene.style.filter = "none";
    window.setTimeout(() => {
      scene.style.transition = "";
      scene.style.opacity = "";
      scene.style.filter = "";
    }, 320);
  }, 300);
}

function showResult() {
  if (finished) return;
  // Auto-Pilot runs (live streams) must loop seamlessly: never show the
  // result dialog, restart button or loss popup.
  if (sim.autoPilot) {
    beginAutoRestart();
    return;
  }
  finished = true;
  releaseInput();
  const won = sim.phase === "won",
    newRecord =
      sim.mode === "endless" && sim.distance > progress.endlessDistance;
  record();
  el("result-tag").textContent = won
    ? "STAGE COMPLETE"
    : newRecord
      ? "NEW PERSONAL BEST"
      : "ONE MORE ROLL?";
  el("result-title").textContent = won
    ? sim.stageIndex === STAGES.length - 1
      ? "All Stages Cleared!"
      : `${sim.stage.name} Cleared!`
    : sim.mode === "endless"
      ? `${Math.floor(sim.distance)} m · ${formatTimer(sim.time)}`
      : "Try Again?";
  el("result-value").textContent = formatRank(sim.rank);
  el("result-value").style.background =
    `radial-gradient(circle at 30% 25%,#ffffffaa,${colorOfRank(sim.rank)} 65%)`;
  el("result-stars").textContent = won
    ? "★".repeat(sim.stars) + "☆".repeat(3 - sim.stars)
    : "";
  el("result-copy").textContent = won
    ? `Final ${formatRank(sim.rank)} · ${sim.score.toLocaleString()} pts · ${sim.time.toFixed(1)}s`
    : sim.mode === "endless"
      ? `Peak ${formatRank(sim.peakRank)} · Zone ${Math.floor(sim.distance / 88) + 1} · ${sim.score.toLocaleString()} pts`
      : `Peak ${formatRank(sim.peakRank)} · ${Math.min(100, Math.round((sim.distance / sim.stage.length) * 100))}% · Goal ${formatRank(sim.goalRank)}`;
  el("next-stage").hidden = !won;
  el("next-stage").textContent =
    sim.stageIndex === STAGES.length - 1
      ? "Try Infinite Mode →"
      : "Next Stage →";
  el("again").classList.toggle("secondary", won);
  el("game").classList.remove("is-playing");
  el<HTMLDialogElement>("result").showModal();
  el("playing-hint").hidden = true;
  updateMenu();
  if (won) audio.play("finish");
}

function handleEvent(event: GameEvent) {
  view.onEvent(event, sim);
  if (event.type === "merge") {
    bumpScoreChip();
    spawnPopup("+2×", event.x, event.distance, "normal");
    audio.play("merge", event.rank);
  } else if (event.type === "milestone") {
    spawnPopup(
      `${formatRank(event.rank)}!`,
      event.x,
      event.distance,
      "milestone",
    );
    audio.play("milestone", event.rank);
  } else if (event.type === "shield") {
    spawnPopup("🛡 SHIELD", event.x, event.distance, "shield");
    audio.play("shield");
  } else if (event.type === "blocked") {
    audio.play("bounce");
  } else if (event.type === "damage") {
    audio.play("damage");
  } else if (event.type === "jump") {
    audio.play("jump");
  } else if (event.type === "land") {
    audio.play("land");
  } else if (event.type === "fall") {
    audio.play("fall");
  } else if (event.type === "checkpoint") {
    audio.play("checkpoint");
    record();
  }
}

function updateHUD() {
  el("value").textContent = formatRank(sim.rank);
  document.querySelector<HTMLElement>(".score-dot")!.style.background =
    colorOfRank(sim.rank);
  const percentage =
    sim.mode === "normal"
      ? Math.min(100, (sim.distance / sim.stage.length) * 100)
      : ((sim.distance % 88) / 88) * 100;
  el("progress").style.width = `${percentage}%`;
  const bar = document.querySelector(".progress-track")!;
  bar.setAttribute("aria-valuenow", String(Math.round(percentage)));
  bar.setAttribute(
    "aria-label",
    sim.mode === "normal" ? "Track progress" : "Next infinite zone progress",
  );
  el("timer").textContent = formatTimer(sim.time);
  el("distance").textContent = `${Math.floor(sim.distance)} m`;
  el("speed").textContent =
    `${Math.round(Math.hypot(sim.physics.velocity().x, sim.physics.velocity().z) * 3.6)} km/h`;
}

function frame(now: number) {
  try {
    const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
    lastTime = now;
    if (sim.phase === "running") {
      if (!sim.autoPilot) {
        const left = keys.has("arrowleft") || keys.has("a"),
          right = keys.has("arrowright") || keys.has("d");
        sim.targetX = Math.max(
          -STEERING_LIMIT,
          Math.min(
            STEERING_LIMIT,
            sim.targetX + (Number(right) - Number(left)) * dt * 6,
          ),
        );
      }
      for (const event of sim.update(dt)) handleEvent(event);
      updateHUD();
      if (sim.finished) showResult();
    }
    audio.update(
      Math.abs(sim.physics.velocity().z),
      sim.physics.grounded,
      sim.phase === "running",
      dt,
    );
    if (now > hintUntil) el("playing-hint").hidden = true;
    view.render(sim, sim.phase === "paused" ? 0 : Math.min(dt, 0.05), sim.time);
    requestAnimationFrame(frame);
  } catch (error) {
    console.error("Game runtime failed", error);
    audio.update(0, false, false, 0);
    el("error-copy").textContent =
      "A runtime error occurred. Please reload to continue.";
    el("error").hidden = false;
  }
}

async function boot() {
  try {
    await Promise.all([
      Physics.init(),
      document.fonts
        ? Promise.race([
            document.fonts.ready,
            new Promise((resolve) => setTimeout(resolve, 1500)),
          ])
        : Promise.resolve(),
    ]);
    sim = new Simulation();
    sim.autoPilot = progress.autoPilot;
    sim.easyShield = progress.easyShield;
    sim.speedMultiplier = progress.ballSpeed;
    view = new GameView(el("scene"));
    view.setFaceEnabled(progress.ballFace);
    audio.enabled = progress.sound;
    audio.bgmEnabled = progress.bgm;
    audio.setVolume(progress.volume);
    updateSound();
    updateAutoPilotUI();
    updateCleanHud();
    el<HTMLInputElement>("shield-setting").checked = sim.easyShield;
    el<HTMLInputElement>("face-setting").checked = progress.ballFace;
    el<HTMLInputElement>("eyes").checked = progress.eyes;
    el<HTMLInputElement>("speed-setting").value = String(
      Math.round(progress.ballSpeed * 100),
    );
    el("speed-label").textContent = formatSpeedLabel(progress.ballSpeed);
    el<HTMLInputElement>("motion").checked = progress.reducedMotion;
    el<HTMLInputElement>("volume").value = String(
      Math.round(progress.volume * 100),
    );
    el("volume-label").textContent = `${Math.round(progress.volume * 100)}%`;
    reset();
    el("loading").hidden = true;
    const unlockAudio = () => {
      if (audio.enabled) {
        void audio.enable(true).then(() => updateSound());
      }
      window.removeEventListener("pointerdown", unlockAudio, true);
      window.removeEventListener("keydown", unlockAudio, true);
    };
    window.addEventListener("pointerdown", unlockAudio, {
      capture: true,
      passive: true,
    });
    window.addEventListener("keydown", unlockAudio, {
      capture: true,
      passive: true,
    });
    el("start").addEventListener("click", () => reset(true));
    el("again").addEventListener("click", () => reset(true));
    el("restart").addEventListener("click", () => reset(true));
    el("home").addEventListener("click", home);
    el("pause-home").addEventListener("click", home);
    el("next-stage").addEventListener("click", () => {
      if (sim.stageIndex === STAGES.length - 1) mode = "endless";
      else selectedStage++;
      persist();
      reset(true);
    });
    for (const choice of ["normal", "endless"] as const)
      el(`${choice}-mode`).addEventListener("click", () => {
        mode = choice;
        reset();
        persist();
        audio.play("click");
      });
    for (const diff of ["normal", "hard", "extraHard"] as const)
      el(`diff-${diff}`).addEventListener("click", () => {
        difficulty = diff;
        reset();
        persist();
        audio.play("click");
      });
    el("stage-select").addEventListener("click", () => {
      stageGrid();
      el<HTMLDialogElement>("stages").showModal();
    });
    el("resume").addEventListener("click", resume);
    el("settings-restart").addEventListener("click", () => {
      el<HTMLDialogElement>("settings").close();
      reset(true);
    });
    el("settings-home").addEventListener("click", () => {
      el<HTMLDialogElement>("settings").close();
      home();
    });

    // Stealth 🤖 Auto-Pilot toggle (single click toggles silently, zero banners!)
    const setAutoPilot = (enabled: boolean) => {
      sim.autoPilot = enabled;
      updateAutoPilotUI();
      persist();
    };
    el("autopilot").addEventListener("click", () => {
      setAutoPilot(!sim.autoPilot);
      if (sim.phase === "ready" && sim.autoPilot) reset(true);
    });
    el("auto-setting").addEventListener("change", () => {
      setAutoPilot(el<HTMLInputElement>("auto-setting").checked);
    });
    el("shield-setting").addEventListener("change", () => {
      sim.easyShield = el<HTMLInputElement>("shield-setting").checked;
      persist();
    });
    el("bgm-setting").addEventListener("change", () => {
      audio.setBgm(el<HTMLInputElement>("bgm-setting").checked);
      persist();
    });
    el("clean-hud").addEventListener("change", () => {
      progress.cleanHud = el<HTMLInputElement>("clean-hud").checked;
      updateCleanHud();
      persist();
    });

    const changeSound = async (enabled: boolean) => {
      await audio.enable(enabled);
      updateSound();
      persist();
      if (enabled) audio.play("click");
    };
    el("sound").addEventListener("click", () => {
      void changeSound(!audio.enabled);
    });
    el("effects").addEventListener("change", () => {
      void changeSound(el<HTMLInputElement>("effects").checked);
    });
    el("speed-setting").addEventListener("input", () => {
      const mult = Number(el<HTMLInputElement>("speed-setting").value) / 100;
      progress.ballSpeed = mult;
      sim.speedMultiplier = mult;
      el("speed-label").textContent = formatSpeedLabel(mult);
      persist();
    });
    el("face-setting").addEventListener("change", () => {
      progress.ballFace = el<HTMLInputElement>("face-setting").checked;
      view.setFaceEnabled(progress.ballFace);
      persist();
    });
    el("volume").addEventListener("input", () => {
      audio.setVolume(Number(el<HTMLInputElement>("volume").value) / 100);
      el("volume-label").textContent = `${Math.round(audio.volume * 100)}%`;
      persist();
    });
    el("settings-button").addEventListener("click", () => {
      settingsPaused = sim.phase === "running";
      if (settingsPaused) sim.phase = "paused";
      el("settings-run-actions").hidden = !settingsPaused;
      releaseInput();
      el<HTMLDialogElement>("settings").showModal();
    });
    el("settings").addEventListener("close", () => {
      if (settingsPaused && sim.phase === "paused") sim.phase = "running";
      settingsPaused = false;
      releaseInput();
      lastTime = performance.now();
    });
    el("eyes").addEventListener("change", () => {
      progress.eyes = el<HTMLInputElement>("eyes").checked;
      view.setEyes(progress.eyes);
      persist();
    });
    el("motion").addEventListener("change", () => {
      progress.reducedMotion = el<HTMLInputElement>("motion").checked;
      view.reducedMotion = progress.reducedMotion;
      persist();
    });
    el("paused").addEventListener("cancel", (event) => {
      event.preventDefault();
      resume();
    });
    el("result").addEventListener("cancel", (event) => {
      event.preventDefault();
      home();
    });
    window.addEventListener("keydown", (event) => {
      if (document.querySelector("dialog[open]")) return;
      const key = event.key.toLowerCase();
      if (["arrowleft", "arrowright", "a", "d"].includes(key)) {
        event.preventDefault();
        keys.add(key);
        if (!event.repeat && sim.phase === "running" && !sim.autoPilot)
          sim.targetX += ["arrowleft", "a"].includes(key) ? -0.35 : 0.35;
      }
      if (event.code === "Space") {
        event.preventDefault();
        if (sim.phase === "ready") reset(true);
        else pause();
      }
      if (event.key === "Escape") pause();
    });
    window.addEventListener("keyup", (event) =>
      keys.delete(event.key.toLowerCase()),
    );
    const canvas = view.renderer.domElement;
    canvas.addEventListener("pointerdown", (event) => {
      if (sim.phase !== "running" || pointer || sim.autoPilot) return;
      pointer = { id: event.pointerId, x: event.clientX, target: sim.targetX };
      canvas.setPointerCapture(event.pointerId);
    });
    canvas.addEventListener("pointermove", (event) => {
      if (
        !pointer ||
        pointer.id !== event.pointerId ||
        sim.phase !== "running" ||
        sim.autoPilot
      )
        return;
      sim.targetX = Math.max(
        -STEERING_LIMIT,
        Math.min(
          STEERING_LIMIT,
          pointer.target +
            ((event.clientX - pointer.x) / Math.min(innerWidth, 600)) * 9,
        ),
      );
    });
    const endPointer = (event: PointerEvent) => {
      if (pointer?.id === event.pointerId) pointer = null;
    };
    canvas.addEventListener("pointerup", endPointer);
    canvas.addEventListener("pointercancel", endPointer);
    canvas.addEventListener("lostpointercapture", endPointer);
    window.addEventListener("blur", pause);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) pause();
    });
    window.addEventListener("pagehide", record);
    new ResizeObserver(() =>
      view.resize(el("scene").clientWidth, el("scene").clientHeight),
    ).observe(el("scene"));
    canvas.addEventListener("webglcontextlost", (event) => {
      event.preventDefault();
      pause();
      el("error-copy").textContent =
        "Graphics context lost. Please refresh to play again.";
      el("error").hidden = false;
    });
    requestAnimationFrame(frame);
  } catch (error) {
    console.error("Game initialization failed", error);
    el("loading").hidden = true;
    el("error-copy").textContent =
      "Failed to initialize 3D physics or graphics. Please retry.";
    el("error").hidden = false;
  }
}
void boot();
