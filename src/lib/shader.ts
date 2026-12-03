// §11.3 Strata background: fbm noise in ink tones with thin teal contour lines. Paused off-screen.
const FRAG = `precision mediump float;
uniform vec2 r; uniform float t;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n(p);p*=2.02;a*=.5;}return v;}
void main(){vec2 uv=gl_FragCoord.xy/r.y;
 float y=uv.y*3.+fbm(vec2(uv.x*1.2+t*.02,uv.y*.6))*1.6;
 float b=fract(y*2.2);
 float line=smoothstep(.02,0.,abs(b-.5)-.0)*.0+smoothstep(.035,.0,abs(b-.5));
 vec3 ink=mix(vec3(.027,.031,.039),vec3(.06,.07,.075),fbm(uv*3.+t*.01));
 vec3 col=ink+vec3(.086,.725,.8)*line*.55;
 gl_FragColor=vec4(col,1.);}`;

export function initShaders() {
  document.querySelectorAll<HTMLCanvasElement>('canvas[data-shader]').forEach((c) => {
    const gl = c.getContext('webgl', { antialias: false, premultipliedAlpha: false });
    if (!gl) return;
    const sh = (type: number, src: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const p = gl.createProgram()!;
    gl.attachShader(p, sh(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}'));
    gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(p); gl.useProgram(p);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const ur = gl.getUniformLocation(p, 'r'), ut = gl.getUniformLocation(p, 't');
    const scale = 0.5; // render at half res; it's soft anyway
    const resize = () => { c.width = c.clientWidth * scale; c.height = c.clientHeight * scale; gl.viewport(0, 0, c.width, c.height); };
    resize(); addEventListener('resize', resize);
    let vis = false, raf = 0;
    const loop = (t: number) => { if (!vis) { raf = 0; return; } gl.uniform2f(ur, c.width, c.height); gl.uniform1f(ut, t / 1000); gl.drawArrays(gl.TRIANGLES, 0, 3); raf = requestAnimationFrame(loop); };
    new IntersectionObserver(([e]) => { vis = e.isIntersecting; if (vis && !raf) raf = requestAnimationFrame(loop); }).observe(c);
  });
}
