// The live sky: a small, cheap WebGL aurora scaled up behind the mountain, plus stars drawn once.
window.Sky = (() => {
  const cv = document.getElementById('aurora'), st = document.getElementById('stars');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let g, uT, on = true, last = 0, raf = 0;
  function init() {
    cv.width = 400; cv.height = 250;
    g = cv.getContext('webgl', { antialias: false, powerPreference: 'low-power' });
    if (!g) return false;
    const p = g.createProgram();
    for (const [t, s] of [[g.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}'], [g.FRAGMENT_SHADER, window.SKY_GLSL]]) {
      const x = g.createShader(t); g.shaderSource(x, s); g.compileShader(x);
      if (!g.getShaderParameter(x, g.COMPILE_STATUS)) return false;
      g.attachShader(p, x);
    }
    g.bindAttribLocation(p, 0, 'a'); g.linkProgram(p); g.useProgram(p);
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer());
    g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
    g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
    g.uniform2f(g.getUniformLocation(p, 'R'), cv.width, cv.height);
    uT = g.getUniformLocation(p, 'T');
    cv.addEventListener('webglcontextlost', () => { cv.hidden = true; g = null; });
    return true;
  }
  function stars() {
    const d = Math.min(devicePixelRatio || 1, 2), w = st.width = innerWidth * d, h = st.height = innerHeight * d, c = st.getContext('2d');
    let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 190; i++) {
      const x = r(), y = r() * .74, big = r() > .93, a = (.18 + r() * .6) * (x < .5 ? .5 : 1);
      c.fillStyle = `rgba(225,240,255,${a})`; c.beginPath(); c.arc(x * w, y * h, (big ? 1.35 : .4 + r() * .5) * d, 0, 7); c.fill();
    }
  }
  function frame(t) {
    raf = 0; if (!g || !on || calm.matches || document.hidden) return;
    if (t - last > 48) { last = t; g.uniform1f(uT, t / 1000); g.drawArrays(g.TRIANGLES, 0, 3); }
    raf = requestAnimationFrame(frame);
  }
  const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };
  if (!init()) cv.hidden = true;
  else { g.uniform1f(uT, 0); g.drawArrays(g.TRIANGLES, 0, 3); }
  stars(); addEventListener('resize', stars);
  document.addEventListener('visibilitychange', kick); calm.addEventListener('change', kick);
  return { play(v) { on = v; if (v) kick(); } };
})();
