import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import {
  STAGES,
  THEMES,
  colorOfRank,
  emojiOfRank,
  formatRank,
  radiusOfRank,
  resolveTheme,
  themesForMix,
  type BallStyle,
  type CameraView,
  type Chunk,
  type CourseObject,
  type Surface,
  type ThemeMix,
  type TrackStyle,
  type VisualTheme,
} from "./course";
import { Simulation, type GameEvent } from "./simulation";
import type { Pose } from "./physics";

interface BallView {
  group: THREE.Group;
  sphere: THREE.Mesh<THREE.SphereGeometry, THREE.MeshStandardMaterial>;
  label: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  shadow: THREE.Mesh;
  rank: number;
  wild: boolean;
}
const MAX_PARTICLES = 45;
const MAX_SHOCKWAVES = 6;

type FaceMood = "happy" | "excited" | "scared" | "cool";

interface ParticleSlot {
  mesh: THREE.Mesh<THREE.IcosahedronGeometry, THREE.MeshBasicMaterial>;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  baseScale: number;
  active: boolean;
}
interface ShockwaveSlot {
  mesh: THREE.Mesh<THREE.TorusGeometry, THREE.MeshBasicMaterial>;
  life: number;
  active: boolean;
}
interface ShardSlot {
  mesh: THREE.Mesh<THREE.TetrahedronGeometry, THREE.MeshBasicMaterial>;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  rz: number;
  life: number;
  active: boolean;
}
export class GameView {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(44, 1, 0.1, 180);
  private readonly chunks = new Map<number, THREE.Group>();
  private readonly balls = new Map<number, BallView>();
  private readonly obstacles = new Map<number, THREE.Group>();
  private readonly textures = new Map<string, THREE.CanvasTexture>();
  private readonly sphereGeometry = new THREE.SphereGeometry(1, 22, 16);
  private readonly bandGeometry = new THREE.TorusGeometry(0.999, 0.013, 5, 36);
  private readonly bandMaterial = new THREE.MeshBasicMaterial({
    color: "#ffffff",
    transparent: true,
    opacity: 0.28,
  });
  private readonly dotGeometry = new THREE.SphereGeometry(0.055, 6, 5);
  private readonly dotMaterial = new THREE.MeshBasicMaterial({
    color: "#ffffff",
    transparent: true,
    opacity: 0.58,
  });
  private readonly labelGeometry: THREE.PlaneGeometry;
  private readonly particleGeometry = new THREE.IcosahedronGeometry(0.085, 0);
  private readonly particleMaterials = new Map<
    string,
    THREE.MeshBasicMaterial
  >();
  private readonly shadowGeometry = new THREE.PlaneGeometry(1, 1);
  private readonly shadowMaterial: THREE.MeshBasicMaterial;
  private readonly faceTextures: Record<FaceMood, THREE.CanvasTexture>;
  private readonly crownTexture: THREE.CanvasTexture;
  private readonly faceSprite: THREE.Sprite;
  private readonly crownSprite: THREE.Sprite;
  private readonly player: BallView;
  private readonly water: THREE.ShaderMaterial;
  private readonly sea: THREE.Mesh;
  private readonly particlePool: ParticleSlot[] = [];
  private readonly shockwavePool: ShockwaveSlot[] = [];
  private readonly shardPool: ShardSlot[] = [];
  private readonly shardGeometry = new THREE.TetrahedronGeometry(0.16, 0);
  private readonly ringGeometry = new THREE.TorusGeometry(1, 0.09, 8, 28);
  private readonly aliveChunks = new Set<number>();
  private readonly aliveObjects = new Set<number>();
  private readonly geometryCache = new Map<string, THREE.BufferGeometry>();
  private readonly materialCache = new Map<string, THREE.Material>();
  private readonly checkerCache = new Map<string, THREE.CanvasTexture>();
  private readonly finishTextures = new Map<string, THREE.CanvasTexture>();
  private readonly emojiTextures = new Map<string, THREE.CanvasTexture>();
  private readonly pendingDisposal: THREE.Group[] = [];
  private theme: VisualTheme = THEMES[0];
  private paletteKey = "aqua:classic";
  private trackStyle: TrackStyle = "classic";
  private ballStyle: BallStyle = "classic";
  private cameraView: CameraView = "normal";
  private themeMix: ThemeMix = "aqua";
  private createdChunk = false;
  private readonly projVec = new THREE.Vector3();
  private trailTimer = 0;
  private readonly targetSky = new THREE.Color("#bdebf3");
  private readonly targetWater = new THREE.Color("#86d6e6");
  private eyes = false;
  private faceEnabled = true;
  private faceMood: FaceMood = "happy";
  private excitedUntil = 0;
  private scaredUntil = 0;
  private pulse = 0;
  private shake = 0;
  private origin = 0;
  private stageIndex = 0;
  private cameraLook = 7;
  private camX = 0;
  private camY = 10.8;
  private camZ = 10.5;
  private camLookX = 0;
  reducedMotion = false;
  constructor(container: HTMLElement) {
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: "high-performance",
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.NoToneMapping;
    container.append(this.renderer.domElement);
    this.scene.background = new THREE.Color("#bdebf3");
    this.scene.fog = new THREE.Fog("#bdebf3", 42, 96);
    this.scene.add(new THREE.HemisphereLight("#ffffff", "#88cad6", 1.05));
    const light = new THREE.DirectionalLight("#ffffff", 1.45);
    light.position.set(-8, 14, 8);
    this.scene.add(light);
    const rim = new THREE.DirectionalLight("#ede6ff", 0.65);
    rim.position.set(7, 5, -15);
    this.scene.add(rim);

    // Pre-build shared curved label geometry once
    const lg = new THREE.PlaneGeometry(1.65, 1.05, 14, 10);
    const lpos = lg.attributes.position;
    const lp = new THREE.Vector3();
    for (let i = 0; i < lpos.count; i++) {
      lp.set(lpos.getX(i), lpos.getY(i), 1).normalize().multiplyScalar(1.008);
      lpos.setXYZ(i, lp.x, lp.y, lp.z);
    }
    lg.computeVertexNormals();
    this.labelGeometry = lg;

    this.faceTextures = {
      happy: this.buildFaceTexture("happy"),
      excited: this.buildFaceTexture("excited"),
      scared: this.buildFaceTexture("scared"),
      cool: this.buildFaceTexture("cool"),
    };
    this.crownTexture = this.buildCrownTexture();
    const canvas = document.createElement("canvas");
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext("2d")!,
      gradient = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
    gradient.addColorStop(0, "rgba(40,75,95,.28)");
    gradient.addColorStop(1, "rgba(40,75,95,0)");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 128, 128);
    this.shadowMaterial = new THREE.MeshBasicMaterial({
      map: new THREE.CanvasTexture(canvas),
      transparent: true,
      depthWrite: false,
    });
    this.water = new THREE.ShaderMaterial({
      uniforms: {
        time: { value: 0 },
        tint: { value: new THREE.Color("#86d6e6") },
      },
      vertexShader:
        "varying vec2 waterUV;void main(){waterUV=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader:
        "varying vec2 waterUV;uniform float time;uniform vec3 tint;void main(){float a=sin(waterUV.x*1.5+sin(waterUV.y*1.7)+time*.18);float b=sin(waterUV.y*2.+sin(waterUV.x*1.4)-time*.13);float line=smoothstep(.84,1.,a*b);gl_FragColor=vec4(mix(tint,vec3(.89,.98,1.),line*.4),1.);}",
    });
    this.sea = new THREE.Mesh(new THREE.PlaneGeometry(350, 350), this.water);
    this.sea.rotation.x = -Math.PI / 2;
    this.sea.position.y = -1.2;
    this.scene.add(this.sea);
    const fallbackParticleMat = this.sharedParticleMaterial("#ffffff");
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const mesh = new THREE.Mesh(this.particleGeometry, fallbackParticleMat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.particlePool.push({
        mesh,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 1,
        baseScale: 1,
        active: false,
      });
    }
    for (let i = 0; i < MAX_SHOCKWAVES; i++) {
      const mesh = new THREE.Mesh(
        this.ringGeometry,
        new THREE.MeshBasicMaterial({
          color: "#ffffff",
          transparent: true,
          opacity: 0.85,
          depthWrite: false,
        }),
      );
      mesh.rotation.x = Math.PI / 2;
      mesh.visible = false;
      this.scene.add(mesh);
      this.shockwavePool.push({ mesh, life: 0, active: false });
    }
    for (let i = 0; i < 22; i++) {
      const mesh = new THREE.Mesh(
        this.shardGeometry,
        new THREE.MeshBasicMaterial({
          color: "#b9f4ff",
          transparent: true,
          opacity: 0.9,
          depthWrite: false,
          side: THREE.DoubleSide,
        }),
      );
      mesh.visible = false;
      this.scene.add(mesh);
      this.shardPool.push({
        mesh,
        vx: 0,
        vy: 0,
        vz: 0,
        rx: 0,
        ry: 0,
        rz: 0,
        life: 0,
        active: false,
      });
    }
    this.player = this.createBall(4);
    this.faceSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this.faceTextures.happy,
        transparent: true,
        depthWrite: false,
      }),
    );
    this.crownSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this.crownTexture,
        transparent: true,
        depthWrite: false,
      }),
    );
    this.crownSprite.visible = false;
    this.player.group.add(this.faceSprite, this.crownSprite);
    this.scene.add(this.player.group, this.player.shadow);
    this.resize(container.clientWidth, container.clientHeight);
  }
  private buildFaceTexture(mood: FaceMood): THREE.CanvasTexture {
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext("2d")!;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    if (mood === "happy") {
      // Rosy cheeks
      ctx.fillStyle = "rgba(255, 115, 150, 0.45)";
      ctx.beginPath();
      ctx.ellipse(64, 152, 22, 14, 0, 0, Math.PI * 2);
      ctx.ellipse(192, 152, 22, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      // Glossy cute eyes
      for (const ex of [84, 172]) {
        ctx.fillStyle = "#162436";
        ctx.beginPath();
        ctx.ellipse(ex, 108, 19, 23, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(ex - 6, 99, 7, 0, Math.PI * 2);
        ctx.arc(ex + 6, 116, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
      // Cheerful smile
      ctx.strokeStyle = "#162436";
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(128, 134, 34, 0.18 * Math.PI, 0.82 * Math.PI);
      ctx.stroke();
    } else if (mood === "excited") {
      // Golden star eyes
      for (const ex of [82, 174]) {
        ctx.fillStyle = "#ffe135";
        ctx.strokeStyle = "#1b283b";
        ctx.lineWidth = 6;
        ctx.beginPath();
        for (let i = 0; i < 10; i++) {
          const rad = i % 2 === 0 ? 28 : 13;
          const ang = (i * Math.PI) / 5 - Math.PI / 2;
          const x = ex + Math.cos(ang) * rad;
          const y = 104 + Math.sin(ang) * rad;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      // Big open happy grin
      ctx.fillStyle = "#162436";
      ctx.beginPath();
      ctx.arc(128, 144, 38, 0, Math.PI);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#ff5f87";
      ctx.beginPath();
      ctx.ellipse(128, 170, 20, 10, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (mood === "scared") {
      // Wide shocked eyes
      for (const ex of [82, 174]) {
        ctx.fillStyle = "#ffffff";
        ctx.strokeStyle = "#162436";
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.ellipse(ex, 102, 24, 28, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#162436";
        ctx.beginPath();
        ctx.arc(ex, 105, 8, 0, Math.PI * 2);
        ctx.fill();
      }
      // Sweat drop
      ctx.fillStyle = "#62e6ff";
      ctx.strokeStyle = "#162436";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(214, 52);
      ctx.quadraticCurveTo(232, 82, 214, 92);
      ctx.quadraticCurveTo(196, 82, 214, 52);
      ctx.fill();
      ctx.stroke();
      // Shocked O mouth
      ctx.fillStyle = "#162436";
      ctx.beginPath();
      ctx.ellipse(128, 168, 22, 27, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Cool sunglasses
      ctx.fillStyle = "#151d2b";
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 5;
      for (const lx of [50, 138]) {
        ctx.beginPath();
        ctx.roundRect(lx, 84, 68, 42, 12);
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillRect(114, 96, 28, 10);
      // Glint lines
      ctx.strokeStyle = "rgba(255,255,255,0.6)";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(64, 96);
      ctx.lineTo(82, 114);
      ctx.moveTo(152, 96);
      ctx.lineTo(170, 114);
      ctx.stroke();
      // Confident smirk
      ctx.strokeStyle = "#162436";
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(96, 158);
      ctx.quadraticCurveTo(132, 174, 166, 146);
      ctx.stroke();
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  private buildCrownTexture(): THREE.CanvasTexture {
    const canvas = document.createElement("canvas");
    canvas.width = 160;
    canvas.height = 128;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#ffd60a";
    ctx.strokeStyle = "#8a5200";
    ctx.lineWidth = 7;
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(22, 102);
    ctx.lineTo(14, 38);
    ctx.lineTo(52, 66);
    ctx.lineTo(80, 22);
    ctx.lineTo(108, 66);
    ctx.lineTo(146, 38);
    ctx.lineTo(138, 102);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#ff2a6d";
    ctx.beginPath();
    ctx.arc(80, 76, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#00d2ff";
    ctx.beginPath();
    ctx.arc(46, 80, 6, 0, Math.PI * 2);
    ctx.arc(114, 80, 6, 0, Math.PI * 2);
    ctx.fill();
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  setFaceEnabled(enabled: boolean) {
    this.faceEnabled = enabled;
    if (!enabled) {
      this.faceSprite.visible = false;
      this.crownSprite.visible = false;
    }
  }

  private emojiTexture(rank: number): THREE.CanvasTexture {
    const key = `emoji:${rank}`;
    const existing = this.emojiTextures.get(key);
    if (existing) return existing;
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext("2d")!;
    const gradient = ctx.createRadialGradient(82, 74, 12, 128, 128, 160);
    gradient.addColorStop(0, "#ffffff");
    gradient.addColorStop(0.45, colorOfRank(rank));
    gradient.addColorStop(1, colorOfRank(rank + 1));
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 256, 256);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font =
      "136px 'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji',sans-serif";
    ctx.fillText(emojiOfRank(rank), 128, 118);
    ctx.font = "1000 44px Nunito,Arial,sans-serif";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "rgba(10,20,35,.65)";
    ctx.lineWidth = 9;
    ctx.strokeText(formatRank(rank), 128, 216);
    ctx.fillStyle = "#ffffff";
    ctx.fillText(formatRank(rank), 128, 216);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    this.emojiTextures.set(key, texture);
    if (this.emojiTextures.size > 64) {
      const oldest = this.emojiTextures.keys().next().value;
      if (oldest) {
        this.emojiTextures.get(oldest)?.dispose();
        this.emojiTextures.delete(oldest);
      }
    }
    return texture;
  }

  private applyBallLook(ball: BallView) {
    const emoji = this.ballStyle === "emoji" && !ball.wild;
    const material = ball.sphere.material;
    material.color.set(
      ball.wild ? "#ffffff" : emoji ? "#ffffff" : colorOfRank(ball.rank),
    );
    const desiredMap = ball.wild
      ? this.rainbow()
      : emoji
        ? this.emojiTexture(ball.rank)
        : null;
    if (material.map !== desiredMap) {
      material.map = desiredMap;
      material.needsUpdate = true;
    }
    ball.label.visible = !emoji;
    if (!emoji)
      ball.label.material.map = this.labelTexture(
        ball.wild ? "×2" : formatRank(ball.rank),
      );
  }

  setBallStyle(style: BallStyle) {
    this.ballStyle = style;
    this.applyBallLook(this.player);
    for (const ball of this.balls.values()) this.applyBallLook(ball);
  }
  setCameraView(view: CameraView) {
    this.cameraView = view;
  }
  setTrackStyle(style: TrackStyle) {
    this.trackStyle = style;
    this.rebuildVisualChunks();
  }
  setThemeMix(mix: ThemeMix) {
    this.themeMix = mix;
    this.theme = resolveTheme(mix);
    this.paletteKey = `${mix}:${this.trackStyle}`;
    this.refreshTheme();
    this.rebuildVisualChunks();
  }
  private refreshTheme() {
    this.targetSky.set(this.theme.sky);
    this.targetWater.set(this.theme.water);
  }
  private rebuildVisualChunks() {
    for (const group of this.chunks.values()) this.disposeGroup(group);
    this.chunks.clear();
    for (const group of this.pendingDisposal) this.disposeGroup(group);
    this.pendingDisposal.length = 0;
    this.createdChunk = false;
  }

  private labelTexture(text: string): THREE.CanvasTexture {
    const key = `label:${text}:${this.eyes}`;
    const existing = this.textures.get(key);
    if (existing) return existing;
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 320;
    const ctx = canvas.getContext("2d")!;
    let size = 240;
    ctx.font = `1000 ${size}px Nunito,Arial,sans-serif`;
    while (ctx.measureText(text).width > 450) {
      size -= 4;
      ctx.font = `1000 ${size}px Nunito,Arial,sans-serif`;
    }
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#0d1723";
    ctx.lineWidth = 30;
    ctx.strokeText(text, 256, 170);
    ctx.fillStyle = "white";
    ctx.fillText(text, 256, 170);
    if (this.eyes)
      for (const x of [211, 301]) {
        ctx.beginPath();
        ctx.ellipse(x, 40, 25, 31, 0, 0, Math.PI * 2);
        ctx.fillStyle = "white";
        ctx.fill();
        ctx.strokeStyle = "#233347";
        ctx.lineWidth = 5;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(x + 3, 44, 11, 0, Math.PI * 2);
        ctx.fillStyle = "#233347";
        ctx.fill();
      }
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    this.textures.set(key, texture);
    if (this.textures.size > 80) {
      const oldest = [...this.textures.entries()].find(
        ([k]) =>
          k.startsWith("label:") &&
          ![
            "label:" + formatRank(this.player.rank) + ":" + this.eyes,
            ...[...this.balls.values()].map(
              (b) =>
                "label:" +
                (b.wild ? "×2" : formatRank(b.rank)) +
                ":" +
                this.eyes,
            ),
          ].includes(k),
      );
      if (oldest) {
        oldest[1].dispose();
        this.textures.delete(oldest[0]);
      }
    }
    return texture;
  }
  private rainbow() {
    let texture = this.textures.get("rainbow");
    if (texture) return texture;
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 256;
    const ctx = canvas.getContext("2d")!;
    const gradient = ctx.createLinearGradient(0, 0, 512, 150);
    [
      "#f75ac8",
      "#945af7",
      "#309aff",
      "#44ded0",
      "#bcf24b",
      "#ffe64f",
      "#ff8659",
      "#f75ac8",
    ].forEach((color, i) => gradient.addColorStop(i / 7, color));
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 512, 256);
    texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    this.textures.set("rainbow", texture);
    return texture;
  }
  private createBall(rank: number, wild = false): BallView {
    const group = new THREE.Group();
    const material = new THREE.MeshStandardMaterial({
      color: wild ? "#ffffff" : colorOfRank(rank),
      map: wild ? this.rainbow() : null,
      roughness: 0.25,
      metalness: 0.05,
    });
    const sphere = new THREE.Mesh(this.sphereGeometry, material);
    group.add(sphere);
    for (let i = 0; i < 2; i++) {
      const ring = new THREE.Mesh(this.bandGeometry, this.bandMaterial);
      ring.rotation.set(i ? Math.PI / 3 : Math.PI / 2, i ? Math.PI / 4 : 0, 0);
      sphere.add(ring);
    }
    for (const point of [
      [0.87, 0.34, 0.34],
      [-0.68, 0.6, -0.4],
      [0.1, -0.6, 0.79],
    ]) {
      const dot = new THREE.Mesh(this.dotGeometry, this.dotMaterial);
      dot.position
        .set(point[0], point[1], point[2])
        .normalize()
        .multiplyScalar(1.001);
      sphere.add(dot);
    }
    const label = new THREE.Mesh(
      this.labelGeometry,
      new THREE.MeshBasicMaterial({
        map: this.labelTexture(wild ? "×2" : formatRank(rank)),
        transparent: true,
        alphaTest: 0.03,
        depthWrite: false,
      }),
    );
    label.rotation.x = -0.55;
    sphere.add(label);
    const shadow = new THREE.Mesh(this.shadowGeometry, this.shadowMaterial);
    shadow.rotation.x = -Math.PI / 2;
    this.scene.add(shadow);
    return { group, sphere, label, shadow, rank, wild };
  }
  private disposeBall(ball: BallView) {
    this.scene.remove(ball.group, ball.shadow);
    ball.sphere.material.dispose();
    ball.label.material.dispose();
  }

  private cachedGeometry<T extends THREE.BufferGeometry>(
    key: string,
    make: () => T,
  ): T {
    const existing = this.geometryCache.get(key) as T | undefined;
    if (existing) return existing;
    const geometry = make();
    this.geometryCache.set(key, geometry);
    return geometry;
  }
  private cachedMaterial<T extends THREE.Material>(
    key: string,
    make: () => T,
  ): T {
    const existing = this.materialCache.get(key) as T | undefined;
    if (existing) return existing;
    const material = make();
    this.materialCache.set(key, material);
    return material;
  }
  private checkerTexture(key: string, tile: string): THREE.CanvasTexture {
    const existing = this.checkerCache.get(key);
    if (existing) return existing;
    const canvas = document.createElement("canvas");
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = tile;
    ctx.fillRect(0, 0, 64, 64);
    ctx.fillRect(64, 64, 64, 64);
    const checker = new THREE.CanvasTexture(canvas);
    checker.wrapS = checker.wrapT = THREE.RepeatWrapping;
    checker.colorSpace = THREE.SRGBColorSpace;
    checker.anisotropy = Math.min(
      8,
      this.renderer.capabilities.getMaxAnisotropy(),
    );
    this.checkerCache.set(key, checker);
    return checker;
  }
  private floorGeometry(width: number, length: number): THREE.PlaneGeometry {
    return this.cachedGeometry(
      `floor:${width.toFixed(3)}:${length.toFixed(3)}`,
      () => {
        const geometry = new THREE.PlaneGeometry(width, length);
        const uv = geometry.attributes.uv;
        const sx = width / 1.9;
        const sy = length / 1.9;
        for (let i = 0; i < uv.count; i++)
          uv.setXY(i, uv.getX(i) * sx, uv.getY(i) * sy);
        uv.needsUpdate = true;
        return geometry;
      },
    );
  }

  private disposeGroup(group: THREE.Group) {
    // Static chunk/obstacle geometries and materials are shared caches, so
    // removing the group from the scene is enough (never dispose the cache).
    this.scene.remove(group);
  }
  private flushPendingDisposal() {
    if (!this.pendingDisposal.length) return;
    for (const group of this.pendingDisposal) this.disposeGroup(group);
    this.pendingDisposal.length = 0;
  }
  setEyes(enabled: boolean) {
    this.eyes = enabled;
    for (const ball of [this.player, ...this.balls.values()])
      ball.label.material.map = this.labelTexture(
        ball.wild ? "×2" : formatRank(ball.rank),
      );
  }
  private resolvedTrackStyle(chunk: Chunk): TrackStyle {
    if (this.trackStyle !== "auto") return this.trackStyle;
    return (["classic", "neon", "rainbow", "ice"] as const)[
      Math.abs(chunk.id) % 4
    ];
  }
  private slabColor(style: TrackStyle): string {
    if (style === "neon") return "#120828";
    if (style === "rainbow") return "#2b115c";
    if (style === "ice") return "#d6f4ff";
    return this.theme.tile;
  }
  private railColor(style: TrackStyle): string {
    if (style === "neon") return this.theme.glow;
    if (style === "rainbow") return "#ff7cf0";
    if (style === "ice") return "#9fe4ff";
    return this.theme.rail;
  }
  private trackSkinTexture(style: TrackStyle): THREE.CanvasTexture {
    const key = `trackskin:${style}:${this.paletteKey}`;
    const existing = this.checkerCache.get(key);
    if (existing) return existing;
    const canvas = document.createElement("canvas");
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext("2d")!;
    if (style === "neon") {
      ctx.fillStyle = "#0a0419";
      ctx.fillRect(0, 0, 128, 128);
      ctx.strokeStyle = this.theme.glow;
      ctx.lineWidth = 4;
      for (let i = 0; i <= 128; i += 32) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, 128);
        ctx.moveTo(0, i);
        ctx.lineTo(128, i);
        ctx.stroke();
      }
      ctx.strokeStyle = this.theme.accent;
      ctx.lineWidth = 2;
      for (let i = 16; i <= 128; i += 32) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, 128);
        ctx.moveTo(0, i);
        ctx.lineTo(128, i);
        ctx.stroke();
      }
    } else if (style === "rainbow") {
      const gradient = ctx.createLinearGradient(0, 0, 128, 128);
      [
        this.theme.accent,
        "#ff8a00",
        "#ffd60a",
        "#65dc26",
        this.theme.glow,
        this.theme.rail,
        this.theme.accent,
      ].forEach((color, index) => gradient.addColorStop(index / 6, color));
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, 128, 128);
      ctx.fillStyle = "rgba(255,255,255,.26)";
      for (let x = -128; x < 256; x += 48) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + 18, 0);
        ctx.lineTo(x + 128 + 18, 128);
        ctx.lineTo(x + 128, 128);
        ctx.closePath();
        ctx.fill();
      }
    } else if (style === "ice") {
      const gradient = ctx.createLinearGradient(0, 0, 128, 128);
      gradient.addColorStop(0, "#e9fbff");
      gradient.addColorStop(0.5, "#bfeaff");
      gradient.addColorStop(1, "#8fd8ff");
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, 128, 128);
      ctx.strokeStyle = "rgba(255,255,255,.85)";
      ctx.lineWidth = 2;
      for (let i = 0; i < 5; i++) {
        const x = 10 + ((i * 29) % 110);
        const y = 8 + ((i * 47) % 112);
        ctx.beginPath();
        ctx.moveTo(x, y - 14);
        ctx.lineTo(x + 11, y);
        ctx.lineTo(x, y + 14);
        ctx.lineTo(x - 11, y);
        ctx.closePath();
        ctx.stroke();
      }
      ctx.strokeStyle = "rgba(80,180,235,.35)";
      for (let i = 0; i <= 128; i += 32) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, 128);
        ctx.moveTo(0, i);
        ctx.lineTo(128, i);
        ctx.stroke();
      }
    } else {
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, 128, 128);
      ctx.fillStyle = this.theme.tile;
      ctx.fillRect(0, 0, 64, 64);
      ctx.fillRect(64, 64, 64, 64);
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = Math.min(
      8,
      this.renderer.capabilities.getMaxAnisotropy(),
    );
    this.checkerCache.set(key, texture);
    return texture;
  }
  private addSurface(group: THREE.Group, s: Surface, chunk: Chunk) {
    const style = this.resolvedTrackStyle(chunk),
      length = s.end - s.start,
      angle = Math.atan2(s.h1 - s.h0, length),
      realLength = Math.hypot(length, s.h1 - s.h0);
    const floorGroup = new THREE.Group();
    floorGroup.position.set(
      s.x,
      (s.h0 + s.h1) / 2,
      chunk.start - (s.start + s.end) / 2,
    );
    floorGroup.rotation.x = angle;
    group.add(floorGroup);
    const slab = new THREE.Mesh(
      this.cachedGeometry(
        `slab:${s.width.toFixed(3)}:${realLength.toFixed(3)}`,
        () => new THREE.BoxGeometry(s.width, 0.24, realLength),
      ),
      this.cachedMaterial(
        `slabmat:${style}:${this.paletteKey}`,
        () => new THREE.MeshBasicMaterial({ color: this.slabColor(style) }),
      ),
    );
    slab.position.y = -0.12;
    floorGroup.add(slab);
    const ice = s.friction < 0.15;
    const floor = new THREE.Mesh(
      this.floorGeometry(s.width, realLength),
      this.cachedMaterial(
        `floormat:${style}:${this.paletteKey}:${ice ? "ice" : "tile"}`,
        () =>
          new THREE.MeshBasicMaterial({
            map: ice
              ? this.checkerTexture(`checker:ice:${this.paletteKey}`, "#c3e8ff")
              : this.trackSkinTexture(style),
          }),
      ),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = 0.003;
    floorGroup.add(floor);
    if (s.rails)
      for (const x of [-s.width / 2 - 0.16, s.width / 2 + 0.16]) {
        const wall = new THREE.Mesh(
          this.cachedGeometry(
            `rail:${realLength.toFixed(3)}`,
            () => new RoundedBoxGeometry(0.32, 0.055, realLength, 2, 0.02),
          ),
          this.cachedMaterial(
            `railmat:${style}:${this.paletteKey}`,
            () =>
              new THREE.MeshStandardMaterial({
                color: this.railColor(style),
                roughness: 0.42,
                emissive:
                  style === "neon" || style === "ice"
                    ? this.railColor(style)
                    : "#000000",
                emissiveIntensity: style === "neon" ? 0.35 : 0.08,
                envMapIntensity: 0.1,
              }),
          ),
        );
        wall.position.set(x, 0.0275, 0);
        floorGroup.add(wall);
        const cap = new THREE.Mesh(
          this.cachedGeometry(
            `railcap:${realLength.toFixed(3)}`,
            () => new RoundedBoxGeometry(0.32, 0.018, realLength, 2, 0.008),
          ),
          this.cachedMaterial(
            `capmat:${style}:${this.paletteKey}`,
            () =>
              new THREE.MeshBasicMaterial({
                color: new THREE.Color(this.railColor(style)).lerp(
                  new THREE.Color("white"),
                  style === "neon" ? 0.2 : 0.4,
                ),
              }),
          ),
        );
        cap.position.set(x, 0.061, 0);
        floorGroup.add(cap);
      }
    else
      for (const x of [-s.width / 2 + 0.055, s.width / 2 - 0.055]) {
        const line = new THREE.Mesh(
          this.cachedGeometry(
            `line:${realLength.toFixed(3)}`,
            () => new THREE.BoxGeometry(0.11, 0.025, realLength),
          ),
          this.cachedMaterial(
            `linemat:${style}:${this.paletteKey}`,
            () =>
              new THREE.MeshBasicMaterial({
                color: style === "ice" ? "#57c8ff" : "#ffe56a",
              }),
          ),
        );
        line.position.set(x, 0.025, 0);
        floorGroup.add(line);
      }
  }
  private addFinish(group: THREE.Group, chunk: Chunk) {
    const rail = this.theme.rail,
      finishKey = `${this.stageIndex}:${this.paletteKey}`;
    const material = this.cachedMaterial(
      `finishmat:${finishKey}`,
      () =>
        new THREE.MeshStandardMaterial({
          color: rail,
          roughness: 0.4,
          envMapIntensity: 0.1,
        }),
    );
    const postGeometry = this.cachedGeometry(
      "finishpost",
      () => new RoundedBoxGeometry(0.28, 4, 0.3, 2, 0.1),
    );
    for (const x of [-3.45, 3.45]) {
      const post = new THREE.Mesh(postGeometry, material);
      post.position.set(x, 2.2, chunk.start - chunk.end);
      group.add(post);
    }
    let texture = this.finishTextures.get(finishKey);
    if (!texture) {
      const canvas = document.createElement("canvas");
      canvas.width = 1024;
      canvas.height = 180;
      const ctx = canvas.getContext("2d")!;
      ctx.fillStyle = rail;
      ctx.fillRect(0, 0, 1024, 180);
      ctx.fillStyle = "white";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = "900 82px Nunito,Arial";
      ctx.fillText(
        `FINISH  ✦  ${formatRank(STAGES[this.stageIndex].goalRank)}`,
        512,
        95,
      );
      texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      this.finishTextures.set(finishKey, texture);
    }
    const banner = new THREE.Mesh(
      this.cachedGeometry(
        "finishbanner",
        () => new THREE.PlaneGeometry(6.9, 1.1),
      ),
      this.cachedMaterial(
        `finishbanner:${finishKey}`,
        () =>
          new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide }),
      ),
    );
    banner.position.set(0, 3.7, chunk.start - chunk.end);
    group.add(banner);
    const squareGeometry = this.cachedGeometry(
      "finishsquare",
      () => new THREE.PlaneGeometry(0.76, 0.8),
    );
    const purple = this.cachedMaterial(
      "finishsquare:purple",
      () => new THREE.MeshBasicMaterial({ color: "#584371" }),
    );
    const white = this.cachedMaterial(
      "finishsquare:white",
      () => new THREE.MeshBasicMaterial({ color: "#fff" }),
    );
    for (let i = 0; i < 10; i++) {
      const square = new THREE.Mesh(squareGeometry, i % 2 ? purple : white);
      square.rotation.x = -Math.PI / 2;
      square.position.set((i - 4.5) * 0.76, 0.415, chunk.start - chunk.end);
      group.add(square);
    }
  }
  private createObstacle(object: CourseObject) {
    const group = new THREE.Group();
    const widthKey = object.width.toFixed(3);
    if (object.kind === "spike") {
      const count = Math.max(2, Math.round(object.width * 4));
      const geometry = this.cachedGeometry(
        "spikecone",
        () => new THREE.ConeGeometry(0.24, 0.83, 12),
      );
      const material = this.cachedMaterial(
        "spikemat",
        () =>
          new THREE.MeshStandardMaterial({
            color: "#f52750",
            roughness: 0.32,
            envMapIntensity: 0.1,
          }),
      );
      for (let i = 0; i < count; i++) {
        const cone = new THREE.Mesh(geometry, material);
        cone.position.set((i - (count - 1) / 2) * 0.43, 0.16, 0);
        group.add(cone);
      }
      const base = new THREE.Mesh(
        this.cachedGeometry(
          `spikebase:${widthKey}`,
          () => new RoundedBoxGeometry(object.width * 2, 0.1, 0.78, 2, 0.06),
        ),
        this.cachedMaterial(
          "spikebasemat",
          () =>
            new THREE.MeshStandardMaterial({
              color: "#e3234a",
              envMapIntensity: 0.1,
            }),
        ),
      );
      base.position.y = -0.23;
      group.add(base);
    } else if (object.kind === "glass") {
      const paneMaterial = this.cachedMaterial(
        "glasspane",
        () =>
          new THREE.MeshStandardMaterial({
            color: "#a9efff",
            transparent: true,
            opacity: 0.44,
            roughness: 0.08,
            metalness: 0.22,
            emissive: "#37c8ff",
            emissiveIntensity: 0.28,
            side: THREE.DoubleSide,
            depthWrite: false,
          }),
      );
      const pane = new THREE.Mesh(
        this.cachedGeometry(
          `glasspane:${widthKey}`,
          () => new RoundedBoxGeometry(object.width * 2, 2.05, 0.13, 2, 0.08),
        ),
        paneMaterial,
      );
      pane.position.y = 1.05;
      group.add(pane);
      const frameMaterial = this.cachedMaterial(
        "glassframe",
        () =>
          new THREE.MeshStandardMaterial({
            color: "#d8fbff",
            emissive: "#42d6ff",
            emissiveIntensity: 0.42,
            roughness: 0.18,
          }),
      );
      const frame = new THREE.Mesh(
        this.cachedGeometry(
          `glassframe:${widthKey}`,
          () =>
            new RoundedBoxGeometry(object.width * 2 + 0.12, 0.1, 0.18, 2, 0.04),
        ),
        frameMaterial,
      );
      for (const y of [0.08, 2.02]) {
        const bar = frame.clone();
        bar.position.y = y;
        group.add(bar);
      }
      for (const x of [-object.width, object.width]) {
        const side = new THREE.Mesh(
          this.cachedGeometry(
            "glassside",
            () => new RoundedBoxGeometry(0.1, 2.05, 0.18, 2, 0.04),
          ),
          frameMaterial,
        );
        side.position.set(x, 1.05, 0);
        group.add(side);
      }
    } else if (object.kind === "spike_wall") {
      const count = Math.max(9, Math.round(object.width * 4));
      const geometry = this.cachedGeometry(
        "wallspike",
        () => new THREE.ConeGeometry(0.27, 1.12, 4),
      );
      const material = this.cachedMaterial(
        "wallspikemat",
        () =>
          new THREE.MeshStandardMaterial({
            color: "#ff3b5c",
            emissive: "#5a0012",
            emissiveIntensity: 0.25,
            roughness: 0.3,
          }),
      );
      for (let i = 0; i < count; i++) {
        const cone = new THREE.Mesh(geometry, material);
        cone.position.set(
          ((i - (count - 1) / 2) * (object.width * 2 * 0.94)) / (count - 1),
          0.56,
          0,
        );
        group.add(cone);
      }
      const base = new THREE.Mesh(
        this.cachedGeometry(
          `wallbase:${widthKey}`,
          () => new RoundedBoxGeometry(object.width * 2, 0.16, 0.7, 2, 0.08),
        ),
        this.cachedMaterial(
          "wallbasemat",
          () =>
            new THREE.MeshStandardMaterial({
              color: "#c21236",
              emissive: "#42000c",
              emissiveIntensity: 0.3,
            }),
        ),
      );
      base.position.y = 0.04;
      group.add(base);
    } else if (object.kind === "jump") {
      const pad = new THREE.Mesh(
        this.cachedGeometry(
          `jumppad:${widthKey}`,
          () => new RoundedBoxGeometry(object.width * 2, 0.11, 1, 2, 0.06),
        ),
        this.cachedMaterial(
          "jumpmat",
          () =>
            new THREE.MeshStandardMaterial({
              color: "#ffcf37",
              emissive: "#654900",
              emissiveIntensity: 0.12,
              envMapIntensity: 0.1,
            }),
        ),
      );
      group.add(pad);
      const arrowGeometry = this.cachedGeometry(
        "jumparrow",
        () => new THREE.ConeGeometry(0.19, 0.4, 3),
      );
      const arrowMaterial = this.cachedMaterial(
        "jumpmat:arrow",
        () => new THREE.MeshBasicMaterial({ color: "#fff9da" }),
      );
      for (const x of [-2, -1, 0, 1, 2]) {
        const arrow = new THREE.Mesh(arrowGeometry, arrowMaterial);
        arrow.rotation.x = -Math.PI / 2;
        arrow.position.set(x, 0.1, 0);
        group.add(arrow);
      }
    } else {
      const kind = object.kind === "bumper" ? "bumper" : "gate";
      const material = this.cachedMaterial(
        `polemat:${kind}`,
        () =>
          new THREE.MeshStandardMaterial({
            color: kind === "bumper" ? "#f078a9" : "#304c5b",
            roughness: 0.3,
            envMapIntensity: 0.15,
          }),
      );
      const pole = new THREE.Mesh(
        this.cachedGeometry(
          `pole:${kind}:${widthKey}`,
          () => new THREE.CylinderGeometry(object.width, object.width, 2.3, 20),
        ),
        material,
      );
      group.add(pole);
      const ringGeometry = this.cachedGeometry(
        `ring:${widthKey}`,
        () =>
          new THREE.CylinderGeometry(
            object.width + 0.02,
            object.width + 0.02,
            0.13,
            20,
          ),
      );
      const ringMaterial = this.cachedMaterial(
        `ringmat:${kind}`,
        () =>
          new THREE.MeshBasicMaterial({
            color: kind === "bumper" ? "#fff3a5" : "#7fe3dc",
          }),
      );
      for (const y of [-0.8, 0.8]) {
        const ring = new THREE.Mesh(ringGeometry, ringMaterial);
        ring.position.y = y;
        group.add(ring);
      }
    }
    this.scene.add(group);
    return group;
  }
  private cameraConfig() {
    if (this.cameraView === "close")
      return { y: 7.1, z: 6.6, look: 5.4, follow: 0.42, lookFollow: 0.28 };
    if (this.cameraView === "high")
      return { y: 14.6, z: 15.2, look: 10.6, follow: 0.1, lookFollow: 0.06 };
    return { y: 10.8, z: 10.5, look: 7, follow: 0.18, lookFollow: 0.1 };
  }
  reset(sim: Simulation) {
    for (const group of this.chunks.values()) this.disposeGroup(group);
    this.chunks.clear();
    for (const group of this.pendingDisposal) this.disposeGroup(group);
    this.pendingDisposal.length = 0;
    this.createdChunk = false;
    for (const ball of this.balls.values()) this.disposeBall(ball);
    this.balls.clear();
    for (const group of this.obstacles.values()) this.disposeGroup(group);
    this.obstacles.clear();
    this.clearParticles();
    this.pulse = 0;
    this.shake = 0;
    this.excitedUntil = 0;
    this.scaredUntil = 0;
    this.faceMood = "happy";
    this.origin = 0;
    this.stageIndex = sim.stageIndex;
    this.themeMix = sim.themeMix;
    this.trackStyle = sim.trackStyle;
    this.ballStyle = sim.ballStyle;
    this.cameraView = sim.cameraView;
    this.theme = resolveTheme(this.themeMix);
    this.paletteKey = `${this.themeMix}:${this.trackStyle}`;
    this.refreshTheme();
    const camera = this.cameraConfig();
    this.cameraLook =
      sim.phase === "ready" && this.camera.aspect < 0.8 ? 0 : camera.look;
    this.camX = 0;
    this.camY = camera.y;
    this.camZ = camera.z;
    this.camLookX = 0;
    this.applyBallLook(this.player);
    for (const ball of this.balls.values()) this.applyBallLook(ball);
    this.sync(sim);
  }
  private sync(sim: Simulation) {
    this.createdChunk = false;
    this.aliveChunks.clear();
    for (const c of sim.chunks) this.aliveChunks.add(c.id);
    for (const [id, group] of this.chunks)
      if (!this.aliveChunks.has(id)) {
        this.pendingDisposal.push(group);
        this.chunks.delete(id);
      }
    this.aliveObjects.clear();
    const objectIds = this.aliveObjects;
    for (const chunk of sim.chunks) {
      if (!this.chunks.has(chunk.id)) {
        const group = new THREE.Group();
        for (const s of chunk.surfaces) this.addSurface(group, s, chunk);
        if (sim.mode === "normal") this.addFinish(group, chunk);
        this.scene.add(group);
        this.chunks.set(chunk.id, group);
        this.createdChunk = true;
      }
      this.chunks.get(chunk.id)!.position.z = sim.physics.origin - chunk.start;
      for (const object of chunk.objects) {
        if (object.consumed) continue;
        objectIds.add(object.id);
        if (object.kind === "ball" || object.kind === "wild") {
          if (!this.balls.has(object.id) && sim.physics.objectPose(object.id)) {
            const ball = this.createBall(object.rank, object.kind === "wild");
            this.scene.add(ball.group);
            this.balls.set(object.id, ball);
          }
        } else if (
          !this.obstacles.has(object.id) &&
          sim.physics.objectPose(object.id)
        )
          this.obstacles.set(object.id, this.createObstacle(object));
      }
    }
    for (const [id, ball] of this.balls)
      if (!objectIds.has(id)) {
        this.disposeBall(ball);
        this.balls.delete(id);
      }
    for (const [id, group] of this.obstacles)
      if (!objectIds.has(id)) {
        this.disposeGroup(group);
        this.obstacles.delete(id);
      }
    // Never build a fresh chunk and tear an old one down on the same frame;
    // flush deferred removals on the next chunk-free frame instead.
    if (!this.createdChunk) this.flushPendingDisposal();
  }
  resize(width: number, height: number) {
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    this.renderer.setSize(width, height);
    this.camera.aspect = width / Math.max(1, height);
    this.camera.fov = width / height < 0.65 ? 53 : 44;
    this.camera.updateProjectionMatrix();
  }
  onEvent(event: GameEvent, sim: Simulation) {
    const z = sim.physics.origin - event.distance;
    if (event.type === "merge") {
      this.excitedUntil = 0.8;
      this.pulse = 0.34;
      this.burst(event.x, z, colorOfRank(event.rank), 24);
      this.spawnShockwave(event.x, z, colorOfRank(event.rank));
    }
    if (event.type === "milestone") {
      this.excitedUntil = 0.95;
      this.pulse = 0.45;
      this.shake = 0.14;
      for (const c of ["#ffdc25", "#f344be", "#00d7e8", "#7cdf2b"]) {
        this.burst(event.x, z, c, 12);
      }
      this.spawnShockwave(event.x, z, "#ffdc25");
    }
    if (event.type === "shield") {
      this.scaredUntil = 0.65;
      this.pulse = 0.25;
      this.burst(event.x, z, "#00f0ff", 18);
      this.spawnShockwave(event.x, z, "#00f0ff");
    }
    if (event.type === "checkpoint") {
      for (const c of ["#a24eee", "#00d7e8", "#ffdc25"]) {
        this.burst(event.x, z, c, 10);
      }
      this.spawnShockwave(event.x, z, "#ffffff");
    }
    if (event.type === "jump") {
      this.burst(event.x, z, "#ffe64f", 14);
    }
    if (event.type === "damage") {
      this.scaredUntil = 0.7;
      this.shake = 0.2;
      this.burst(event.x, z, "#ff4563", 14);
    }
    if (event.type === "glass_break") {
      this.scaredUntil = 0.45;
      this.shake = 0.16;
      this.shatter(event.x, z);
      this.burst(event.x, z, "#a9efff", 18);
      this.spawnShockwave(event.x, z, "#8ff0ff");
    }
    if (event.type === "land") this.shake = 0.09;
    if (event.type === "finish" && sim.phase === "won")
      this.burst(event.x, z, "#ac8aff", 60);
    if (event.type === "fall") {
      this.scaredUntil = 0.85;
      this.burst(event.x, z, "#dcf7ff", 24);
    }
  }
  projectScreen(x: number, y: number, z: number): { x: number; y: number } {
    this.projVec.set(x, y, z).project(this.camera);
    const w = this.renderer.domElement.clientWidth;
    const h = this.renderer.domElement.clientHeight;
    return {
      x: (this.projVec.x * 0.5 + 0.5) * w,
      y: (-this.projVec.y * 0.5 + 0.5) * h,
    };
  }
  private spawnShockwave(x: number, z: number, color: string) {
    if (this.reducedMotion) return;
    let slot = this.shockwavePool.find((s) => !s.active);
    if (!slot) {
      slot = this.shockwavePool.reduce((a, b) => (a.life < b.life ? a : b));
    }
    slot.active = true;
    slot.life = 1;
    slot.mesh.material.color.set(color);
    slot.mesh.material.opacity = 0.85;
    slot.mesh.position.set(x, 0.2, z);
    slot.mesh.scale.setScalar(0.5);
    slot.mesh.visible = true;
  }
  private allocParticle(): ParticleSlot | null {
    for (let i = 0; i < this.particlePool.length; i++) {
      if (!this.particlePool[i].active) return this.particlePool[i];
    }
    return null;
  }
  private sharedParticleMaterial(color: string): THREE.MeshBasicMaterial {
    let mat = this.particleMaterials.get(color);
    if (!mat) {
      if (this.particleMaterials.size >= 32) {
        const oldestKey = this.particleMaterials.keys().next().value;
        if (oldestKey) {
          this.particleMaterials.get(oldestKey)?.dispose();
          this.particleMaterials.delete(oldestKey);
        }
      }
      mat = new THREE.MeshBasicMaterial({ color });
      this.particleMaterials.set(color, mat);
    }
    return mat;
  }
  private spawnTrail(x: number, y: number, z: number, color: string) {
    if (this.reducedMotion) return;
    const slot = this.allocParticle();
    if (!slot) return;
    slot.active = true;
    slot.life = 0.45;
    slot.maxLife = 0.45;
    slot.baseScale = 0.95;
    slot.vx = (Math.random() - 0.5) * 0.8;
    slot.vy = 0.5 + Math.random() * 0.8;
    slot.vz = 1.2;
    slot.mesh.material = this.sharedParticleMaterial(color);
    slot.mesh.position.set(
      x + (Math.random() - 0.5) * 0.45,
      Math.max(0.18, y - 0.15 + (Math.random() - 0.5) * 0.25),
      z + 0.35,
    );
    slot.mesh.scale.setScalar(0.95);
    slot.mesh.visible = true;
  }
  private burst(x: number, z: number, color: string, count: number) {
    if (this.reducedMotion) return;
    const mat = this.sharedParticleMaterial(color);
    const capped = Math.min(count, 18);
    for (let i = 0; i < capped; i++) {
      const slot = this.allocParticle();
      if (!slot) break;
      slot.active = true;
      slot.life = 0.78;
      slot.maxLife = 0.78;
      slot.baseScale = 1.15;
      slot.vx = (Math.random() - 0.5) * 5;
      slot.vy = 2 + Math.random() * 4;
      slot.vz = (Math.random() - 0.5) * 4;
      slot.mesh.material = mat;
      slot.mesh.position.set(x, 1, z);
      slot.mesh.scale.setScalar(1.15);
      slot.mesh.visible = true;
    }
  }
  private shatter(x: number, z: number) {
    if (this.reducedMotion) return;
    for (const slot of this.shardPool) {
      slot.active = true;
      slot.life = 0.95 + Math.random() * 0.25;
      slot.vx = (Math.random() - 0.5) * 6.5;
      slot.vy = 1.8 + Math.random() * 5.2;
      slot.vz = (Math.random() - 0.5) * 5.5;
      slot.rx = (Math.random() - 0.5) * 9;
      slot.ry = (Math.random() - 0.5) * 9;
      slot.rz = (Math.random() - 0.5) * 9;
      slot.mesh.position.set(
        x + (Math.random() - 0.5) * 4.2,
        0.6 + Math.random() * 1.5,
        z,
      );
      slot.mesh.rotation.set(
        Math.random() * Math.PI,
        Math.random() * Math.PI,
        Math.random() * Math.PI,
      );
      slot.mesh.material.opacity = 0.9;
      slot.mesh.scale.setScalar(0.7 + Math.random() * 1.1);
      slot.mesh.visible = true;
    }
  }
  private clearParticles() {
    for (let i = 0; i < this.particlePool.length; i++) {
      const p = this.particlePool[i];
      p.active = false;
      p.mesh.visible = false;
    }
    for (let i = 0; i < this.shockwavePool.length; i++) {
      const s = this.shockwavePool[i];
      s.active = false;
      s.mesh.visible = false;
    }
    for (let i = 0; i < this.shardPool.length; i++) {
      const s = this.shardPool[i];
      s.active = false;
      s.mesh.visible = false;
    }
  }
  private updateBall(ball: BallView, pose: Pose, rank: number, pulse = 1) {
    if (ball.rank !== rank) {
      ball.rank = rank;
      this.applyBallLook(ball);
    }
    const r = radiusOfRank(rank);
    ball.group.position.set(pose.x, pose.y, pose.z);
    ball.sphere.quaternion.set(pose.qx, pose.qy, pose.qz, pose.qw);
    ball.sphere.scale.setScalar(r * pulse);
    ball.shadow.position.set(pose.x, 0.024, pose.z);
    const height = Math.max(0, pose.y - r);
    ball.shadow.scale.setScalar(r * 3.1 + height * 0.3);
    ball.shadow.visible = pose.y > -1 && height < 5;
  }
  render(sim: Simulation, dt: number, time: number) {
    if (this.origin !== sim.physics.origin) {
      const shift = sim.physics.origin - this.origin;
      this.camZ += shift;
      // Keep live effects anchored to the rebased track instead of wiping them.
      for (const particle of this.particlePool)
        if (particle.active) particle.mesh.position.z += shift;
      for (const shockwave of this.shockwavePool)
        if (shockwave.active) shockwave.mesh.position.z += shift;
      for (const shard of this.shardPool)
        if (shard.active) shard.mesh.position.z += shift;
      this.origin = sim.physics.origin;
    }
    this.sync(sim);
    this.water.uniforms.time.value = time;
    const pose = sim.physics.pose();
    this.pulse = Math.max(0, this.pulse - dt);
    this.shake = Math.max(0, this.shake - dt);
    this.excitedUntil = Math.max(0, this.excitedUntil - dt);
    this.scaredUntil = Math.max(0, this.scaredUntil - dt);
    const h = this.renderer.domElement.clientHeight,
      camera = this.cameraConfig(),
      readyLook =
        this.camera.aspect < 0.8
          ? Math.max(-3, Math.min(2.3, (h - 667) / 90 - 1))
          : camera.look;
    const wantedLook = sim.phase === "ready" ? readyLook : camera.look;
    const instant = this.reducedMotion || dt <= 0;
    this.cameraLook +=
      (wantedLook - this.cameraLook) * (instant ? 1 : 1 - Math.exp(-dt * 8));
    const kPos = instant ? 1 : 1 - Math.exp(-dt * 10);
    const kY = instant ? 1 : 1 - Math.exp(-dt * 8.5);
    const kZ = instant ? 1 : 1 - Math.exp(-dt * 24);
    const kLook = instant ? 1 : 1 - Math.exp(-dt * 9.5);
    this.camX += (pose.x * camera.follow - this.camX) * kPos;
    this.camY +=
      (camera.y + Math.max(0, pose.y - sim.physics.radius) * 0.25 - this.camY) *
      kY;
    this.camZ += (pose.z + camera.z - this.camZ) * kZ;
    this.camLookX += (pose.x * camera.lookFollow - this.camLookX) * kLook;
    const shakeX =
      !this.reducedMotion && this.shake > 0
        ? Math.sin(time * 85) * this.shake * 0.4
        : 0;
    this.camera.position.set(this.camX + shakeX, this.camY, this.camZ);
    this.camera.lookAt(this.camLookX, 0.2, pose.z - this.cameraLook);
    this.sea.position.z = pose.z - 20;
    this.updateBall(
      this.player,
      pose,
      sim.rank,
      1 +
        (this.reducedMotion
          ? 0
          : Math.sin((this.pulse / 0.3) * Math.PI) * 0.13),
    );
    if (this.faceEnabled && this.ballStyle === "classic") {
      const r = radiusOfRank(sim.rank);
      const nextMood: FaceMood =
        this.scaredUntil > 0 || sim.nearDanger
          ? "scared"
          : this.excitedUntil > 0
            ? "excited"
            : sim.rank >= 11 || sim.speedMultiplier >= 1.5
              ? "cool"
              : "happy";
      if (nextMood !== this.faceMood) {
        this.faceMood = nextMood;
        (this.faceSprite.material as THREE.SpriteMaterial).map =
          this.faceTextures[nextMood];
      }
      this.faceSprite.visible = true;
      this.faceSprite.position.set(0, r * 0.55, r * 0.78);
      const fsScale = r * 0.9;
      this.faceSprite.scale.set(fsScale, fsScale, 1);

      const hasCrown = sim.rank >= 11;
      this.crownSprite.visible = hasCrown;
      if (hasCrown) {
        this.crownSprite.position.set(
          0,
          r * 1.42 + Math.sin(time * 5) * 0.04,
          0,
        );
        this.crownSprite.scale.set(r * 0.72, r * 0.58, 1);
      }
    } else {
      this.faceSprite.visible = false;
      this.crownSprite.visible = false;
    }
    for (const [id, ball] of this.balls) {
      const p = sim.physics.objectPose(id);
      if (p) {
        ball.group.visible = p.z < pose.z + 8 && p.z > pose.z - 95;
        this.updateBall(ball, p, ball.rank);
        ball.shadow.visible &&= ball.group.visible;
      }
    }
    for (const [id, group] of this.obstacles) {
      const p = sim.physics.objectPose(id);
      if (p) {
        group.position.set(p.x, p.y, p.z);
        group.visible = p.z < pose.z + 8 && p.z > pose.z - 95;
      }
    }
    if (sim.mode === "endless" && sim.phase === "running") {
      const ids = themesForMix(this.themeMix);
      if (ids.length > 1) {
        const zone = Math.floor(sim.distance / 88),
          current =
            THEMES.find((theme) => theme.id === ids[zone % ids.length]) ??
            this.theme,
          next =
            THEMES.find((theme) => theme.id === ids[(zone + 1) % ids.length]) ??
            current,
          transition = Math.max(
            0,
            Math.min(1, (sim.distance - (zone * 88 + 68)) / 20),
          );
        this.targetSky
          .set(current.sky)
          .lerp(new THREE.Color(next.sky), transition);
        this.targetWater
          .set(current.water)
          .lerp(new THREE.Color(next.water), transition);
      } else {
        this.targetSky.set(this.theme.sky);
        this.targetWater.set(this.theme.water);
      }
      const blend = Math.min(1, dt * 0.9);
      (this.scene.background as THREE.Color).lerp(this.targetSky, blend);
      if (this.scene.fog instanceof THREE.Fog) {
        this.scene.fog.color.lerp(this.targetSky, blend);
      }
      this.water.uniforms.tint.value.lerp(this.targetWater, blend);
    } else {
      this.targetSky.set(this.theme.sky);
      this.targetWater.set(this.theme.water);
      const blend = Math.min(1, dt * 1.6);
      (this.scene.background as THREE.Color).lerp(this.targetSky, blend);
      if (this.scene.fog instanceof THREE.Fog) {
        this.scene.fog.color.lerp(this.targetSky, blend);
      }
      this.water.uniforms.tint.value.lerp(this.targetWater, blend);
    }
    if (sim.phase === "running" && dt > 0) {
      this.trailTimer += dt;
      if (this.trailTimer >= 0.045) {
        this.trailTimer = 0;
        const trailColor = colorOfRank(sim.rank);
        this.spawnTrail(pose.x, pose.y, pose.z, trailColor);
      }
    }
    for (let i = 0; i < this.shockwavePool.length; i++) {
      const sw = this.shockwavePool[i];
      if (!sw.active) continue;
      sw.life -= dt * 2.2;
      if (sw.life <= 0) {
        sw.active = false;
        sw.mesh.visible = false;
        continue;
      }
      sw.mesh.scale.setScalar(0.5 + (1 - sw.life) * 3.1);
      sw.mesh.material.opacity = sw.life * 0.85;
    }
    for (let i = 0; i < this.shardPool.length; i++) {
      const shard = this.shardPool[i];
      if (!shard.active) continue;
      shard.life -= dt;
      if (shard.life <= 0) {
        shard.active = false;
        shard.mesh.visible = false;
        continue;
      }
      shard.vy -= dt * 11;
      shard.mesh.position.x += shard.vx * dt;
      shard.mesh.position.y += shard.vy * dt;
      shard.mesh.position.z += shard.vz * dt;
      shard.mesh.rotation.x += shard.rx * dt;
      shard.mesh.rotation.y += shard.ry * dt;
      shard.mesh.rotation.z += shard.rz * dt;
      shard.mesh.material.opacity = Math.min(0.9, shard.life * 1.3);
    }
    for (let i = 0; i < this.particlePool.length; i++) {
      const pt = this.particlePool[i];
      if (!pt.active) continue;
      pt.life -= dt;
      if (pt.life <= 0) {
        pt.active = false;
        pt.mesh.visible = false;
        continue;
      }
      if (pt.maxLife > 0.5) pt.vy -= dt * 8;
      pt.mesh.position.x += pt.vx * dt;
      pt.mesh.position.y += pt.vy * dt;
      pt.mesh.position.z += pt.vz * dt;
      const ratio = pt.life / pt.maxLife;
      pt.mesh.scale.setScalar(Math.max(0.05, ratio * pt.baseScale));
    }
    this.renderer.render(this.scene, this.camera);
  }
}
