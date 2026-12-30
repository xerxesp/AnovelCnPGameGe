import { Filter, GlProgram } from 'pixi.js';

/**
 * Shared PixiJS v8 GLSL 300 es vertex shader matching FilterSystem output coordinates.
 */
const FILTER_VERT = `
in vec2 aPosition;
out vec2 vTextureCoord;

uniform vec4 uInputSize;
uniform vec4 uOutputFrame;
uniform vec4 uOutputTexture;

vec4 filterVertexPosition(void) {
  vec2 position = aPosition * uOutputFrame.zw + uOutputFrame.xy;
  position.x = position.x * (2.0 / uOutputTexture.x) - 1.0;
  position.y = position.y * (2.0 * uOutputTexture.z / uOutputTexture.y) - uOutputTexture.z;
  return vec4(position, 0.0, 1.0);
}

vec2 filterTextureCoord(void) {
  return aPosition * (uOutputFrame.zw * uInputSize.zw);
}

void main(void) {
  gl_Position = filterVertexPosition();
  vTextureCoord = filterTextureCoord();
}
`;

/**
 * Stage 3 Volumetric Harbor Fog & Nocturnal Veil Fragment Shader.
 * Renders continuous 3-octave fBM parallax mist ribbons and a restrained 1940s
 * lithograph atmospheric veil edge wash without circular blob seams.
 * Keeps center clear so woodcut linework, floating labels & tactical combat danger
 * zones remain crisp.
 */
const FOG_VEIL_FRAG = `
precision mediump float;

in vec2 vTextureCoord;
out vec4 finalColor;

uniform vec2 uResolution;
uniform vec2 uCameraOffset;
uniform vec2 uLanternUv;
uniform float uTime;
uniform float uFogIntensity;
uniform float uLampIntensity;
uniform float uDarknessAlpha;
uniform vec3 uFogColor;
uniform vec3 uVeilColor;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float valueNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbm(vec2 p) {
  float v = 0.0;
  float amp = 0.5;
  v += amp * valueNoise(p);
  p = p * 2.04 + vec2(7.1, 3.7);
  amp *= 0.5;
  v += amp * valueNoise(p);
  p = p * 2.02 + vec2(2.3, 11.9);
  amp *= 0.5;
  v += amp * valueNoise(p);
  return v;
}

void main(void) {
  vec2 uv = gl_FragCoord.xy / max(uResolution, vec2(1.0));
  vec2 centered = uv - vec2(0.5, 0.5);
  float aspect = uResolution.x / max(uResolution.y, 1.0);
  vec2 aspCentered = vec2(centered.x * aspect, centered.y);

  // Subtle horizontal harbor mist ribbons driven by camera parallax + smooth time
  vec2 fogUvA = vec2(uv.x * 2.6 + uCameraOffset.x * 0.00055 - uTime * 0.022, uv.y * 3.1 + uCameraOffset.y * 0.00045);
  vec2 fogUvB = vec2(uv.x * 4.4 + uCameraOffset.x * 0.00085 + uTime * 0.014, uv.y * 2.2 + uCameraOffset.y * 0.00062 + 4.3);

  float mistA = fbm(fogUvA);
  float mistB = fbm(fogUvB);
  float mistField = smoothstep(0.36, 0.88, mistA * 0.65 + mistB * 0.45);

  // Slightly thicker along top/bottom harbor horizon, clearer around central playfield
  float edgeBias = smoothstep(0.14, 0.82, length(aspCentered) * 0.92);
  float horizonBand = 0.55 + 0.45 * abs(uv.y - 0.5) * 2.0;

  // Detective lantern parts nearby fog softly for tactile spatial depth
  vec2 lDelta = (uv - uLanternUv) * vec2(aspect, 1.0);
  float lanternClear = smoothstep(0.06, 0.34, length(lDelta));

  float fogAlpha = mistField * uFogIntensity * (0.045 + 0.145 * edgeBias * horizonBand) * mix(0.38, 1.0, lanternClear);

  // Subtle nocturnal atmospheric veil along viewport margins (preserves crisp woodcut center)
  float veilEdge = smoothstep(0.34, 0.94, length(aspCentered) * 1.05);
  float veilAlpha = veilEdge * clamp(0.12 + uDarknessAlpha * 0.24, 0.1, 0.28);

  // Gentle warm brass scatter inside mist close to the lantern
  float lanternWarm = (1.0 - lanternClear) * uLampIntensity * uFogIntensity * mistField * 0.09;
  vec3 warmColor = vec3(0.95, 0.75, 0.42);

  vec3 col = mix(uFogColor, uVeilColor, clamp(veilAlpha / max(fogAlpha + veilAlpha, 0.0001), 0.0, 1.0));
  col = mix(col, warmColor, clamp(lanternWarm * 3.5, 0.0, 0.45));
  float outAlpha = clamp(fogAlpha + veilAlpha + lanternWarm, 0.0, 0.46);

  // Premultiplied alpha output expected by PixiJS v8 blend pipeline
  finalColor = vec4(col * outAlpha, outAlpha);
}
`;

/**
 * Stage 3 Etched Water & Rainwater Puddle Shimmer Fragment Shader.
 * Applied to visible pooled puddle/water sprites for animated woodcut horizontal
 * wave ripples and warm gaslamp specular glints on GPU.
 */
