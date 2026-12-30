import {
  Application,
  Container,
  RenderTexture,
  Sprite,
  Texture,
  TilingSprite,
} from 'pixi.js';
import {
  createFogVeilShader,
  createWaterShimmerShader,
  type FogVeilShaderHandle,
  type WaterShimmerShaderHandle,
} from './pixiShaders';

export interface PixiPuddleShimmer {
  sx: number;
  sy: number;
  rx: number;
  ry: number;
  alpha: number;
}

export interface PixiLightCutout {
  sx: number;
  sy: number;
  radius: number;
  strength: number;
}

export interface PixiLightGlow {
  sx: number;
  sy: number;
  radius: number;
  color: string;
  alpha: number;
}

export interface PixiAtmosphereFrame {
  viewW: number;
  viewH: number;
  dt: number;
  now: number;
  camCenterX: number;
  camCenterY: number;
  camVelX: number;
  camVelY: number;
  zoom: number;
  playerScreenX: number;
  playerScreenY: number;
  fogIntensity: number;
  rainIntensity: number;
  lampIntensity: number;
  reducedMotion: boolean;
  /** Optional Stage 2 GPU darkness mask & additive light halo batching */
  darknessTint?: [number, number, number];
  darknessAlpha?: number;
  cutouts?: readonly PixiLightCutout[];
  glows?: readonly PixiLightGlow[];
  /** Stage 3 GPU GLSL water/puddle shimmer batch & dynamic sky/fog colors */
  puddles?: readonly PixiPuddleShimmer[];
  fogRgb?: [number, number, number];
}

interface ParsedColor {
  hex: number;
  alpha: number;
}

const colorCache = new Map<string, ParsedColor>();

function parseCssColor(input: string): ParsedColor {
  const cached = colorCache.get(input);
  if (cached) return cached;

  let hex = 0xf2b656;
  let alpha = 1;
  const s = input.trim();

  if (s.startsWith('#')) {
    const raw = s.slice(1);
    if (raw.length === 3) {
      const r = parseInt(raw[0] + raw[0], 16);
      const g = parseInt(raw[1] + raw[1], 16);
      const b = parseInt(raw[2] + raw[2], 16);
      hex = (r << 16) | (g << 8) | b;
    } else if (raw.length >= 6) {
      const parsed = parseInt(raw.slice(0, 6), 16);
      if (!Number.isNaN(parsed)) hex = parsed;
    }
  } else {
    const m = s.match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)/i);
    if (m) {
      const r = Math.max(0, Math.min(255, Math.round(Number(m[1]))));
      const g = Math.max(0, Math.min(255, Math.round(Number(m[2]))));
      const b = Math.max(0, Math.min(255, Math.round(Number(m[3]))));
      hex = (r << 16) | (g << 8) | b;
      if (m[4] !== undefined) {
        const a = Number(m[4]);
        if (!Number.isNaN(a)) alpha = Math.max(0, Math.min(1, a));
      }
    }
  }

  const out: ParsedColor = { hex, alpha };
  if (colorCache.size < 128) colorCache.set(input, out);
  return out;
}

function rgbTupleToHex(rgb: [number, number, number]): number {
  const r = Math.max(0, Math.min(255, Math.round(rgb[0])));
  const g = Math.max(0, Math.min(255, Math.round(rgb[1])));
  const b = Math.max(0, Math.min(255, Math.round(rgb[2])));
  return (r << 16) | (g << 8) | b;
}

interface FogBank {
  sprite: Sprite;
  baseSpeed: number;
  parallaxFactor: number;
  yFrac: number;
  seedOffset: number;
  radius: number;
}

interface MoteParticle {
  sprite: Sprite;
  x: number;
  y: number;
  vx: number;
  vy: number;
  phase: number;
  warm: boolean;
  scale: number;
}

interface RainDrop {
  sprite: Sprite;
  x: number;
  y: number;
  speed: number;
  len: number;
  depth: number;
  alpha: number;
}

