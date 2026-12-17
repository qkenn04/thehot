import { clamp, LENTICULAR_DEFAULTS, type LenticularDefaults } from "./lenticularMath";

export type LenticularCardSource = {
  readonly src: string;
  readonly flipSrc: string;
};

export type LenticularRenderState = {
  readonly scrollIndex: number;
  readonly activeIndex: number;
  readonly hoverAmount: number;
  readonly turn: number;
  readonly pointerY: number;
  readonly cardWidth: number;
  readonly gap: number;
};

type CardTextures = {
  texA: WebGLTexture | null;
  texB: WebGLTexture | null;
  aspectA: number;
  aspectB: number;
};

type UniformLocations = {
  uCardX: WebGLUniformLocation | null;
  uScale: WebGLUniformLocation | null;
  uTiltY: WebGLUniformLocation | null;
  uTiltX: WebGLUniformLocation | null;
  uLift: WebGLUniformLocation | null;
  uPerspective: WebGLUniformLocation | null;
  uViewport: WebGLUniformLocation | null;
  uCardSize: WebGLUniformLocation | null;
  uPad: WebGLUniformLocation | null;
  uTexA: WebGLUniformLocation | null;
  uTexB: WebGLUniformLocation | null;
  uHasA: WebGLUniformLocation | null;
  uHasB: WebGLUniformLocation | null;
  uAspectA: WebGLUniformLocation | null;
  uAspectB: WebGLUniformLocation | null;
  uRadius: WebGLUniformLocation | null;
  uStrips: WebGLUniformLocation | null;
  uSweep: WebGLUniformLocation | null;
  uRefraction: WebGLUniformLocation | null;
  uRidge: WebGLUniformLocation | null;
  uFoil: WebGLUniformLocation | null;
  uFoilScale: WebGLUniformLocation | null;
  uTurn: WebGLUniformLocation | null;
  uHover: WebGLUniformLocation | null;
  uShadow: WebGLUniformLocation | null;
  uDim: WebGLUniformLocation | null;
  uBgColor: WebGLUniformLocation | null;
  uPlaceholderColor: WebGLUniformLocation | null;
};

const QUAD_PADDING_PX = 56;

const VERTEX_SHADER = `#version 300 es
precision highp float;

layout(location = 0) in vec2 aQuad;

uniform float uCardX;
uniform float uScale;
uniform float uTiltY;
uniform float uTiltX;
uniform float uLift;
uniform float uPerspective;
uniform vec2 uViewport;
uniform vec2 uCardSize;
uniform float uPad;

out vec2 vCardPos;
out vec2 vUv;

void main() {
  vec2 paddedHalf = uCardSize * 0.5 + vec2(uPad);
  vec2 localPos = aQuad * paddedHalf;
  vCardPos = localPos;
  vUv = localPos / uCardSize + vec2(0.5);

  vec2 scaled = localPos * uScale;
  float cosY = cos(uTiltY);
  float sinY = sin(uTiltY);
  float cosX = cos(uTiltX);
  float sinX = sin(uTiltX);

  float x1 = scaled.x * cosY;
  float z1 = scaled.x * sinY;
  float y2 = scaled.y * cosX - z1 * sinX;
  float z2 = scaled.y * sinX + z1 * cosX;

  float wx = x1 + uCardX;
  float wy = y2 - uLift * 0.14;
  float wz = z2 + uLift;

  float w = max(0.05, (uPerspective - wz) / uPerspective);
  gl_Position = vec4(wx / (uViewport.x * 0.5), -wy / (uViewport.y * 0.5), 0.0, w);
}
`;

