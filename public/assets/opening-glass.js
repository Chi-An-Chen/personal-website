import './vendor/react-18.3.1.js';

const vertexSource = `
attribute vec2 position;
void main() {
  gl_Position = vec4(position, 0.0, 1.0);
}
`;

const fragmentSource = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 resolution;
uniform float seconds;
uniform sampler2D lattice;

// The site's paper, raised surface and mint accent, in sRGB.
const vec3 paper = vec3(11.0, 15.0, 20.0) / 255.0;
const vec3 raised = vec3(27.0, 39.0, 46.0) / 255.0;
const vec3 mint = vec3(142.0, 218.0, 205.0) / 255.0;
const float paneCount = 12.0;

vec2 noisePair(vec2 p) {
  vec2 f = fract(p);
  vec2 eased = f * f * (3.0 - 2.0 * f);
  return texture2D(lattice, (floor(p) + eased + 0.5) / 256.0).ra;
}

vec2 fbm(vec2 p) {
  // Three octaves. Rotation avoids alignment with the glass.
  const mat2 octave = mat2(1.73, 1.06, -1.06, 1.73);
  vec2 sum = 0.56 * noisePair(p);
  p = octave * p + vec2(31.4, 19.7);
  sum += 0.29 * noisePair(p);
  p = octave * p + vec2(11.6, 43.1);
  return sum + 0.15 * noisePair(p);
}

vec3 fluid(vec2 uv) {
  float aspect = resolution.x / resolution.y;
  vec2 p = (uv - vec2(0.67, 0.62)) * vec2(aspect, 1.0) / sqrt(aspect);
  vec2 first = fbm(1.44 * p + vec2(13.8, 7.4) + seconds * vec2(0.044, -0.029)) - 0.5;
  vec2 second = fbm(1.83 * p + 1.88 * first + vec2(4.3, 23.1)
                    + seconds * vec2(-0.031, 0.021)) - 0.5;
  vec2 field = fbm(2.25 * p + 2.42 * second + vec2(19.1, 11.5)
                   + seconds * vec2(0.013, 0.039));

  float fold = uv.y - (0.29 + 0.47 * uv.x)
             + 0.84 * second.y + 0.61 * (field.x - 0.5);
  float plume = 1.0 - smoothstep(0.04, 0.40, abs(fold));
  float crest = 1.0 - smoothstep(0.012, 0.155, abs(fold + 0.055 * (field.y - 0.5)));
  float curl = 1.0 - smoothstep(0.018, 0.11, abs(fold + 0.22 + 0.21 * (field.y - 0.5)));
  float light = smoothstep(0.04, 1.04, 0.73 * uv.x + 0.40 * uv.y);
  vec3 base = mix(paper, raised, 0.24 + 0.53 * light + 0.15 * field.y);
  float ink = light * (0.045 + 0.19 * plume + 0.49 * crest + 0.13 * curl
                     + 0.17 * smoothstep(0.30, 0.70, field.x));
  return mix(base, mint, ink);
}