interface AutumnLeaf {
  sprite: Sprite;
  speed: number;
  index: number;
  warm: boolean;
}

function makeSoftGlowTexture(size = 256): Texture {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (!ctx) return Texture.EMPTY;
  const half = size * 0.5;
  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.28, 'rgba(255,255,255,0.62)');
  grad.addColorStop(0.62, 'rgba(255,255,255,0.18)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return Texture.from(c);
}

/** Pre-baked radial cutout texture matching the exact Canvas 2D punchLight curve */
function makeLightCutoutTexture(size = 256): Texture {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (!ctx) return Texture.EMPTY;
  const half = size * 0.5;
  const grad = ctx.createRadialGradient(half, half, half * 0.08, half, half, half);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.55, 'rgba(255,255,255,0.54)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return Texture.from(c);
}

function makeRainStreakTexture(): Texture {
  const c = document.createElement('canvas');
  c.width = 6;
  c.height = 42;
  const ctx = c.getContext('2d');
  if (!ctx) return Texture.EMPTY;
  const grad = ctx.createLinearGradient(0, 0, 0, c.height);
  grad.addColorStop(0, 'rgba(255,255,255,0)');
  grad.addColorStop(0.42, 'rgba(255,255,255,0.82)');
  grad.addColorStop(1, 'rgba(255,255,255,0.2)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(2, 0, 2, c.height, 1);
  ctx.fill();
  return Texture.from(c);
}

function makeLeafTexture(): Texture {
  const c = document.createElement('canvas');
  c.width = 24;
  c.height = 12;
  const ctx = c.getContext('2d');
  if (!ctx) return Texture.EMPTY;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(1, 6);
  ctx.quadraticCurveTo(12, 0, 23, 6);
  ctx.quadraticCurveTo(12, 12, 1, 6);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(24, 14, 8, 0.35)';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(2, 6);
  ctx.lineTo(22, 6);
  ctx.stroke();
  return Texture.from(c);
}

function makeGrainTexture(size = 256): Texture {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (!ctx) return Texture.EMPTY;
  const img = ctx.createImageData(size, size);
  const data = img.data;
  let seed = 133791;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < data.length; i += 4) {
    const v = 90 + Math.floor(rand() * 140);
    data[i] = v;
    data[i + 1] = Math.max(0, v - 6);
    data[i + 2] = Math.max(0, v - 14);
    data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  // Subtle woodcut horizontal paper fibers
  ctx.strokeStyle = 'rgba(220, 206, 178, 0.14)';
  ctx.lineWidth = 0.6;
  for (let y = 2; y < size; y += 5) {
    ctx.beginPath();
    ctx.moveTo(0, y + (rand() - 0.5) * 1.4);
    ctx.lineTo(size, y + (rand() - 0.5) * 1.4);
    ctx.stroke();
  }
  return Texture.from(c);
}

function makeVignetteTexture(size = 512): Texture {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (!ctx) return Texture.EMPTY;
  const half = size * 0.5;
  const grad = ctx.createRadialGradient(half, half, size * 0.28, half, half, size * 0.58);
  grad.addColorStop(0, 'rgba(8, 10, 14, 0)');
  grad.addColorStop(0.68, 'rgba(8, 10, 14, 0.14)');
  grad.addColorStop(1, 'rgba(8, 10, 14, 0.44)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return Texture.from(c);
}

const RAIN_ANGLE_RAD = Math.atan2(0.24, 1);
const MOTE_COUNT = 42;
const RAIN_COUNT = 140;
const LEAF_COUNT = 14;
const MAX_CUTOUT_POOL = 96;
const MAX_GLOW_POOL = 192;
const MAX_PUDDLE_POOL = 64;

/**
 * PixiJS v8 GPU atmospheric & dynamic lighting overlay synced frame-for-frame with the 2D isometric map.
 * Stage 1: Parallax fog, lantern-lit rain, motes, autumn leaves, lithograph grain, printmaking vignette.
 * Stage 2: Half-res GPU RenderTexture darkness mask with 'erase' light cutouts + pooled additive light glow cones.
 */
export class PixiAtmosphereLayer {
  private app: Application | null = null;
  private disposed = false;
  private ready = false;
  private lastW = 0;
  private lastH = 0;
  private lastDpr = 1;
  private grainTick = 0;

  private textures: Texture[] = [];
  private glowTex: Texture = Texture.EMPTY;
  private cutoutTex: Texture = Texture.EMPTY;

  // Stage 2 GPU darkness cutout pass
  private lightRT: RenderTexture | null = null;
  private maskContainer: Container | null = null;
  private maskBg: Sprite | null = null;
  private maskDisplay: Sprite | null = null;
  private cutoutPool: Sprite[] = [];

  // Stage 2 GPU additive light halo batch
  private glowContainer: Container | null = null;
  private glowPool: Sprite[] = [];

  // Stage 3 GLSL volumetric fog/veil & shared puddle shimmer shader pass
  private fogVeilShader: FogVeilShaderHandle | null = null;
  private fogVeilSprite: Sprite | null = null;
  private waterShimmerShader: WaterShimmerShaderHandle | null = null;
  private shimmerSourceSprite: Sprite | null = null;
  private shimmerRT: RenderTexture | null = null;
  private puddleShimmerPool: Sprite[] = [];

  // Stage 1 atmosphere pools
  private fogBanks: FogBank[] = [];
  private motes: MoteParticle[] = [];
  private drops: RainDrop[] = [];
  private leaves: AutumnLeaf[] = [];
  private lanternHalo: Sprite | null = null;
  private grainSprite: TilingSprite | null = null;
  private vignetteSprite: Sprite | null = null;

  public get isReady(): boolean {
    return this.ready && !this.disposed;
  }

  public async init(host: HTMLElement): Promise<boolean> {
    if (this.disposed) return false;
    const width = Math.max(1, host.clientWidth || 800);
    const height = Math.max(1, host.clientHeight || 600);
    const dpr = Math.min(2, window.devicePixelRatio || 1);

    const app = new Application();
    try {
      await app.init({
        width,
        height,
        backgroundAlpha: 0,
        antialias: true,
        resolution: dpr,
        autoDensity: true,
        preference: 'webgl',
        powerPreference: 'high-performance',
        autoStart: false,
      });
    } catch {
      return false;
    }

    if (this.disposed) {
      app.destroy(true, { children: true, texture: true });
      return false;
    }

    app.ticker.stop();
    const canvas = app.canvas;
    canvas.className = 'pointer-events-none absolute inset-0 w-full h-full z-10';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.addEventListener('webglcontextlost', this.handleContextLost, { passive: false });
    host.appendChild(canvas);

    this.app = app;
    this.lastW = width;
    this.lastH = height;
    this.lastDpr = dpr;

    this.buildScene(app.stage, width, height);
    this.ready = true;
    return true;
  }

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
    this.ready = false;
  };

  private buildScene(stage: Container, width: number, height: number): void {
    const glowTex = makeSoftGlowTexture(256);
    const cutoutTex = makeLightCutoutTexture(256);
    const rainTex = makeRainStreakTexture();
    const leafTex = makeLeafTexture();
    const grainTex = makeGrainTexture(256);
    const vigTex = makeVignetteTexture(512);
    this.glowTex = glowTex;
    this.cutoutTex = cutoutTex;
    this.textures.push(glowTex, cutoutTex, rainTex, leafTex, grainTex, vigTex);

    // Layer 0 (Stage 2): Half-res GPU RenderTexture darkness mask with 'erase' cutouts
    const mw = Math.max(1, Math.ceil(width * 0.5));
    const mh = Math.max(1, Math.ceil(height * 0.5));
    const lightRT = RenderTexture.create({ width: mw, height: mh, resolution: 1 });
    this.lightRT = lightRT;

    const maskContainer = new Container();
    const maskBg = new Sprite(Texture.WHITE);
    maskBg.width = mw;
    maskBg.height = mh;
    maskBg.tint = 0x0b1018;
    maskContainer.addChild(maskBg);
    this.maskBg = maskBg;

    for (let i = 0; i < MAX_CUTOUT_POOL; i++) {
      const sp = new Sprite(cutoutTex);
      sp.anchor.set(0.5);
      sp.blendMode = 'erase';
      sp.visible = false;
      maskContainer.addChild(sp);
      this.cutoutPool.push(sp);
    }
    this.maskContainer = maskContainer;

    const maskDisplay = new Sprite(lightRT);
    maskDisplay.width = width;
    maskDisplay.height = height;
    maskDisplay.alpha = 0;
    stage.addChild(maskDisplay);
    this.maskDisplay = maskDisplay;

    // Layer 1 (Stage 2): Pooled GPU additive light glow cones & ground bounce spills
    const glowContainer = new Container();
    for (let i = 0; i < MAX_GLOW_POOL; i++) {
      const sp = new Sprite(glowTex);
      sp.anchor.set(0.5);
      sp.blendMode = 'add';
      sp.visible = false;
      glowContainer.addChild(sp);
      this.glowPool.push(sp);
    }
    stage.addChild(glowContainer);
    this.glowContainer = glowContainer;

    // Layer 1b (Stage 3): Shared 128x64 GLSL water/puddle shimmer texture stamped in 1 batch
    const waterShader = createWaterShimmerShader();
    if (waterShader) {
      const shimmerRT = RenderTexture.create({ width: 128, height: 64, resolution: 1 });
      const shimmerSrc = new Sprite(Texture.WHITE);
      shimmerSrc.width = 128;
      shimmerSrc.height = 64;
      shimmerSrc.filters = [waterShader.filter];
      this.waterShimmerShader = waterShader;
      this.shimmerRT = shimmerRT;
      this.shimmerSourceSprite = shimmerSrc;

      const puddleContainer = new Container();
      for (let i = 0; i < MAX_PUDDLE_POOL; i++) {
        const sp = new Sprite(shimmerRT);
        sp.anchor.set(0.5);
        sp.blendMode = 'add';
        sp.visible = false;
        puddleContainer.addChild(sp);
        this.puddleShimmerPool.push(sp);
      }
      stage.addChild(puddleContainer);
    }

    // Layer 2: Additive screen-space warm lantern halo shimmer
    const halo = new Sprite(glowTex);
    halo.anchor.set(0.5);
    halo.tint = 0xf4be64;
    halo.blendMode = 'add';
    halo.alpha = 0;
    stage.addChild(halo);
    this.lanternHalo = halo;

    // Layer 3 (Stage 3): GLSL volumetric harbor fog & nocturnal veil (replaces radial blobs)
    const fogShader = createFogVeilShader();
    if (fogShader) {
      const fogSprite = new Sprite(Texture.WHITE);
      fogSprite.width = width;
      fogSprite.height = height;
      fogSprite.filters = [fogShader.filter];
      stage.addChild(fogSprite);
      this.fogVeilShader = fogShader;
      this.fogVeilSprite = fogSprite;
    }

    // Legacy Stage 1 fog banks retained purely as fallback if GLSL fog shader fails to compile
    const fogContainer = new Container();
    for (let i = 0; i < 5; i++) {
      const sp = new Sprite(glowTex);
      sp.anchor.set(0.5);
      sp.tint = i % 2 === 0 ? 0xb6c8da : 0x9eb4c8;
      const radius = 290 + (i % 3) * 75;
      sp.width = radius * 2.2;
      sp.height = radius * 1.45;
      sp.alpha = 0;
      fogContainer.addChild(sp);
      this.fogBanks.push({
        sprite: sp,
        baseSpeed: 0.015 + i * 0.0055,
        parallaxFactor: 0.22 + i * 0.055,
        yFrac: 0.16 + i * 0.18,
        seedOffset: i * 337,
        radius,
      });
    }
    stage.addChild(fogContainer);

    // Layer 4: Floating luminous lantern & harbor mist motes
    const moteContainer = new Container();
    for (let i = 0; i < MOTE_COUNT; i++) {
      const warm = i % 3 !== 0;
      const sp = new Sprite(glowTex);
      sp.anchor.set(0.5);
      sp.blendMode = 'add';
      sp.tint = warm ? 0xf6cc78 : 0xa8c6d8;
      const baseSize = 7 + (i % 4) * 3.5;
      sp.width = baseSize;
      sp.height = baseSize;
      moteContainer.addChild(sp);
      this.motes.push({
        sprite: sp,
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 14,
        vy: -5 - Math.random() * 11,
        phase: Math.random() * Math.PI * 2,
        warm,
        scale: baseSize,
      });
    }
    stage.addChild(moteContainer);

    // Layer 5: Dual-depth slanted rain streaks reactive to lantern position
    const rainContainer = new Container();
    for (let i = 0; i < RAIN_COUNT; i++) {
      const depth = 0.35 + (i / RAIN_COUNT) * 0.65;
      const len = 13 + depth * 19;
      const sp = new Sprite(rainTex);
      sp.anchor.set(0.5, 0);
      sp.rotation = RAIN_ANGLE_RAD;
      sp.width = depth > 0.8 ? 1.5 : 1.05;
      sp.height = len;
      sp.alpha = 0;
      rainContainer.addChild(sp);
      this.drops.push({
        sprite: sp,
        x: Math.random() * (width + 180) - 20,
        y: Math.random() * (height + 80) - 40,
        speed: 360 + depth * 310,
        len,
        depth,
        alpha: 0.24 + depth * 0.36,
      });
    }
    stage.addChild(rainContainer);

    // Layer 6: Drifting 1940s autumn leaves
    const leafContainer = new Container();
    for (let i = 0; i < LEAF_COUNT; i++) {
      const warm = i % 2 === 0;
      const sp = new Sprite(leafTex);
      sp.anchor.set(0.5);
      sp.tint = warm ? 0xb87438 : 0x92562c;
      sp.width = 9.5;
      sp.height = 4.6;
      sp.alpha = warm ? 0.56 : 0.46;
      leafContainer.addChild(sp);
      this.leaves.push({
        sprite: sp,
        speed: 18 + (i % 5) * 6,
        index: i,
        warm,
      });
    }
    stage.addChild(leafContainer);

    // Layer 7: Archival lithograph paper grain
    const grain = new TilingSprite({
      texture: grainTex,
      width,
      height,
    });
    grain.alpha = 0.042;
    stage.addChild(grain);
    this.grainSprite = grain;

    // Layer 8: Printmaking vignette framing
    const vig = new Sprite(vigTex);
    vig.width = width;
    vig.height = height;
    vig.alpha = 0.92;
    stage.addChild(vig);
    this.vignetteSprite = vig;
  }

  public render(frame: PixiAtmosphereFrame): void {
    const app = this.app;
    if (!app || !this.ready || this.disposed) return;

    const {
      viewW,
      viewH,
      dt,
      now,
      camCenterX,
      camCenterY,
      camVelX,
      camVelY,
      zoom,
      playerScreenX,
      playerScreenY,
      fogIntensity,
      rainIntensity,
      lampIntensity,
      reducedMotion,
      darknessTint,
      darknessAlpha,
      cutouts,
      glows,
      puddles,
      fogRgb,
    } = frame;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (viewW !== this.lastW || viewH !== this.lastH || dpr !== this.lastDpr) {
      app.renderer.resolution = dpr;
      app.renderer.resize(viewW, viewH);
      this.lastW = viewW;
      this.lastH = viewH;
      this.lastDpr = dpr;
      const mw = Math.max(1, Math.ceil(viewW * 0.5));
      const mh = Math.max(1, Math.ceil(viewH * 0.5));
      if (this.lightRT) {
        this.lightRT.resize(mw, mh);
      }
      if (this.maskBg) {
        this.maskBg.width = mw;
        this.maskBg.height = mh;
      }
      if (this.maskDisplay) {
        this.maskDisplay.width = viewW;
        this.maskDisplay.height = viewH;
      }
      if (this.fogVeilSprite) {
        this.fogVeilSprite.width = viewW;
        this.fogVeilSprite.height = viewH;
      }
      if (this.grainSprite) {
        this.grainSprite.width = viewW;
        this.grainSprite.height = viewH;
      }
      if (this.vignetteSprite) {
        this.vignetteSprite.width = viewW;
        this.vignetteSprite.height = viewH;
      }
    }

    // 0. Stage 2 GPU darkness cutout pass (half-resolution RenderTexture)
    if (
      this.maskDisplay &&
      this.maskContainer &&
      this.maskBg &&
      this.lightRT &&
      darknessTint &&
      darknessAlpha !== undefined &&
      darknessAlpha > 0.005
    ) {
      this.maskDisplay.visible = true;
      this.maskDisplay.alpha = Math.min(1, darknessAlpha);
      this.maskBg.tint = rgbTupleToHex(darknessTint);

      const listLen = cutouts ? Math.min(cutouts.length, MAX_CUTOUT_POOL) : 0;
      for (let i = 0; i < MAX_CUTOUT_POOL; i++) {
        const sp = this.cutoutPool[i];
        if (i >= listLen || !cutouts) {
          sp.visible = false;
          continue;
        }
        const c = cutouts[i];
        sp.visible = true;
        sp.x = c.sx * 0.5;
        sp.y = c.sy * 0.5;
        sp.width = c.radius;
        sp.height = c.radius;
        sp.alpha = Math.max(0, Math.min(1, c.strength));
      }

      app.renderer.render({
        container: this.maskContainer,
        target: this.lightRT,
        clear: true,
        clearColor: [0, 0, 0, 0],
      });
    } else if (this.maskDisplay) {
      this.maskDisplay.visible = false;
    }

    // 1. Stage 2 GPU additive light glow cones & ground bounce spills
    const glowLen = glows ? Math.min(glows.length, MAX_GLOW_POOL) : 0;
    for (let i = 0; i < MAX_GLOW_POOL; i++) {
      const sp = this.glowPool[i];
      if (i >= glowLen || !glows) {
        sp.visible = false;
        continue;
      }
      const g = glows[i];
      const parsed = parseCssColor(g.color);
      const effectiveAlpha = Math.max(0, Math.min(1, parsed.alpha * g.alpha));
      if (effectiveAlpha < 0.004) {
        sp.visible = false;
        continue;
      }
      sp.visible = true;
      sp.x = g.sx;
      sp.y = g.sy;
      sp.width = g.radius * 2;
      sp.height = g.radius * 2;
      sp.tint = parsed.hex;
      sp.alpha = effectiveAlpha;
    }

    // 1b. Stage 3 GLSL water/puddle shimmer batch (single 128x64 shader pass -> pooled sprites)
    const puddleLen = puddles ? Math.min(puddles.length, MAX_PUDDLE_POOL) : 0;
    if (this.waterShimmerShader && this.shimmerSourceSprite && this.shimmerRT && puddleLen > 0) {
      this.waterShimmerShader.update(reducedMotion ? 0 : now * 0.001, lampIntensity);
      app.renderer.render({
        container: this.shimmerSourceSprite,
        target: this.shimmerRT,
        clear: true,
        clearColor: [0, 0, 0, 0],
      });
      for (let i = 0; i < MAX_PUDDLE_POOL; i++) {
        const sp = this.puddleShimmerPool[i];
        if (i >= puddleLen || !puddles) {
          sp.visible = false;
          continue;
        }
        const pd = puddles[i];
        sp.visible = true;
        sp.x = pd.sx;
        sp.y = pd.sy;
        sp.width = pd.rx * 2;
        sp.height = pd.ry * 2;
        sp.alpha = Math.max(0, Math.min(0.65, pd.alpha));
      }
    } else if (this.puddleShimmerPool.length > 0) {
      for (const sp of this.puddleShimmerPool) {
        sp.visible = false;
      }
    }

    // 2. Subtle breathing kerosene lantern bloom synced with player position
    if (this.lanternHalo) {
      const flicker = reducedMotion ? 1 : 0.92 + 0.08 * Math.sin(now * 0.0072);
      const r = 148 * zoom * flicker;
      this.lanternHalo.x = playerScreenX;
      this.lanternHalo.y = playerScreenY + 8 * zoom;
      this.lanternHalo.width = r * 2;
      this.lanternHalo.height = r * 1.85;
      this.lanternHalo.alpha = 0.14 * Math.max(0.35, lampIntensity) * flicker;
    }

    // 3. Stage 3 GLSL volumetric harbor fog & nocturnal veil (fallback to soft sprites if shader unavailable)
    if (this.fogVeilShader && this.fogVeilSprite) {
      this.fogVeilSprite.visible = true;
      const veilRgb: [number, number, number] = darknessTint
        ? [darknessTint[0] / 255, darknessTint[1] / 255, darknessTint[2] / 255]
        : [0.04, 0.055, 0.08];
      const fRgb: [number, number, number] = fogRgb
        ? [fogRgb[0] / 255, fogRgb[1] / 255, fogRgb[2] / 255]
        : [0.66, 0.74, 0.82];
      this.fogVeilShader.update({
        width: viewW * dpr,
        height: viewH * dpr,
        camCenterX,
        camCenterY,
        lanternUvX: playerScreenX / Math.max(1, viewW),
        lanternUvY: playerScreenY / Math.max(1, viewH),
        timeSec: reducedMotion ? 0 : now * 0.001,
        fogIntensity,
        lampIntensity,
        darknessAlpha: darknessAlpha ?? 0.35,
        fogRgb: fRgb,
        veilRgb,
      });
      for (const bank of this.fogBanks) {
        bank.sprite.visible = false;
      }
    } else {
      const spanW = viewW + 640;
      const showFog = fogIntensity > 0.06;
      for (const bank of this.fogBanks) {
        bank.sprite.visible = showFog;
        if (!showFog) continue;
        const pShift = (-camCenterX * bank.parallaxFactor) % spanW;
        const rawX =
          (reducedMotion ? bank.seedOffset : now * bank.baseSpeed + bank.seedOffset) + pShift;
        const x = ((rawX % spanW) + spanW) % spanW - 320;
        const yShift = Math.sin(camCenterY * 0.004 + bank.seedOffset) * 14;
        bank.sprite.x = x;
        bank.sprite.y = viewH * bank.yFrac + yShift;
        bank.sprite.alpha = 0.082 * fogIntensity;
      }
    }

    // 4. Floating lantern & harbor mist motes
    for (const m of this.motes) {
      m.sprite.visible = !reducedMotion;
      if (reducedMotion) continue;
      m.x += m.vx * dt - camVelX * 0.32;
      m.y += m.vy * dt - camVelY * 0.32;
      if (m.y < -16) {
        m.y = viewH + 12;
        m.x = Math.random() * viewW;
      }
      if (m.x < -16) m.x = viewW + 12;
      if (m.x > viewW + 16) m.x = -12;
      const twinkle = 0.35 + 0.65 * Math.sin(now * 0.0024 + m.phase);
      m.sprite.x = m.x;
      m.sprite.y = m.y;
      m.sprite.alpha =
        twinkle * (m.warm ? 0.36 * Math.max(0.25, lampIntensity) : 0.22 * fogIntensity);
    }

    // 5. Dual-depth slanted harbor rain streaks catching lantern light
    const activeDrops =
      !reducedMotion && rainIntensity > 0.06 ? Math.floor(this.drops.length * rainIntensity) : 0;
    const lanternLitR = 140 * zoom;
    for (let i = 0; i < this.drops.length; i++) {
      const drop = this.drops[i];
      if (i >= activeDrops) {
        drop.sprite.visible = false;
        continue;
      }
      drop.sprite.visible = true;
      drop.x -= drop.speed * 0.24 * dt + camVelX * (0.18 + drop.depth * 0.25);
      drop.y += drop.speed * dt - camVelY * (0.18 + drop.depth * 0.25);
      if (drop.y > viewH + 30 || drop.x < -36 || drop.x > viewW + 190) {
        drop.x = Math.random() * (viewW + 200) - 20;
        drop.y = -28 - Math.random() * 90;
      }
      const dx = drop.x - playerScreenX;
      const dy = drop.y - playerScreenY;
      const lit = dx * dx + dy * dy < lanternLitR * lanternLitR;
      drop.sprite.x = drop.x;
      drop.sprite.y = drop.y;
      drop.sprite.tint = lit ? 0xf6d086 : drop.depth > 0.72 ? 0xc4d8ec : 0x9eb4c8;
      drop.sprite.alpha = drop.alpha * rainIntensity * (lit ? 1.25 : 0.88);
    }

    // 6. Drifting autumn leaves
    for (const leaf of this.leaves) {
      leaf.sprite.visible = !reducedMotion;
      if (reducedMotion) continue;
      const i = leaf.index;
      leaf.sprite.x =
        viewW * 1.4 - ((now * 0.001 * leaf.speed + i * 197) % (viewW + 180)) - 90;
      leaf.sprite.y =
        ((i * 113 + now * 0.022 * (0.7 + (i % 3) * 0.25) + Math.sin(now * 0.0018 + i) * 26) %
          (viewH + 60)) -
        30;
      leaf.sprite.rotation = now * 0.002 + i * 1.3;
    }

    // 7. Subtle tactile archival grain jitter (slow 12fps cadence like vintage lithograph print)
    if (this.grainSprite && !reducedMotion) {
      this.grainTick += dt;
      if (this.grainTick > 0.085) {
        this.grainTick = 0;
        this.grainSprite.tilePosition.x = Math.floor(Math.random() * 256);
        this.grainSprite.tilePosition.y = Math.floor(Math.random() * 256);
      }
    }

    app.render();
  }

  public setVisible(visible: boolean): void {
    const canvas = this.app?.canvas;
    if (!canvas) return;
    canvas.style.display = visible ? '' : 'none';
  }

  public destroy(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.ready = false;
    const app = this.app;
    this.app = null;
    if (this.lightRT) {
      try {
        this.lightRT.destroy(true);
      } catch {
        // ignore
      }
      this.lightRT = null;
    }
    if (this.shimmerRT) {
      try {
        this.shimmerRT.destroy(true);
      } catch {
        // ignore
      }
      this.shimmerRT = null;
    }
    if (app) {
      try {
        app.canvas.removeEventListener('webglcontextlost', this.handleContextLost);
        app.canvas.remove();
        app.destroy(true, { children: true, texture: true });
      } catch {
        // ignore teardown errors
      }
    }
    this.textures = [];
    this.glowTex = Texture.EMPTY;
    this.cutoutTex = Texture.EMPTY;
    this.maskContainer = null;
    this.maskBg = null;
    this.maskDisplay = null;
    this.cutoutPool = [];
    this.glowContainer = null;
    this.glowPool = [];
    this.fogVeilShader = null;
    this.fogVeilSprite = null;
    this.waterShimmerShader = null;
    this.shimmerSourceSprite = null;
    this.puddleShimmerPool = [];
    this.fogBanks = [];
    this.motes = [];
    this.drops = [];
    this.leaves = [];
    this.lanternHalo = null;
    this.grainSprite = null;
    this.vignetteSprite = null;
  }
}