const FRAGMENT_SHADER = `#version 300 es
precision highp float;

in vec2 vCardPos;
in vec2 vUv;

uniform sampler2D uTexA;
uniform sampler2D uTexB;
uniform float uHasA;
uniform float uHasB;
uniform float uAspectA;
uniform float uAspectB;
uniform vec2 uCardSize;
uniform float uRadius;
uniform float uStrips;
uniform float uSweep;
uniform float uRefraction;
uniform float uRidge;
uniform float uFoil;
uniform float uFoilScale;
uniform float uTurn;
uniform float uHover;
uniform float uLift;
uniform float uShadow;
uniform float uDim;
uniform vec3 uBgColor;
uniform vec3 uPlaceholderColor;

out vec4 outColor;

float sdRoundedBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + vec2(r);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

vec2 coverUv(vec2 uv, float cardAspect, float imgAspect) {
  vec2 res = uv;
  if (imgAspect > cardAspect) {
    float scale = cardAspect / max(0.001, imgAspect);
    res.x = (uv.x - 0.5) * scale + 0.5;
  } else {
    float scale = imgAspect / max(0.001, cardAspect);
    res.y = (uv.y - 0.5) * scale + 0.5;
  }
  return clamp(res, vec2(0.002), vec2(0.998));
}

void main() {
  float cardDist = sdRoundedBox(vCardPos, uCardSize * 0.5, uRadius);
  float cardAlpha = 1.0 - smoothstep(-0.85, 0.85, cardDist);

  float liftNorm = clamp(uLift / 40.0, 0.0, 1.0);
  vec2 shadowOffset = vec2(0.0, 10.0 + liftNorm * 14.0);
  vec2 shadowHalf = uCardSize * 0.5 * vec2(0.96, 0.97);
  float shadowDist = sdRoundedBox(vCardPos - shadowOffset, shadowHalf, uRadius);
  float blur = 16.0 + liftNorm * 18.0;
  float shadowAlpha = uShadow * (0.28 + 0.45 * liftNorm) * exp(-max(shadowDist, 0.0) / blur) * (1.0 - cardAlpha * 0.85);

  float finalAlpha = clamp(cardAlpha + shadowAlpha * (1.0 - cardAlpha), 0.0, 1.0);
  if (finalAlpha < 0.002) {
    discard;
  }

  float stripCoord = clamp(vUv.x, 0.0, 1.0) * uStrips;
  float stripIndex = floor(stripCoord);
  float stripPos = (stripIndex + 0.5) / uStrips;
  float ribPhase = fract(stripCoord);
  float ribSigned = ribPhase * 2.0 - 1.0;

  float s = max(0.0, uSweep);
  float span = max(0.2, 1.0 - min(s, 1.2) * 0.65);
  float lag = (1.0 - stripPos) * s;
  float localTurn = clamp((uTurn * (span + s) - lag) / span, 0.0, 1.0);
  float mixT = smoothstep(0.0, 1.0, clamp(localTurn * 1.35 - ribPhase * 0.35, 0.0, 1.0));

  float activity = max(uHover * 0.35, sin(localTurn * 3.14159265));
  float refractShift = (ribSigned * 0.011 + (uTurn - 0.5) * 0.045) * uRefraction * activity;

  float cardAspect = uCardSize.x / max(1.0, uCardSize.y);
  vec2 uvA = coverUv(vUv + vec2(refractShift * (0.4 + localTurn), 0.0), cardAspect, uAspectA);
  vec2 uvB = coverUv(vUv - vec2(refractShift * (0.4 + (1.0 - localTurn)), 0.0), cardAspect, uAspectB);

  vec3 colA = uHasA > 0.5 ? texture(uTexA, uvA).rgb : uPlaceholderColor;
  vec3 colB = uHasB > 0.5 ? texture(uTexB, uvB).rgb : colA;
  vec3 cardRgb = mix(colA, colB, mixT);

  float ribNormal = cos(ribSigned * 1.5707963);
  float ribShade = mix(1.0, 0.88 + 0.16 * ribNormal, uRidge * activity);
  float glint = pow(max(0.0, 1.0 - abs(ribSigned - (localTurn * 2.0 - 1.0)) * 2.4), 4.0) * 0.28 * uRidge * sin(localTurn * 3.14159265);
  cardRgb = cardRgb * ribShade + vec3(glint);

  float foilPhase = (vUv.x * 0.85 + vUv.y * 0.30) * (uFoilScale * 0.32) + uTurn * 1.45 + ribSigned * 0.14;
  vec3 rainbow = 0.5 + 0.5 * cos(6.2831853 * (foilPhase + vec3(0.0, 0.33, 0.67)));
  float turnBand = sin(localTurn * 3.14159265);
  float foilStrength = uFoil * (0.68 * turnBand + 0.14 * smoothstep(0.45, 1.0, localTurn) * uHover) * (0.5 + 0.5 * ribNormal);
  cardRgb = clamp(cardRgb + (rainbow - vec3(0.18)) * foilStrength * 0.62, 0.0, 1.0);

  cardRgb = mix(uBgColor, cardRgb, uDim);

  float borderMask = smoothstep(-1.5, -0.5, cardDist) * (1.0 - smoothstep(-0.5, 0.5, cardDist));
  cardRgb = mix(cardRgb, vec3(0.22, 0.22, 0.25), borderMask * 0.6);

  vec3 blended = mix(vec3(0.0), cardRgb, cardAlpha / max(finalAlpha, 0.0001));
  outColor = vec4(blended, finalAlpha);
}
`;