void main() {
  vec2 uv = gl_FragCoord.xy / resolution;
  float pane = floor(uv.x * paneCount);
  float local = fract(uv.x * paneCount);
  float arc = local * 2.0 - 1.0;
  float grain = fract((pane + 1.3) * (0.271 * pane + 0.617));
  float tilt = fract((pane + 0.7) * 0.618034) - 0.5;

  // Bend the viewing ray through each cylindrical face before sampling the fluid.
  vec2 normal = normalize(vec2(0.82 * arc + 0.22 * tilt, 1.0));
  vec2 ray = refract(vec2(0.0, -1.0), normal, 1.0 / 1.50);
  float travel = (0.94 + 0.40 * grain) * ray.x / -ray.y;
  float shift = (travel + 0.94 * (grain - 0.5)) / paneCount;
  vec3 color = fluid(uv + vec2(shift, 0.0));

  // A narrow polished edge and a broad, shallow shadow follow the lens profile.
  float pixel = paneCount / resolution.x;
  float rim = 1.0 - smoothstep(0.35 * pixel, 1.75 * pixel, local);
  float lip = smoothstep(1.0 - 2.0 * pixel, 1.0, local);
  float shoulder = (1.0 - smoothstep(0.0, 0.22, local)) * (0.3 + 0.7 * uv.x);
  color = mix(color, paper, 0.12 * arc * arc + 0.12 * lip);
  color = mix(color, mint, 0.027 * shoulder + (0.035 + 0.033 * grain) * rim);

  // Readability masks stay in screen space, outside the refracted sample.
  float logo = (1.0 - smoothstep(0.26, 0.72, uv.x)) * smoothstep(0.75, 0.95, uv.y);
  float skip = smoothstep(0.62, 0.84, uv.x) * smoothstep(0.72, 0.86, uv.y);
  float footer = 1.0 - smoothstep(0.075, 0.29, uv.y);
  float wide = smoothstep(0.65, 1.45, resolution.x / resolution.y);
  float copy = (1.0 - smoothstep(mix(0.48, 0.24, wide), mix(0.90, 0.69, wide), uv.x))
             * (1.0 - smoothstep(0.14, 0.37, abs(uv.y - 0.51)));
  float shade = max(max(0.88 * logo, 0.76 * skip), max(0.94 * footer, 0.62 * copy));
  gl_FragColor = vec4(mix(color, paper, shade), 1.0);
}
`;

function makeLattice() {
  // Two independent value-noise channels, sampled together with linear filtering.
  const bytes = new Uint8Array(256 * 256 * 2);
  let seed = 0x74af2629;
  for (let i = 0; i < bytes.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    bytes[i] = seed >>> 24;
  }
  return bytes;
}

function createGlassRenderer(gl) {
  const program = gl.createProgram();
  const triangle = gl.createBuffer();
  const texture = gl.createTexture();

  function dispose() {
    gl.deleteTexture(texture);
    gl.deleteBuffer(triangle);
    gl.deleteProgram(program);
  }

  function attachShader(type, source) {
    const shader = gl.createShader(type);
    if (!shader) return false;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
    return true;
  }

  if (!program || !triangle || !texture ||
      !attachShader(gl.VERTEX_SHADER, vertexSource) || !attachShader(gl.FRAGMENT_SHADER, fragmentSource)) {
    dispose();
    return null;
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    dispose();
    return null;
  }
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, triangle);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, 'position');
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE_ALPHA, 256, 256, 0,
                gl.LUMINANCE_ALPHA, gl.UNSIGNED_BYTE, makeLattice());
  gl.uniform1i(gl.getUniformLocation(program, 'lattice'), 0);
  const size = gl.getUniformLocation(program, 'resolution');
  const time = gl.getUniformLocation(program, 'seconds');
  return {
    draw(width, height, seconds) {
      gl.viewport(0, 0, width, height);
      gl.uniform2f(size, width, height);
      gl.uniform1f(time, seconds);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose,
  };
}


const { createElement, useLayoutEffect, useRef } = globalThis.React;
const frameInterval = 1000 / 30;
const pixelBudget = 780_000;

function OpeningBackground() {
  const ref = useRef(null);

  useLayoutEffect(() => {
    const canvas = ref.current;
    let gl;
    try {
      gl = canvas.getContext('webgl', {
        alpha: false, antialias: false, depth: false, stencil: false,
        powerPreference: 'low-power',
      });
    } catch {
      return;
    }
    if (!gl) return;

    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    let renderer = null;
    let frame = 0;
    let sceneTime = 0;
    let lastPaint = 0;
    let nextPaint = 0;

    function draw() {
      renderer.draw(gl.drawingBufferWidth, gl.drawingBufferHeight, sceneTime);
    }

    function animate(now) {
      if (now + 0.5 >= nextPaint) {
        sceneTime += (now - lastPaint) / 1000;
        lastPaint = now;
        nextPaint += Math.max(1, Math.floor((now - nextPaint) / frameInterval) + 1) * frameInterval;
        draw();
      }
      frame = requestAnimationFrame(animate);
    }

    function pause() {
      cancelAnimationFrame(frame);
      frame = 0;
    }

    function refresh() {
      pause();
      if (!renderer || document.hidden) return;
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (!width || !height) return;
      const scale = Math.min(window.devicePixelRatio || 1, 1.5, Math.sqrt(pixelBudget / (width * height)));
      const rasterWidth = Math.max(1, Math.round(width * scale));
      const rasterHeight = Math.max(1, Math.round(height * scale));
      if (canvas.width !== rasterWidth) canvas.width = rasterWidth;
      if (canvas.height !== rasterHeight) canvas.height = rasterHeight;
      draw();
      canvas.style.visibility = 'visible';
      if (!motion.matches) {
        lastPaint = performance.now();
        nextPaint = lastPaint + frameInterval;
        frame = requestAnimationFrame(animate);
      }
    }

    function initialize() {
      renderer = createGlassRenderer(gl);
      refresh();
    }

    function contextLost(event) {
      event.preventDefault();
      pause();
      canvas.style.visibility = 'hidden';
      renderer = null;
    }

    canvas.addEventListener('webglcontextlost', contextLost);
    canvas.addEventListener('webglcontextrestored', initialize);
    document.addEventListener('visibilitychange', refresh);
    motion.addEventListener('change', refresh);
    window.addEventListener('resize', refresh);
    const resizeObserver = window.ResizeObserver && new ResizeObserver(refresh);
    resizeObserver?.observe(canvas);
    initialize();

    return () => {
      pause();
      resizeObserver?.disconnect();
      window.removeEventListener('resize', refresh);
      motion.removeEventListener('change', refresh);
      document.removeEventListener('visibilitychange', refresh);
      canvas.removeEventListener('webglcontextlost', contextLost);
      canvas.removeEventListener('webglcontextrestored', initialize);
      renderer?.dispose();
      if (!gl.isContextLost()) gl.getExtension('WEBGL_lose_context')?.loseContext();
    };
  }, []);

  return createElement('canvas', { ref, 'aria-hidden': true });
}

export function mountBackground(host) {
  const root = globalThis.ReactDOM.createRoot(host);
  root.render(createElement(OpeningBackground));
  return root;
}
