// A single, full-screen triangle. The scene contains only pleated glass and
// grazing light. It is completely optional: the CSS folds move without WebGL.
const vertex = `
  attribute vec2 corner;
  varying vec2 uv;
  void main() {
    uv = vec2(.5 + corner.x * .5, .5 - corner.y * .5);
    gl_Position = vec4(corner, 0., 1.);
  }`;

const fragment = `
  precision highp float;
  varying vec2 uv;
  uniform float t, folds;
  uniform vec2 pointer;
  float glow(vec2 p, vec2 at, vec2 span, float middle) {
    float d = length((p - at) / span);
    return max(0., d < .47 ? mix(1.,middle,d/.47) : middle*(1.-d)/.53);
  }
  float bell(float x) { return exp(-x*x); }
  void main() {
    float x = pointer.x;
    float y = pointer.y;
    vec3 color = vec3(.024,.043,.106);
    color = mix(color, vec3(.20,.31,.71), .53 * glow(uv,
      vec2(.17 + sin(t*.22)*.092 + x*.07, .69 + .05*cos(t*.23)), vec2(.60,.56), .43));
    color = mix(color, vec3(.18,.337,.623), .62 * glow(uv,
      vec2(.76+.07*cos(t*.24)+.055*x, .39-.08*sin(t*.19)+y*.04), vec2(.53,.72), .36));
    color = mix(color, vec3(.52,.25,.365), .33 * glow(uv,
      vec2(.88+sin(t*.16)*.11,.74),vec2(.48,.42),.47));
    float i = floor(uv.x*folds);
    float u = (i+.5)/folds;
    float v = .49 + .16*cos(u*4.4+t*.27) + .06*sin(i*.43+t*.29) + .036*y;
    float fold = .7 + .3*sin(i*1.45+t*.42+x*.91);
    float a = min(1., .22 + .86*bell((u-.78-.08*sin(t*.31)-x*.12)/.17) + .37*bell((u-.18)/.17));
    vec2 p = vec2(fract(uv.x*folds),uv.y);
    color = mix(color,vec3(.36,.60,.97),.28*a*fold*glow(p,vec2(fold*.68+.03,v),vec2(1.63,.49),.57));
    color = mix(color,vec3(.42,.61,.91),.135*a*fold*(1. - smoothstep(0.,.018,p.x)));
    color = mix(color,vec3(.22,.42,.78),.05*a*bell((p.x-.21)/.25));
    color = mix(color,vec3(.01,.036,.11),.39*a*pow(p.x,4.25));
    color = mix(color,vec3(.43,.69,1.),.197*a*fold*glow(p,vec2(.06,v),vec2(.87,.38),.32));
    float shade = .1*(1.-uv.y)+.51*(1. - smoothstep(0.,.19,uv.y))+.93*smoothstep(.675,1.,uv.y);
    color = mix(color,vec3(.016,.03,.085),shade);
    float grain = fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
    gl_FragColor = vec4(color + (grain-.5)/255., 1.);
  }`;

export function createPleats(canvas) {
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' });
  if (!gl) return null;
  const program = gl.createProgram();
  if (!program) return null;
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }
  gl.useProgram(program);
  const corners = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, corners);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,3,-1,-1,3]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program,'corner');
  gl.vertexAttribPointer(position,2,gl.FLOAT,false,0,0);
  gl.enableVertexAttribArray(position);
  const time = gl.getUniformLocation(program,'t');
  const folds = gl.getUniformLocation(program,'folds');
  const pointer = gl.getUniformLocation(program,'pointer');
  return {
    paint(t, x, y, mobile) {
      gl.viewport(0,0,canvas.width,canvas.height);
      gl.uniform1f(folds,mobile?8:15);
      gl.uniform1f(time,t);
      gl.uniform2f(pointer,x,y);
      gl.drawArrays(gl.TRIANGLES,0,3);
    },
    dispose() {
      gl.deleteBuffer(corners);
      gl.deleteProgram(program);
    },
  };
}