function compileShader(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function createProgram(gl: WebGL2RenderingContext): WebGLProgram | null {
  const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
  if (!vs || !fs) {
    if (vs) gl.deleteShader(vs);
    if (fs) gl.deleteShader(fs);
    return null;
  }
  const program = gl.createProgram();
  if (!program) {
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    return null;
  }
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }
  return program;
}

function createPlaceholderTexture(gl: WebGL2RenderingContext): WebGLTexture {
  const tex = gl.createTexture();
  if (!tex) {
    throw new Error("WebGL2 texture allocation failed");
  }
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  const pixel = new Uint8Array([24, 24, 27, 255]);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
  return tex;
}

function uploadImageTexture(
  gl: WebGL2RenderingContext,
  texture: WebGLTexture,
  source: HTMLImageElement | ImageBitmap,
  width: number,
  height: number,
): number {
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.generateMipmap(gl.TEXTURE_2D);
  return width / Math.max(1, height);
}

async function decodeTexture(url: string, targetWidth: number, signal: AbortSignal) {
  if (typeof createImageBitmap === "function") {
    try {
      const response = await fetch(url, { signal });
      if (response.ok) {
        const source = await createImageBitmap(await response.blob(), {
          resizeWidth: targetWidth,
          resizeQuality: "medium",
        });
        return { source, width: source.width, height: source.height, close: () => source.close() };
      }
    } catch {
      signal.throwIfAborted();
    }
  }

  const source = new Image();
  source.decoding = "async";
  source.src = url;
  await source.decode();
  return { source, width: source.naturalWidth, height: source.naturalHeight, close: () => {} };
}

export class LenticularRenderer {
  private readonly gl: WebGL2RenderingContext;
  private readonly program: WebGLProgram;
  private readonly vao: WebGLVertexArrayObject;
  private readonly vbo: WebGLBuffer;
  private readonly uniforms: UniformLocations;
  private readonly cardTextures: CardTextures[];
  private readonly placeholder: WebGLTexture;
  private readonly defaults: LenticularDefaults;
  private readonly onTextureReady: () => void;
  private readonly textureLoads = new AbortController();
  private destroyed = false;
  private viewportWidth = 1;
  private viewportHeight = 1;

  private constructor(params: {
    gl: WebGL2RenderingContext;
    program: WebGLProgram;
    vao: WebGLVertexArrayObject;
    vbo: WebGLBuffer;
    cards: readonly LenticularCardSource[];
    defaults: LenticularDefaults;
    onTextureReady: () => void;
  }) {
    this.gl = params.gl;
    this.program = params.program;
    this.vao = params.vao;
    this.vbo = params.vbo;
    this.defaults = params.defaults;
    this.onTextureReady = params.onTextureReady;

    const g = this.gl;
    const p = this.program;
    this.uniforms = {
      uCardX: g.getUniformLocation(p, "uCardX"),
      uScale: g.getUniformLocation(p, "uScale"),
      uTiltY: g.getUniformLocation(p, "uTiltY"),
      uTiltX: g.getUniformLocation(p, "uTiltX"),
      uLift: g.getUniformLocation(p, "uLift"),
      uPerspective: g.getUniformLocation(p, "uPerspective"),
      uViewport: g.getUniformLocation(p, "uViewport"),
      uCardSize: g.getUniformLocation(p, "uCardSize"),
      uPad: g.getUniformLocation(p, "uPad"),
      uTexA: g.getUniformLocation(p, "uTexA"),
      uTexB: g.getUniformLocation(p, "uTexB"),
      uHasA: g.getUniformLocation(p, "uHasA"),
      uHasB: g.getUniformLocation(p, "uHasB"),
      uAspectA: g.getUniformLocation(p, "uAspectA"),
      uAspectB: g.getUniformLocation(p, "uAspectB"),
      uRadius: g.getUniformLocation(p, "uRadius"),
      uStrips: g.getUniformLocation(p, "uStrips"),
      uSweep: g.getUniformLocation(p, "uSweep"),
      uRefraction: g.getUniformLocation(p, "uRefraction"),
      uRidge: g.getUniformLocation(p, "uRidge"),
      uFoil: g.getUniformLocation(p, "uFoil"),
      uFoilScale: g.getUniformLocation(p, "uFoilScale"),
      uTurn: g.getUniformLocation(p, "uTurn"),
      uHover: g.getUniformLocation(p, "uHover"),
      uShadow: g.getUniformLocation(p, "uShadow"),
      uDim: g.getUniformLocation(p, "uDim"),
      uBgColor: g.getUniformLocation(p, "uBgColor"),
      uPlaceholderColor: g.getUniformLocation(p, "uPlaceholderColor"),
    };

    this.placeholder = createPlaceholderTexture(g);
    this.cardTextures = params.cards.map(() => ({
      texA: null,
      texB: null,
      aspectA: params.defaults.aspectRatio,
      aspectB: params.defaults.aspectRatio,
    }));
  }