const WATER_SHIMMER_FRAG = `
precision mediump float;

in vec2 vTextureCoord;
out vec4 finalColor;

uniform float uTime;
uniform float uLampIntensity;
uniform vec2 uScale;
uniform vec3 uHighlightColor;

void main(void) {
  vec2 uv = vTextureCoord;
  vec2 c = (uv - 0.5) * 2.0;
  float r = length(c);
  if (r >= 1.0) {
    finalColor = vec4(0.0);
    return;
  }

  float mask = smoothstep(1.0, 0.25, r);
  float waveA = sin((c.y * 12.0 + sin(c.x * 5.0 + uTime * 1.4) * 0.9) - uTime * 2.1);
  float waveB = sin((c.y * 20.0 - cos(c.x * 7.5 - uTime * 1.1) * 0.65) + uTime * 1.5);
  float crest = smoothstep(0.58, 0.96, waveA * 0.62 + waveB * 0.38);

  // Subtle concentric raindrop pulse ring
  float ringPhase = fract(uTime * 0.42 + uScale.x * 0.13);
  float ringDist = abs(r - ringPhase * 0.88);
  float ring = smoothstep(0.08, 0.0, ringDist) * (1.0 - ringPhase) * 0.55;

  float sheen = (crest * 0.42 + ring) * mask * clamp(0.45 + uLampIntensity * 0.75, 0.35, 1.15);
  vec3 col = mix(vec3(0.58, 0.76, 0.88), uHighlightColor, clamp(uLampIntensity * 0.7, 0.15, 0.85));
  float alpha = clamp(sheen * 0.36, 0.0, 0.34);

  finalColor = vec4(col * alpha, alpha);
}
`;

export interface FogVeilShaderHandle {
  filter: Filter;
  update: (params: {
    width: number;
    height: number;
    camCenterX: number;
    camCenterY: number;
    lanternUvX: number;
    lanternUvY: number;
    timeSec: number;
    fogIntensity: number;
    lampIntensity: number;
    darknessAlpha: number;
    fogRgb: [number, number, number];
    veilRgb: [number, number, number];
  }) => void;
}

export interface WaterShimmerShaderHandle {
  filter: Filter;
  update: (timeSec: number, lampIntensity: number) => void;
}

export function createFogVeilShader(): FogVeilShaderHandle | null {
  try {
    const glProgram = GlProgram.from({
      vertex: FILTER_VERT,
      fragment: FOG_VEIL_FRAG,
    });

    const uniforms = {
      uResolution: new Float32Array([800, 600]),
      uCameraOffset: new Float32Array([0, 0]),
      uLanternUv: new Float32Array([0.5, 0.5]),
      uTime: 0,
      uFogIntensity: 0.45,
      uLampIntensity: 0.85,
      uDarknessAlpha: 0.35,
      uFogColor: new Float32Array([0.66, 0.74, 0.82]),
      uVeilColor: new Float32Array([0.04, 0.055, 0.08]),
    };

    const filter = new Filter({
      glProgram,
      resources: {
        fogVeilUniforms: {
          uResolution: { value: uniforms.uResolution, type: 'vec2<f32>' },
          uCameraOffset: { value: uniforms.uCameraOffset, type: 'vec2<f32>' },
          uLanternUv: { value: uniforms.uLanternUv, type: 'vec2<f32>' },
          uTime: { value: uniforms.uTime, type: 'f32' },
          uFogIntensity: { value: uniforms.uFogIntensity, type: 'f32' },
          uLampIntensity: { value: uniforms.uLampIntensity, type: 'f32' },
          uDarknessAlpha: { value: uniforms.uDarknessAlpha, type: 'f32' },
          uFogColor: { value: uniforms.uFogColor, type: 'vec3<f32>' },
          uVeilColor: { value: uniforms.uVeilColor, type: 'vec3<f32>' },
        },
      },
      resolution: 0.5,
      padding: 0,
    });

    return {
      filter,
      update: (p) => {
        const res = filter.resources.fogVeilUniforms.uniforms as typeof uniforms;
        res.uResolution[0] = p.width;
        res.uResolution[1] = p.height;
        res.uCameraOffset[0] = p.camCenterX;
        res.uCameraOffset[1] = p.camCenterY;
        res.uLanternUv[0] = p.lanternUvX;
        res.uLanternUv[1] = 1.0 - p.lanternUvY;
        res.uTime = p.timeSec;
        res.uFogIntensity = p.fogIntensity;
        res.uLampIntensity = p.lampIntensity;
        res.uDarknessAlpha = p.darknessAlpha;
        res.uFogColor[0] = p.fogRgb[0];
        res.uFogColor[1] = p.fogRgb[1];
        res.uFogColor[2] = p.fogRgb[2];
        res.uVeilColor[0] = p.veilRgb[0];
        res.uVeilColor[1] = p.veilRgb[1];
        res.uVeilColor[2] = p.veilRgb[2];
      },
    };
  } catch {
    return null;
  }
}

export function createWaterShimmerShader(): WaterShimmerShaderHandle | null {
  try {
    const glProgram = GlProgram.from({
      vertex: FILTER_VERT,
      fragment: WATER_SHIMMER_FRAG,
    });

    const scaleArr = new Float32Array([1, 1]);
    const highlightArr = new Float32Array([0.92, 0.74, 0.44]);

    const filter = new Filter({
      glProgram,
      resources: {
        waterShimmerUniforms: {
          uTime: { value: 0, type: 'f32' },
          uLampIntensity: { value: 0.85, type: 'f32' },
          uScale: { value: scaleArr, type: 'vec2<f32>' },
          uHighlightColor: { value: highlightArr, type: 'vec3<f32>' },
        },
      },
      resolution: 1,
      padding: 0,
    });

    return {
      filter,
      update: (timeSec, lampIntensity) => {
        const res = filter.resources.waterShimmerUniforms.uniforms as {
          uTime: number;
          uLampIntensity: number;
        };
        res.uTime = timeSec;
        res.uLampIntensity = lampIntensity;
      },
    };
  } catch {
    return null;
  }
}
