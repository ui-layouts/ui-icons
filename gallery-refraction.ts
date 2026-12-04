const vertex = `
attribute vec2 corner;
varying vec2 uv;
void main() {
  uv = vec2(corner.x * .5 + .5, .5 - corner.y * .5);
  gl_Position = vec4(corner, 0., 1.);
}`;

const fragment = `
precision mediump float;
uniform sampler2D scene;
uniform vec2 page;
uniform vec2 origin;
uniform vec2 protectedSize;
uniform float radius;
uniform float strength;
varying vec2 uv;

void main() {
  vec2 offset = uv * page - origin;
  // Keep the selected icon outside the optical displacement, including its edges.
  vec2 outsideIcon = max(abs(offset) - protectedSize, vec2(0.));
  float localStrength = strength * smoothstep(0., 95., length(outsideIcon));
  vec2 ellipse = vec2(offset.x, offset.y / .76);
  float distanceFromCenter = length(ellipse);
  vec2 normal = normalize(ellipse + vec2(.001));
  float swell = 11. * sin(3. * atan(normal.y, normal.x) - radius * .009);
  float width = clamp(min(page.x, page.y) * .25, 105., 190.);
  float band = (distanceFromCenter - radius + swell) / width;
  float height = exp(-band * band);
  float slope = -1.414 * band * height;
  float angle = asin(clamp(slope * 1.8, -.85, .85));
  // As in Liquid Glass, bend the sampling ray according to the curved surface normal.
  float refraction = tan(angle - asin(sin(angle) / 1.48)) * width * .92 * localStrength;
  vec2 direction = vec2(normal.x, normal.y * .76);
  vec2 samplePoint = uv - direction * refraction / page;
  vec2 spread = direction * abs(slope) * localStrength * 3. / page;
  vec3 color = vec3(texture2D(scene, samplePoint - spread).r,
    texture2D(scene, samplePoint).g, texture2D(scene, samplePoint + spread).b);

  float light = dot(direction, normalize(vec2(-.55, -.8)));
  color += vec3(.045, .060, .079) * height * localStrength;
  color += vec3(.105, .118, .136) * slope * light * localStrength;
  color -= vec3(.068, .052, .033) * max(0., -slope) * localStrength;
  gl_FragColor = vec4(color, 1.);
}`;

export function createRefractiveWave(width: number, height: number, centerY: number, selectedSize: DOMRect | undefined) {
  const canvas = document.createElement('canvas');
  const scene = document.createElement('canvas');
  // The refraction is broad, so a bounded texture is enough at large viewport sizes.
  const scale = Math.min(1, 1280 / Math.max(width, height));
  canvas.width = scene.width = Math.max(1, Math.round(width * scale));
  canvas.height = scene.height = Math.max(1, Math.round(height * scale));
  canvas.className = 'gallery-wave';
  canvas.setAttribute('aria-hidden', 'true');
  const context = scene.getContext('2d');
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false });
  if (!context || !gl) return;
  const program = gl.createProgram();
  const buffer = gl.createBuffer();
  const texture = gl.createTexture();
  if (!program || !buffer || !texture) return;

  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type);
    if (!shader) return;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const corner = gl.getAttribLocation(program, 'corner');
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.uniform2f(gl.getUniformLocation(program, 'page'), width, height);
  gl.uniform2f(gl.getUniformLocation(program, 'origin'), width / 2, centerY);
  gl.uniform2f(gl.getUniformLocation(program, 'protectedSize'),
    (selectedSize?.width ?? 112) / 2 + 26, (selectedSize?.height ?? 112) / 2 + 26);
  const radiusUniform = gl.getUniformLocation(program, 'radius');
  const strengthUniform = gl.getUniformLocation(program, 'strength');
  context.setTransform(scene.width / width, 0, 0, scene.height / height, 0, 0);

  return {
    canvas,
    context,
    paint(radius: number, strength: number) {
      if (gl.isContextLost()) return false;
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, scene);
      gl.uniform1f(radiusUniform, radius);
      gl.uniform1f(strengthUniform, strength);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      return true;
    },
    dispose() {
      canvas.remove();
      gl.deleteTexture(texture);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    },
  };
}