  static create(params: {
    canvas: HTMLCanvasElement;
    cards: readonly LenticularCardSource[];
    defaults?: LenticularDefaults;
    onTextureReady: () => void;
  }): LenticularRenderer | null {
    const gl = params.canvas.getContext("webgl2", {
      alpha: true,
      antialias: true,
      powerPreference: "high-performance",
      premultipliedAlpha: false,
    });
    if (!gl) return null;

    const program = createProgram(gl);
    if (!program) return null;

    const vao = gl.createVertexArray();
    const vbo = gl.createBuffer();
    if (!vao || !vbo) {
      if (vao) gl.deleteVertexArray(vao);
      if (vbo) gl.deleteBuffer(vbo);
      gl.deleteProgram(program);
      return null;
    }

    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    const vertices = new Float32Array([
      -1, -1,
       1, -1,
      -1,  1,
       1,  1,
    ]);
    gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);

    return new LenticularRenderer({
      gl,
      program,
      vao,
      vbo,
      cards: params.cards,
      defaults: params.defaults ?? LENTICULAR_DEFAULTS,
      onTextureReady: params.onTextureReady,
    });
  }

  async loadTextures(cards: readonly LenticularCardSource[], priorityIndex: number): Promise<void> {
    const order = cards
      .map((_, index) => index)
      .sort((a, b) => Math.abs(a - priorityIndex) - Math.abs(b - priorityIndex));
    const [first, ...rest] = order;
    if (first === undefined) return;
    const queue = [
      { index: first, front: true, url: cards[first].src },
      { index: first, front: false, url: cards[first].flipSrc },
      ...rest.map((index) => ({ index, front: true, url: cards[index].src })),
      ...rest.map((index) => ({ index, front: false, url: cards[index].flipSrc })),
    ];

    const targetWidth = Math.round(this.defaults.cardWidth * this.defaults.maxDpr);
    for (const { index, front, url } of queue) {
      if (this.destroyed) return;

      let decoded;
      try {
        decoded = await decodeTexture(url, targetWidth, this.textureLoads.signal);
      } catch {
        continue;
      }
      if (!this.destroyed) {
        await new Promise<void>((resolve) => {
          const signal = this.textureLoads.signal;
          const frame = window.requestAnimationFrame(() => {
            signal.removeEventListener("abort", cancel);
            resolve();
          });
          const cancel = () => {
            window.cancelAnimationFrame(frame);
            resolve();
          };
          signal.addEventListener("abort", cancel, { once: true });
        });
      }

      try {
        if (this.destroyed) return;
        const entry = this.cardTextures[index];
        const { source, width, height } = decoded;
        const texture = this.gl.createTexture();
        if (!texture) continue;
        if (front) entry.texA = texture;
        else entry.texB = texture;
        const aspect = uploadImageTexture(this.gl, texture, source, width, height);
        if (front) entry.aspectA = aspect;
        else entry.aspectB = aspect;
        this.onTextureReady();
      } finally {
        decoded.close();
      }
    }
  }

  resize(cssWidth: number, cssHeight: number, dpr: number): void {
    if (this.destroyed) return;
    const clampedDpr = clamp(dpr, 1, this.defaults.maxDpr);
    const width = Math.max(1, Math.round(cssWidth * clampedDpr));
    const height = Math.max(1, Math.round(cssHeight * clampedDpr));
    const canvas = this.gl.canvas;
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    this.viewportWidth = Math.max(1, cssWidth);
    this.viewportHeight = Math.max(1, cssHeight);
    this.gl.viewport(0, 0, width, height);
  }

  render(state: LenticularRenderState): void {
    if (this.destroyed) return;
    const gl = this.gl;
    const u = this.uniforms;
    const d = this.defaults;
    const cardHeight = state.cardWidth / d.aspectRatio;
    const stepPx = state.cardWidth + state.gap;

    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    gl.useProgram(this.program);
    gl.bindVertexArray(this.vao);

    gl.uniform2f(u.uViewport, this.viewportWidth, this.viewportHeight);
    gl.uniform2f(u.uCardSize, state.cardWidth, cardHeight);
    gl.uniform1f(u.uPad, QUAD_PADDING_PX);
    gl.uniform1f(u.uPerspective, d.perspective);
    gl.uniform1f(u.uRadius, d.borderRadius);
    gl.uniform1f(u.uStrips, d.strips);
    gl.uniform1f(u.uSweep, d.sweep);
    gl.uniform1f(u.uRefraction, d.refraction);
    gl.uniform1f(u.uRidge, d.ridge);
    gl.uniform1f(u.uFoil, d.foil);
    gl.uniform1f(u.uFoilScale, d.foilScale);
    gl.uniform1f(u.uShadow, d.shadow);
    gl.uniform3f(u.uBgColor, 9 / 255, 9 / 255, 11 / 255);
    gl.uniform3f(u.uPlaceholderColor, 24 / 255, 24 / 255, 27 / 255);

    const drawOrder = this.cardTextures
      .map((_, i) => i)
      .sort((a, b) => Math.abs(b - state.scrollIndex) - Math.abs(a - state.scrollIndex));

    for (const index of drawOrder) {
      const tex = this.cardTextures[index];
      if (!tex) continue;

      const dist = Math.abs(index - state.scrollIndex);
      const focusWeight = clamp(1 - dist, 0, 1);
      const isActiveCard = index === state.activeIndex;
      const cardHover = isActiveCard ? state.hoverAmount : 0;
      const scale = d.inactiveScale + (1 - d.inactiveScale) * focusWeight;
      const dim = d.inactiveDim + (1 - d.inactiveDim) * Math.max(focusWeight, cardHover);
      const cardTurn = isActiveCard ? state.turn : 0;
      const lift = d.lift * cardHover;
      const tiltRad = (d.tilt * Math.PI) / 180;
      const tiltY = (cardTurn * 2 - 1) * tiltRad * cardHover;
      const tiltX = clamp(state.pointerY, -0.5, 0.5) * (tiltRad * 0.45) * cardHover;

      gl.uniform1f(u.uCardX, (index - state.scrollIndex) * stepPx);
      gl.uniform1f(u.uScale, scale);
      gl.uniform1f(u.uTiltY, tiltY);
      gl.uniform1f(u.uTiltX, tiltX);
      gl.uniform1f(u.uLift, lift);
      gl.uniform1f(u.uTurn, cardTurn);
      gl.uniform1f(u.uHover, cardHover);
      gl.uniform1f(u.uDim, dim);
      gl.uniform1f(u.uHasA, tex.texA ? 1 : 0);
      gl.uniform1f(u.uHasB, tex.texB ? 1 : 0);
      gl.uniform1f(u.uAspectA, tex.aspectA);
      gl.uniform1f(u.uAspectB, tex.aspectB);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, tex.texA ?? this.placeholder);
      gl.uniform1i(u.uTexA, 0);

      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, tex.texB ?? this.placeholder);
      gl.uniform1i(u.uTexB, 1);

      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }

    gl.bindVertexArray(null);
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.textureLoads.abort();
    const gl = this.gl;
    for (const entry of this.cardTextures) {
      gl.deleteTexture(entry.texA);
      gl.deleteTexture(entry.texB);
    }
    gl.deleteTexture(this.placeholder);
    gl.deleteBuffer(this.vbo);
    gl.deleteVertexArray(this.vao);
    gl.deleteProgram(this.program);
  }
}
